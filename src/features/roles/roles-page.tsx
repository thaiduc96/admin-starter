import { EyeIcon, PencilIcon, PlusIcon, Trash2Icon, TriangleAlertIcon } from 'lucide-react'
import { getRouteApi } from '@tanstack/react-router'
import { useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Role } from '@/api/types'
import { Can, useCan } from '@/app/auth'
import { useConfirm } from '@/components/confirm'
import { RowMenu } from '@/components/data-table/row-menu'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { useDeleteRole, useRoles } from './api'
import { NEW_ROLE } from './search'
import { RoleForm } from './role-form'

interface RoleRowProps {
  role: Role
  canManage: boolean
  onOpen: () => void
  onDelete: () => void
}

function RoleRow({ role, canManage, onOpen, onDelete }: RoleRowProps) {
  const { t } = useTranslation()
  const isEditable = canManage && !role.is_system
  return (
    <li className="flex items-center gap-4 px-5 py-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="truncate rounded-sm font-medium outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            {role.name}
          </button>
          {role.is_system && <StatusBadge tone="info">{t('roles.system')}</StatusBadge>}
        </div>
        {role.description && <p className="break-words text-muted-foreground">{role.description}</p>}
      </div>
      <p className="hidden text-right text-muted-foreground tabular-nums sm:block">
        {t('roles.permissionsCount', { count: role.permissions.length })}
        <br />
        {t('roles.usersCount', { count: role.users_count })}
      </p>
      <RowMenu label={role.name}>
        <DropdownMenuItem onSelect={onOpen}>
          {isEditable ? <PencilIcon /> : <EyeIcon />}
          {isEditable ? t('common.edit') : t('roles.view')}
        </DropdownMenuItem>
        {isEditable && (
          <DropdownMenuItem
            variant="destructive"
            disabled={role.users_count > 0}
            title={role.users_count > 0 ? t('roles.inUse') : undefined}
            onSelect={onDelete}
          >
            <Trash2Icon />
            {t('common.delete')}
          </DropdownMenuItem>
        )}
      </RowMenu>
    </li>
  )
}

const route = getRouteApi('/app/roles')

/**
 * The role named by `?form=`. When it is not there (any more), `onMissing` must replace the address, or the
 * back button returns to it and is thrown out again.
 */
function useRoleFromAddress(roles: Role[] | undefined, form: string | undefined, onMissing: () => void) {
  const { t } = useTranslation()
  const role = roles?.find(({ id }) => id === form)
  const isMissing = roles !== undefined && form !== undefined && form !== NEW_ROLE && !role
  useEffect(() => {
    if (!isMissing) return
    toast.error(t('errors.recordNotFound'))
    onMissing()
  }, [isMissing, onMissing, t])
  return role
}

export function RolesPage() {
  const { t } = useTranslation()
  const { data: roles, error, refetch } = useRoles()
  const { form } = route.useSearch()
  const navigate = route.useNavigate()
  const openForm = (next: string) => void navigate({ search: { form: next } })
  const closeForm = useCallback(() => void navigate({ search: {} }), [navigate])
  const dropForm = useCallback(() => void navigate({ search: {}, replace: true }), [navigate])
  const openRole = useRoleFromAddress(roles, form, dropForm)
  const canManage = useCan('roles.manage')
  const confirm = useConfirm()
  const remove = useDeleteRole()

  const deleteRole = async (role: Role) => {
    const question = {
      title: t('roles.deleteTitle', { name: role.name }),
      body: t('roles.deleteBody'),
      confirmLabel: t('common.delete'),
    }
    if (await confirm(question))
      remove.mutate(role.id, { onSuccess: () => toast.success(t('roles.deleted')) })
  }

  return (
    <>
      <PageHeader title={t('roles.title')} description={t('roles.subtitle')}>
        <Can permission="roles.manage">
          <Button onClick={() => openForm(NEW_ROLE)}>
            <PlusIcon />
            {t('roles.create')}
          </Button>
        </Can>
      </PageHeader>
      <div className="rounded-lg border bg-card">
        {error && (
          <EmptyState icon={TriangleAlertIcon} title={t('table.loadFailed')} hint={error.message}>
            <Button variant="outline" onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          </EmptyState>
        )}
        {!roles && !error && (
          <div className="space-y-4 p-5">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        )}
        {roles && (
          <ul className="divide-y">
            {roles.map((role) => (
              <RoleRow
                key={role.id}
                role={role}
                canManage={canManage}
                onOpen={() => openForm(role.id)}
                onDelete={() => void deleteRole(role)}
              />
            ))}
          </ul>
        )}
      </div>
      {form === NEW_ROLE && canManage && <RoleForm onClose={closeForm} />}
      {openRole && (
        <RoleForm
          key={openRole.id}
          role={openRole}
          readOnly={!canManage || openRole.is_system}
          onClose={closeForm}
        />
      )}
    </>
  )
}
