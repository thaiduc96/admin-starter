import { getRouteApi } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { User } from '@/api/types'
import { Can, useCan, useMe } from '@/app/auth'
import { useConfirm } from '@/components/confirm'
import { DataTable, type Column } from '@/components/data-table/data-table'
import { SelectFilter } from '@/components/data-table/filters'
import { useListSearchUpdate } from '@/components/data-table/list-search'
import { RowMenu } from '@/components/data-table/row-menu'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { UserAvatar } from '@/components/user-avatar'
import { useRoles } from '@/features/roles/api'
import { formatDate, formatDateTime } from '@/lib/format'
import { useDeleteUser, useUsers } from './api'
import { USER_STATUSES, type UserSearch } from './search'
import { UserForm } from './user-form'

const route = getRouteApi('/app/users')

const userColumns = (t: TFunction, myId: string): Column<User>[] => [
  {
    id: 'name',
    header: t('users.name'),
    sortable: true,
    cell: (user) => (
      <div className="flex items-center gap-3">
        <UserAvatar name={user.name} />
        <div>
          <p className="font-medium">
            {user.name}
            {user.id === myId && (
              <span className="font-normal text-muted-foreground"> ({t('users.you')})</span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
      </div>
    ),
  },
  {
    id: 'roles',
    header: t('users.roles'),
    cell: ({ roles }) =>
      roles.length ? (
        <div className="flex flex-wrap gap-1">
          {roles.map((role) => (
            <Badge key={role.id} variant="outline">
              {role.name}
            </Badge>
          ))}
        </div>
      ) : (
        <span className="text-muted-foreground">{t('users.noRole')}</span>
      ),
  },
  {
    id: 'status',
    header: t('users.status'),
    cell: ({ status }) => (
      <StatusBadge tone={status === 'active' ? 'success' : 'danger'}>
        {t(`users.statuses.${status}`)}
      </StatusBadge>
    ),
  },
  {
    id: 'last_login_at',
    header: t('users.lastLogin'),
    sortable: true,
    cell: ({ last_login_at }) =>
      last_login_at ? (
        formatDateTime(last_login_at)
      ) : (
        <span className="text-muted-foreground">{t('common.never')}</span>
      ),
  },
  {
    id: 'created_at',
    header: t('products.createdAt'),
    sortable: true,
    hidden: true,
    cell: ({ created_at }) => formatDate(created_at),
  },
]

export function UsersPage() {
  const { t } = useTranslation()
  const me = useMe()
  const search = route.useSearch()
  const update = useListSearchUpdate<UserSearch>()
  const confirm = useConfirm()
  const query = useUsers(search)
  const { data: roles = [] } = useRoles()
  const remove = useDeleteUser()
  const canManage = useCan('users.manage')
  const [form, setForm] = useState<{ user?: User }>()
  const columns = useMemo(() => userColumns(t, me.id), [t, me.id])

  const deleteUser = async (user: User) => {
    const question = {
      title: t('users.deleteTitle', { name: user.name }),
      body: t('users.deleteBody'),
      confirmLabel: t('common.delete'),
    }
    if (await confirm(question))
      remove.mutate(user.id, { onSuccess: () => toast.success(t('users.deleted')) })
  }

  return (
    <>
      <PageHeader title={t('users.title')} description={t('users.subtitle')}>
        <Can permission="users.manage">
          <Button onClick={() => setForm({})}>
            <PlusIcon />
            {t('users.create')}
          </Button>
        </Can>
      </PageHeader>
      <DataTable
        name="users"
        columns={columns}
        query={query}
        search={search}
        onSearchChange={update}
        onClearFilters={() => update({ q: undefined, role_id: undefined, status: undefined })}
        searchPlaceholder={t('users.searchHint')}
        filters={
          <>
            <SelectFilter
              label={t('users.roles')}
              value={search.role_id}
              onChange={(role_id) => update({ role_id })}
              options={roles.map((role) => ({ value: role.id, label: role.name }))}
            />
            <SelectFilter
              label={t('users.status')}
              value={search.status}
              onChange={(status) => update({ status })}
              options={USER_STATUSES.map((value) => ({ value, label: t(`users.statuses.${value}`) }))}
            />
          </>
        }
        rowActions={
          canManage
            ? (user) => (
                <RowMenu label={user.name}>
                  <DropdownMenuItem onSelect={() => setForm({ user })}>
                    <PencilIcon />
                    {t('common.edit')}
                  </DropdownMenuItem>
                  {user.id !== me.id && (
                    <DropdownMenuItem variant="destructive" onSelect={() => void deleteUser(user)}>
                      <Trash2Icon />
                      {t('common.delete')}
                    </DropdownMenuItem>
                  )}
                </RowMenu>
              )
            : undefined
        }
      />
      {form && <UserForm user={form.user} onClose={() => setForm(undefined)} />}
    </>
  )
}
