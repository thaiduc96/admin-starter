import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { api } from '@/api/client'
import { useMe } from '@/app/auth'
import { LANGUAGES } from '@/app/i18n'
import { THEMES, useTheme, type Theme } from '@/app/theme'
import { Field } from '@/components/form/field'
import { FormError } from '@/components/form/form-error'
import { PasswordInput } from '@/components/form/password-input'
import { showServerErrors } from '@/components/form/server-errors'
import { useUnsavedChangesGuard } from '@/components/form/unsaved-changes'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AccentPicker } from './accent-picker'
import { AvatarPicker } from './avatar-picker'
import { useUpdateMe } from './api'
import type { SettingsTab } from './search'

const route = getRouteApi('/app/settings')
const MIN_PASSWORD = 8
const PROFILE = 'profile'
const CARD = 'bg-card max-w-2xl space-y-5 rounded-lg border p-6'

function ProfileForm() {
  const { t } = useTranslation()
  const me = useMe()
  const update = useUpdateMe({ isForm: true })
  const schema = z.object({
    name: z
      .string()
      .trim()
      .min(1, t('validation.required'))
      .max(100, t('validation.maxLength', { max: 100 })),
  })
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { name: me.name } })
  const { errors, isDirty } = form.formState
  useUnsavedChangesGuard({ isDirty, isSaving: update.isPending })
  const submit = form.handleSubmit((body) =>
    update.mutate(body, {
      onSuccess: ({ data }) => {
        const typed = form.getValues('name')
        form.reset({ name: data.name })
        // Typed on while it was saving: that is the next change, not a part of this one.
        if (typed.trim() !== body.name) form.setValue('name', typed, { shouldDirty: true })
        toast.success(t('common.saved'))
      },
      onError: (error) => showServerErrors(error, form.setError, ['name']),
    }),
  )
  return (
    <form noValidate onSubmit={(event) => void submit(event)} className={CARD}>
      <section aria-labelledby="avatar-heading">
        <h2 id="avatar-heading" className="mb-3 font-medium">
          {t('settings.avatar')}
        </h2>
        <AvatarPicker />
      </section>
      {errors.root && <FormError>{errors.root.message}</FormError>}
      <Field label={t('settings.name')} required error={errors.name?.message}>
        {(control) => <Input {...control} autoComplete="name" {...form.register('name')} />}
      </Field>
      <Field label={t('settings.email')} hint={t('settings.emailHint')}>
        {(control) => <Input {...control} value={me.email} disabled />}
      </Field>
      <Button type="submit" disabled={update.isPending || !isDirty}>
        {t('common.save')}
      </Button>
    </form>
  )
}

function PasswordForm() {
  const { t } = useTranslation()
  const schema = z
    .object({
      current_password: z.string().min(1, t('validation.required')),
      password: z.string().min(MIN_PASSWORD, t('validation.minLength', { min: MIN_PASSWORD })),
      confirmation: z.string(),
    })
    .refine((values) => values.password === values.confirmation, {
      path: ['confirmation'],
      message: t('validation.passwordMismatch'),
    })
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { current_password: '', password: '', confirmation: '' },
  })
  const { errors, isDirty } = form.formState
  const change = useMutation({
    meta: { showsFieldErrors: true },
    mutationFn: ({ current_password, password }: z.infer<typeof schema>) =>
      api.PUT('/auth/password', { body: { current_password, password } }),
    onSuccess: () => {
      toast.success(t('settings.passwordChanged'))
      form.reset()
    },
    onError: (error) => showServerErrors(error, form.setError, ['current_password', 'password']),
  })
  useUnsavedChangesGuard({ isDirty, isSaving: change.isPending })
  return (
    <form
      noValidate
      onSubmit={(event) => void form.handleSubmit((values) => change.mutate(values))(event)}
      className={CARD}
    >
      {errors.root && <FormError>{errors.root.message}</FormError>}
      <Field label={t('settings.currentPassword')} required error={errors.current_password?.message}>
        {(control) => (
          <PasswordInput
            {...control}
            autoComplete="current-password"
            {...form.register('current_password')}
          />
        )}
      </Field>
      <Field label={t('settings.newPassword')} required error={errors.password?.message}>
        {(control) => (
          <PasswordInput {...control} autoComplete="new-password" {...form.register('password')} />
        )}
      </Field>
      <Field label={t('settings.confirmPassword')} required error={errors.confirmation?.message}>
        {(control) => (
          <PasswordInput {...control} autoComplete="new-password" {...form.register('confirmation')} />
        )}
      </Field>
      <Button type="submit" disabled={change.isPending}>
        {t('common.save')}
      </Button>
    </form>
  )
}

function Appearance() {
  const { t, i18n } = useTranslation()
  const { theme, setTheme } = useTheme()
  return (
    <div className={CARD}>
      <section>
        <h2 className="mb-3 font-medium">{t('settings.accent')}</h2>
        <AccentPicker />
      </section>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t('settings.theme')}>
          {({ id }) => (
            <Select value={theme} onValueChange={(value) => setTheme(value as Theme)}>
              <SelectTrigger id={id} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEMES.map((name) => (
                  <SelectItem key={name} value={name}>
                    {t(`settings.themes.${name}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
        <Field label={t('settings.language')}>
          {({ id }) => (
            <Select value={i18n.language} onValueChange={(value) => void i18n.changeLanguage(value)}>
              <SelectTrigger id={id} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LANGUAGES).map(([code, name]) => (
                  <SelectItem key={code} value={code}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
      </div>
    </div>
  )
}

export function SettingsPage() {
  const { t } = useTranslation()
  const { tab = PROFILE } = route.useSearch()
  const navigate = route.useNavigate()
  const showTab = (next: string) =>
    void navigate({ search: { tab: next === PROFILE ? undefined : (next as SettingsTab) }, replace: true })
  return (
    <>
      <PageHeader title={t('settings.title')} description={t('settings.subtitle')} />
      <Tabs value={tab} onValueChange={showTab}>
        <TabsList className="mb-2">
          <TabsTrigger value={PROFILE}>{t('settings.profile')}</TabsTrigger>
          <TabsTrigger value="appearance">{t('settings.appearance')}</TabsTrigger>
          <TabsTrigger value="security">{t('settings.security')}</TabsTrigger>
        </TabsList>
        <TabsContent value={PROFILE}>
          <ProfileForm />
        </TabsContent>
        <TabsContent value="appearance">
          <Appearance />
        </TabsContent>
        <TabsContent value="security">
          <PasswordForm />
        </TabsContent>
      </Tabs>
    </>
  )
}
