import { zodResolver } from '@hookform/resolvers/zod'
import type { TFunction } from 'i18next'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import type { User } from '@/api/types'
import { useMe } from '@/app/auth'
import { Field } from '@/components/form/field'
import { FormSheet } from '@/components/form/form-sheet'
import { PasswordInput } from '@/components/form/password-input'
import { showServerErrors } from '@/components/form/server-errors'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useRoles } from '@/features/roles/api'
import { useSaveUser } from './api'

const MIN_PASSWORD = 8

const userSchema = (t: TFunction) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, t('validation.required'))
      .max(100, t('validation.maxLength', { max: 100 })),
    email: z
      .string()
      .trim()
      .min(1, t('validation.required'))
      .pipe(z.email(t('validation.email'))),
    password: z
      .string()
      .refine(
        (value) => value === '' || value.length >= MIN_PASSWORD,
        t('validation.minLength', { min: MIN_PASSWORD }),
      ),
    isActive: z.boolean(),
    role_ids: z.array(z.string()),
  })
type UserValues = z.infer<ReturnType<typeof userSchema>>

export function UserForm({ user, onClose }: { user?: User; onClose: () => void }) {
  const { t } = useTranslation()
  const me = useMe()
  const { data: roles = [] } = useRoles()
  const save = useSaveUser(user?.id)
  const form = useForm<UserValues>({
    resolver: zodResolver(userSchema(t)),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      password: '',
      isActive: user?.status !== 'locked',
      role_ids: user?.roles.map(({ id }) => id) ?? [],
    },
  })
  const { errors, isDirty } = form.formState
  const submit = form.handleSubmit(({ isActive, password, ...values }) =>
    save.mutate(
      { ...values, status: isActive ? 'active' : 'locked', password: password || null },
      {
        onSuccess: () => {
          toast.success(user ? t('users.updated') : t('users.created'))
          onClose()
        },
        onError: (error) =>
          showServerErrors(error, form.setError, ['name', 'email', 'password', 'role_ids', 'isActive'], {
            status: 'isActive',
          }),
      },
    ),
  )

  return (
    <FormSheet
      title={user ? t('users.edit') : t('users.create')}
      isDirty={isDirty}
      isSubmitting={save.isPending}
      error={errors.root?.message ?? errors.role_ids?.message}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <Field label={t('users.name')} required error={errors.name?.message}>
        {(control) => <Input {...control} autoComplete="off" {...form.register('name')} />}
      </Field>
      <Field label={t('users.email')} required error={errors.email?.message}>
        {(control) => <Input {...control} type="email" autoComplete="off" {...form.register('email')} />}
      </Field>
      <Field
        label={t('users.password')}
        hint={user ? t('users.passwordKeepHint') : t('users.passwordHint')}
        error={errors.password?.message}
      >
        {(control) => (
          <PasswordInput {...control} autoComplete="new-password" {...form.register('password')} />
        )}
      </Field>
      <Controller
        control={form.control}
        name="role_ids"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-2 font-medium">{t('users.roles')}</legend>
            <div className="divide-y rounded-lg border">
              {roles.map((role) => (
                <Label key={role.id} className="items-start px-4 py-3 font-normal">
                  <Checkbox
                    checked={field.value.includes(role.id)}
                    onCheckedChange={(checked) =>
                      field.onChange(
                        checked ? [...field.value, role.id] : field.value.filter((id) => id !== role.id),
                      )
                    }
                  />
                  <span>
                    <span className="block font-medium">{role.name}</span>
                    {role.description && (
                      <span className="mt-1 block leading-snug text-muted-foreground">
                        {role.description}
                      </span>
                    )}
                  </span>
                </Label>
              ))}
            </div>
          </fieldset>
        )}
      />
      <Controller
        control={form.control}
        name="isActive"
        render={({ field }) => (
          <Label className="justify-between rounded-lg border px-4 py-3">
            {t('users.statuses.active')}
            <Switch checked={field.value} disabled={user?.id === me.id} onCheckedChange={field.onChange} />
          </Label>
        )}
      />
    </FormSheet>
  )
}
