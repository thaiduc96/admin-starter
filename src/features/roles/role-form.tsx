import { zodResolver } from '@hookform/resolvers/zod'
import type { TFunction } from 'i18next'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import type { Permission, Role } from '@/api/types'
import { Field } from '@/components/form/field'
import { FormSheet } from '@/components/form/form-sheet'
import { showServerErrors } from '@/components/form/server-errors'
import { useStartOver } from '@/components/form/start-over'
import { useUnsavedChangesGuard } from '@/components/form/unsaved-changes'
import { Input } from '@/components/ui/input'
import { useSaveRole } from './api'
import { PermissionTable } from './permission-table'

const roleSchema = (t: TFunction) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, t('validation.required'))
      .max(60, t('validation.maxLength', { max: 60 })),
    description: z
      .string()
      .trim()
      .max(200, t('validation.maxLength', { max: 200 })),
    permissions: z.array(z.custom<Permission>()),
  })
type RoleValues = z.infer<ReturnType<typeof roleSchema>>

export function RoleForm({
  role,
  readOnly = false,
  onClose,
}: {
  role?: Role
  readOnly?: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()
  const save = useSaveRole(role)
  const form = useForm<RoleValues>({
    resolver: zodResolver(roleSchema(t)),
    defaultValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      permissions: role?.permissions ?? [],
    },
  })
  const { errors, isDirty } = form.formState
  const guard = useUnsavedChangesGuard({ isDirty, isSaving: save.isPending })
  const restart = useStartOver(form)
  const submit = (onSaved: () => void) =>
    form.handleSubmit(({ description, ...values }) =>
      save.mutate(
        { ...values, description: description || null },
        {
          onSuccess: () => {
            toast.success(role ? t('roles.updated') : t('roles.created'))
            onSaved()
          },
          onError: (error) => showServerErrors(error, form.setError, ['name', 'description', 'permissions']),
        },
      ),
    )

  return (
    <FormSheet
      title={role ? (readOnly ? t('roles.view') : t('roles.edit')) : t('roles.create')}
      guard={guard}
      restart={restart}
      isSubmitting={save.isPending}
      error={errors.root?.message ?? errors.permissions?.message}
      readOnly={readOnly}
      onSubmit={(event) => void submit(() => guard.leave(onClose))(event)}
      onSaveAndAdd={role ? undefined : () => void submit(restart.startOver)()}
      onClose={onClose}
    >
      <Field label={t('roles.name')} required error={errors.name?.message}>
        {(control) => (
          <Input {...control} readOnly={readOnly} autoComplete="off" {...form.register('name')} />
        )}
      </Field>
      <Field label={t('roles.description')} error={errors.description?.message}>
        {(control) => <Input {...control} readOnly={readOnly} {...form.register('description')} />}
      </Field>
      <div>
        <h3 className="mb-2 font-medium">{t('roles.permissions')}</h3>
        <Controller
          control={form.control}
          name="permissions"
          render={({ field }) => (
            <PermissionTable granted={field.value} disabled={readOnly} onChange={field.onChange} />
          )}
        />
      </div>
    </FormSheet>
  )
}
