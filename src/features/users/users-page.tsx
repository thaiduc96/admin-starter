import { getRouteApi, Link } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import { HistoryIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { User } from '@/api/types'
import { Can, useCan, useMe } from '@/app/auth'
import { useConfirm } from '@/components/confirm'
import { DataTable, type Column } from '@/components/data-table/data-table'
import { ExportMenu, ExportSelectedButton } from '@/components/data-table/export-menu'
import { SelectFilter } from '@/components/data-table/filters'
import { useListSearchUpdate } from '@/components/data-table/list-search'
import { MoreFilters } from '@/components/data-table/more-filters'
import { RowMenu } from '@/components/data-table/row-menu'
import { useSelection } from '@/components/data-table/selection'
import { useListExport } from '@/components/data-table/use-list-export'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { UserAvatar } from '@/components/user-avatar'
import { useRoles } from '@/features/roles/api'
import { formatDate, formatDateTime } from '@/lib/format'
import { useDownload } from '@/lib/use-download'
import { requestUserSheet, useDeleteUser, useUsers } from './api'
import { USER_STATUSES, type UserSearch } from './search'

const route = getRouteApi('/app/users')
const NO_FILTERS = { q: undefined, role_id: undefined, status: undefined, email: undefined, id: undefined }

const userColumns = (t: TFunction, myId: string): Column<User>[] => [
  {
    id: 'name',
    header: t('users.name'),
    sortable: true,
    cell: (user) => (
      <div className="flex items-center gap-3">
        <UserAvatar name={user.name} url={user.avatar_url} />
        <div className="w-max max-w-64">
          <p className="truncate font-medium" title={user.name}>
            {user.name}
            {user.id === myId && (
              <span className="font-normal text-muted-foreground"> ({t('users.you')})</span>
            )}
          </p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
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
    header: t('common.createdAt'),
    sortable: true,
    hidden: true,
    cell: ({ created_at }) => formatDate(created_at),
  },
  { id: 'id', header: t('common.id'), hidden: true, cell: ({ id }) => id },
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
  const download = useDownload()
  const { ids: selected, setIds: setSelected, forget } = useSelection()
  const list = useListExport({
    search,
    rows: query.data?.data,
    selected,
    isPending: download.isPending,
    start: (filters, ids) =>
      download.mutate({ request: () => requestUserSheet(filters, ids), fallbackName: 'users.csv' }),
  })
  const canManage = useCan('users.manage')
  const canSeeActivity = useCan('activity.view')
  const columns = useMemo(() => userColumns(t, me.id), [t, me.id])

  const deleteUser = async (user: User) => {
    const question = {
      title: t('users.deleteTitle', { name: user.name }),
      body: t('users.deleteBody'),
      confirmLabel: t('common.delete'),
    }
    if (await confirm(question))
      remove.mutate(user.id, {
        onSuccess: () => {
          forget([user.id])
          toast.success(t('users.deleted'))
        },
      })
  }

  return (
    <>
      <PageHeader title={t('users.title')} description={t('users.subtitle')}>
        <ExportMenu list={list} />
        <Can permission="users.manage">
          <Button asChild>
            <Link to="/users/new">
              <PlusIcon />
              {t('users.create')}
            </Link>
          </Button>
        </Can>
      </PageHeader>
      <DataTable
        name="users"
        columns={columns}
        query={query}
        search={search}
        onSearchChange={update}
        onClearFilters={() => update(NO_FILTERS)}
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
            <MoreFilters
              fields={[
                { key: 'email', label: t('users.email') },
                { key: 'id', label: t('common.id') },
              ]}
              values={search}
              onChange={update}
            />
          </>
        }
        selection={{ ids: selected, onChange: setSelected, actions: <ExportSelectedButton list={list} /> }}
        rowActions={
          canManage || canSeeActivity
            ? (user) => (
                <RowMenu label={user.name}>
                  {canManage && (
                    <DropdownMenuItem asChild>
                      <Link to="/users/$userId" params={{ userId: user.id }}>
                        <PencilIcon />
                        {t('common.edit')}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {canSeeActivity && (
                    <DropdownMenuItem asChild>
                      <Link to="/activity" search={{ user_id: user.id }}>
                        <HistoryIcon />
                        {t('users.viewActivity')}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {canManage && user.id !== me.id && (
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
    </>
  )
}
