import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import { TriangleAlertIcon } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import type { User } from '@/api/types'
import { useMe } from '@/app/auth'
import { EmptyState } from '@/components/empty-state'
import { NotFoundPage } from '@/components/error-pages'
import { Field } from '@/components/form/field'
import { FormPage, FormSection } from '@/components/form/form-page'
import { PasswordInput } from '@/components/form/password-input'
import { showServerErrors } from '@/components/form/server-errors'
import { useStartOver } from '@/components/form/start-over'
import { useUnsavedChangesGuard } from '@/components/form/unsaved-changes'
import { LoadingPage } from '@/components/loading-page'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useRoles } from '@/features/roles/api'
import { useSaveUser, useUser } from './api'

const editRoute = getRouteApi('/app/users/$userId')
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

/** The roles as a list of checkboxes. */
function RoleChoice({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const { t } = useTranslation()
  const { data: roles, error } = useRoles()
  if (error && !roles) return <p className="text-danger">{error.message}</p>
  if (!roles) return <Skeleton className="h-24" />
  if (roles.length === 0) return <p className="text-muted-foreground">{t('users.noRoleYet')}</p>
  return (
    <fieldset>
      <legend className="sr-only">{t('users.roles')}</legend>
      <div className="divide-y rounded-lg border">
        {roles.map((role) => (
          <Label key={role.id} className="items-start px-4 py-3 font-normal">
            <Checkbox
              checked={value.includes(role.id)}
              onCheckedChange={(checked) =>
                onChange(checked ? [...value, role.id] : value.filter((id) => id !== role.id))
              }
            />
            <span className="min-w-0">
              <span className="block font-medium break-words">{role.name}</span>
              {role.description && (
                <span className="mt-1 block leading-snug text-muted-foreground">{role.description}</span>
              )}
            </span>
          </Label>
        ))}
      </div>
    </fieldset>
  )
}

/** Creates an account, or edits the given one. The sample of a form that is a page of its own. */
function UserForm({ user }: { user?: User }) {
  const { t } = useTranslation()
  const me = useMe()
  const navigate = useNavigate()
  const save = useSaveUser(user)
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
  const guard = useUnsavedChangesGuard({ isDirty, isSaving: save.isPending })
  const restart = useStartOver(form)

  const submit = (onSaved: () => void) =>
    form.handleSubmit(({ isActive, password, ...values }) =>
      save.mutate(
        { ...values, status: isActive ? 'active' : 'locked', password: password || null },
        {
          onSuccess: () => {
            toast.success(user ? t('users.updated') : t('users.created'))
            onSaved()
          },
          onError: (error) =>
            showServerErrors(error, form.setError, ['name', 'email', 'password', 'role_ids', 'isActive'], {
              status: 'isActive',
            }),
        },
      ),
    )
  const goToList = () => guard.leave(() => void navigate({ to: '/users' }))

  return (
    <FormPage
      title={user ? t('users.edit') : t('users.create')}
      description={user?.email}
      backTo="/users"
      guard={guard}
      restart={restart}
      isSubmitting={save.isPending}
      error={errors.root?.message ?? errors.role_ids?.message ?? errors.isActive?.message}
      onSubmit={(event) => void submit(goToList)(event)}
      onSaveAndAdd={user ? undefined : () => void submit(restart.startOver)()}
    >
      <FormSection title={t('users.accountSection')} description={t('users.accountHint')}>
        <div className="grid gap-5 @md:grid-cols-2">
          <Field label={t('users.name')} required error={errors.name?.message}>
            {(control) => <Input {...control} autoComplete="off" {...form.register('name')} />}
          </Field>
          <Field label={t('users.email')} required error={errors.email?.message}>
            {(control) => <Input {...control} type="email" autoComplete="off" {...form.register('email')} />}
          </Field>
        </div>
        <Field
          label={t('users.password')}
          hint={user ? t('users.passwordKeepHint') : t('users.passwordHint')}
          error={errors.password?.message}
          className="sm:max-w-sm"
        >
          {(control) => (
            <PasswordInput {...control} autoComplete="new-password" {...form.register('password')} />
          )}
        </Field>
      </FormSection>

      <FormSection title={t('users.roles')} description={t('users.rolesHint')}>
        <Controller
          control={form.control}
          name="role_ids"
          render={({ field }) => <RoleChoice value={field.value} onChange={field.onChange} />}
        />
      </FormSection>

      <FormSection title={t('users.accessSection')} description={t('users.accessHint')}>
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
      </FormSection>
    </FormPage>
  )
}

export function UserCreatePage() {
  return <UserForm />
}

export function UserEditPage() {
  const { t } = useTranslation()
  const { userId } = editRoute.useParams()
  const { data: user, error, refetch } = useUser(userId)

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (error) {
    return (
      <EmptyState icon={TriangleAlertIcon} title={t('table.loadFailed')} hint={error.message}>
        <Button variant="outline" onClick={() => void refetch()}>
          {t('common.retry')}
        </Button>
      </EmptyState>
    )
  }
  return user ? <UserForm key={user.id} user={user} /> : <LoadingPage />
}
