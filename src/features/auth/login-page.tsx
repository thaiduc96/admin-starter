import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useRouter } from '@tanstack/react-router'
import { Loader2Icon } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { api, ApiError, apiHref, unwrap } from '@/api/client'
import { meQuery } from '@/app/auth'
import { ME_KEY } from '@/app/auth-keys'
import { config } from '@/app/config'
import { Field } from '@/components/form/field'
import { FormError } from '@/components/form/form-error'
import { PasswordInput } from '@/components/form/password-input'
import { showServerErrors } from '@/components/form/server-errors'
import { BrandMark } from '@/components/layout/app-sidebar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { usePageTitle } from '@/lib/page-title'

const route = getRouteApi('/login')

function MicrosoftLogo() {
  return (
    <svg viewBox="0 0 21 21" aria-hidden>
      <path fill="#f25022" d="M1 1h9v9H1z" />
      <path fill="#7fba00" d="M11 1h9v9h-9z" />
      <path fill="#00a4ef" d="M1 11h9v9H1z" />
      <path fill="#ffb900" d="M11 11h9v9h-9z" />
    </svg>
  )
}

function PasswordForm() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const schema = z.object({
    email: z.string().trim().min(1, t('validation.required')),
    password: z.string().min(1, t('validation.required')),
    remember: z.boolean(),
  })
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', remember: false },
  })
  const { errors } = form.formState
  const login = useMutation({
    meta: { showsOwnError: true },
    mutationFn: (body: z.infer<typeof schema>) => unwrap(api.POST('/auth/login', { body })),
    // The login page then sees an account and leaves.
    onSuccess: ({ data }) => queryClient.setQueryData(ME_KEY, data),
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'validation_failed')
        showServerErrors(error, form.setError, ['email', 'password'])
      // Too many attempts, or no connection: stays on screen, since it says when to try again.
      else form.setError('root', { message: error.message })
    },
  })

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => void form.handleSubmit((values) => login.mutate(values))(event)}
    >
      {errors.root && <FormError>{errors.root.message}</FormError>}
      <Field label={t('auth.email')} error={errors.email?.message}>
        {(control) => (
          <Input {...control} type="email" autoComplete="username" autoFocus {...form.register('email')} />
        )}
      </Field>
      <Field label={t('auth.password')} error={errors.password?.message}>
        {(control) => (
          <PasswordInput {...control} autoComplete="current-password" {...form.register('password')} />
        )}
      </Field>
      <Label className="font-normal">
        <Checkbox onCheckedChange={(checked) => form.setValue('remember', checked === true)} />
        {t('auth.remember')}
      </Label>
      <Button type="submit" className="w-full" disabled={login.isPending}>
        {login.isPending && <Loader2Icon className="animate-spin" />}
        {t('auth.submit')}
      </Button>
    </form>
  )
}

/** `path` carries its own search, which <Navigate> would take for a part of the path. */
function ReturnTo({ path }: { path: string }) {
  const router = useRouter()
  useEffect(() => router.history.replace(config.basePath + path), [router, path])
  return null
}

export function LoginPage() {
  const { t } = useTranslation()
  const { return_to: returnTo = '/', error } = route.useSearch()
  const { data: me } = useQuery(meQuery)
  const {
    data: methods,
    error: methodsError,
    refetch: retryMethods,
  } = useQuery({
    queryKey: ['auth-config'],
    queryFn: () => unwrap(api.GET('/auth/config')),
    staleTime: Infinity,
  })

  usePageTitle(t('auth.title'))

  if (me) return <ReturnTo path={returnTo} />

  return (
    <main className="grid min-h-svh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex items-center justify-center bg-card p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <BrandMark />
            <span className="font-semibold">{config.appName}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('auth.title')}</h1>
          <p className="mt-1 mb-6 text-muted-foreground">{t('auth.subtitle')}</p>
          {error && (
            <div className="mb-4">
              <FormError>{t('auth.microsoftFailed')}</FormError>
            </div>
          )}
          {!methods && !methodsError && (
            <output className="block space-y-4" aria-label={t('common.loading')}>
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
            </output>
          )}
          {methodsError && (
            <div role="alert" className="space-y-3 rounded-md bg-danger-soft px-3 py-3 text-danger">
              <p>{methodsError.message}</p>
              <Button variant="outline" size="sm" onClick={() => void retryMethods()}>
                {t('common.retry')}
              </Button>
            </div>
          )}
          {methods?.password && <PasswordForm />}
          {methods?.password && methods.microsoft && (
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
              {t('auth.or')}
            </div>
          )}
          {methods?.microsoft && (
            <Button asChild variant="outline" className="w-full">
              <a href={apiHref('/auth/microsoft/redirect', { return_to: returnTo })}>
                <MicrosoftLogo />
                {t('auth.microsoft')}
              </a>
            </Button>
          )}
          {config.isApiMocked && (
            <p className="mt-6 rounded-md bg-info-soft px-3 py-2 text-xs text-info">{t('auth.mockHint')}</p>
          )}
        </div>
      </div>
      <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3">
          <BrandMark className="size-10" />
          <span className="text-lg font-semibold text-sidebar-accent-foreground">{config.appName}</span>
        </div>
        <svg
          viewBox="0 0 24 24"
          className="absolute top-[10vh] -right-[16vh] size-[62vh] text-sidebar-primary opacity-25"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M6 19 12 5l6 14M8.5 14h7" />
        </svg>
        <div className="relative max-w-md">
          <p className="text-3xl leading-tight font-semibold tracking-tight text-balance text-sidebar-accent-foreground">
            {t('auth.panelTitle')}
          </p>
          <p className="mt-3 text-base">{t('auth.panelBody')}</p>
        </div>
      </div>
    </main>
  )
}
