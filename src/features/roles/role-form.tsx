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
import { useUnsavedChangesGuard } from '@/components/form/unsaved-changes'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useSaveRole } from './api'
import { PERMISSION_GROUPS, permissionsOf, type PermissionGroup } from './permissions'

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

interface PermissionGroupProps {
  group: PermissionGroup
  granted: Permission[]
  disabled: boolean
  onChange: (granted: Permission[]) => void
}

function PermissionGroupField({ group, granted, disabled, onChange }: PermissionGroupProps) {
  const { t } = useTranslation()
  const all = permissionsOf(group)
  const count = all.filter((name) => granted.includes(name)).length
  const others = granted.filter((name) => !all.includes(name))
  return (
    <fieldset className="rounded-lg border">
      <legend className="sr-only">{t(`roles.groups.${group.group}`)}</legend>
      <Label className="border-b bg-muted/60 px-4 py-2.5">
        <Checkbox
          disabled={disabled}
          checked={count === all.length || (count > 0 && 'indeterminate')}
          onCheckedChange={() => onChange(count === all.length ? others : [...others, ...all])}
        />
        {t(`roles.groups.${group.group}`)}
        <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
          {count}/{all.length}
        </span>
      </Label>
      <div className="grid gap-3 px-4 py-3 sm:grid-cols-3">
        {group.abilities.map((ability) => {
          const name = `${group.group}.${ability}` as Permission
          return (
            <Label key={name} className="font-normal">
              <Checkbox
                disabled={disabled}
                checked={granted.includes(name)}
                onCheckedChange={(checked) =>
                  onChange(checked ? [...granted, name] : granted.filter((other) => other !== name))
                }
              />
              {t(`roles.abilities.${ability}`)}
            </Label>
          )
        })}
      </div>
    </fieldset>
  )
}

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
  const save = useSaveRole(role?.id)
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
  const submit = form.handleSubmit(({ description, ...values }) =>
    save.mutate(
      { ...values, description: description || null },
      {
        onSuccess: () => {
          toast.success(role ? t('roles.updated') : t('roles.created'))
          guard.leave(onClose)
        },
        onError: (error) => showServerErrors(error, form.setError, ['name', 'description', 'permissions']),
      },
    ),
  )

  return (
    <FormSheet
      title={role ? (readOnly ? t('roles.view') : t('roles.edit')) : t('roles.create')}
      guard={guard}
      isSubmitting={save.isPending}
      error={errors.root?.message ?? errors.permissions?.message}
      readOnly={readOnly}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <Field label={t('roles.name')} required error={errors.name?.message}>
        {(control) => <Input {...control} disabled={readOnly} {...form.register('name')} />}
      </Field>
      <Field label={t('roles.description')} error={errors.description?.message}>
        {(control) => <Input {...control} disabled={readOnly} {...form.register('description')} />}
      </Field>
      <div>
        <h3 className="mb-2 font-medium">{t('roles.permissions')}</h3>
        <Controller
          control={form.control}
          name="permissions"
          render={({ field }) => (
            <div className="space-y-3">
              {PERMISSION_GROUPS.map((group) => (
                <PermissionGroupField
                  key={group.group}
                  group={group}
                  granted={field.value}
                  disabled={readOnly}
                  onChange={field.onChange}
                />
              ))}
            </div>
          )}
        />
      </div>
    </FormSheet>
  )
}
