import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2Icon } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { api, ApiError, apiHref, unwrap } from '@/api/client'
import { startSession } from '@/app/session'
import { Field } from '@/components/form/field'
import { FormError } from '@/components/form/form-error'
import { PasswordInput } from '@/components/form/password-input'
import { showServerErrors } from '@/components/form/server-errors'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'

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

function PasswordForm({ email }: { email: string }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const schema = z.object({
    email: z.string().trim().min(1, t('validation.required')),
    password: z.string().min(1, t('validation.required')),
    remember: z.boolean(),
  })
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email, password: '', remember: false },
  })
  const { errors } = form.formState
  const login = useMutation({
    meta: { showsOwnError: true },
    mutationFn: (body: z.infer<typeof schema>) => unwrap(api.POST('/auth/login', { body })),
    // The page around this form then sees the account and goes on by itself.
    onSuccess: ({ data }) => startSession(queryClient, data),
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
          <Input
            {...control}
            type="email"
            autoComplete="username"
            autoFocus={email === ''}
            {...form.register('email')}
          />
        )}
      </Field>
      <Field label={t('auth.password')} error={errors.password?.message}>
        {(control) => (
          <PasswordInput
            {...control}
            autoComplete="current-password"
            autoFocus={email !== ''}
            {...form.register('password')}
          />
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

interface SignInMethodsProps {
  /** Who is expected; empty for anybody. */
  email?: string
  /** The page Microsoft comes back to. */
  returnTo: string
  /** Leaves for Microsoft in another tab, so this page stays as it is. */
  isMicrosoftInNewTab?: boolean
}

/** Every way to sign in that the server offers. */
export function SignInMethods({ email = '', returnTo, isMicrosoftInNewTab = false }: SignInMethodsProps) {
  const { t } = useTranslation()
  const {
    data: methods,
    error,
    refetch,
  } = useQuery({
    queryKey: ['auth-config'],
    queryFn: () => unwrap(api.GET('/auth/config')),
    staleTime: Infinity,
  })

  if (error) {
    return (
      <div role="alert" className="space-y-3 rounded-md bg-danger-soft px-3 py-3 text-danger">
        <p>{error.message}</p>
        <Button variant="outline" size="sm" onClick={() => void refetch()}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  if (!methods) {
    return (
      <output className="block space-y-4" aria-label={t('common.loading')}>
        <Skeleton className="h-9" />
        <Skeleton className="h-9" />
        <Skeleton className="h-9" />
      </output>
    )
  }
  return (
    <div>
      {methods.password && <PasswordForm email={email} />}
      {methods.password && methods.microsoft && (
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
          {t('auth.or')}
        </div>
      )}
      {methods.microsoft && (
        <Button asChild variant="outline" className="w-full">
          <a
            href={apiHref('/auth/microsoft/redirect', { return_to: returnTo })}
            {...(isMicrosoftInNewTab && { target: '_blank', rel: 'noopener' })}
          >
            <MicrosoftLogo />
            {t('auth.microsoft')}
          </a>
        </Button>
      )}
      {methods.microsoft && isMicrosoftInNewTab && (
        <p className="mt-2 text-xs text-muted-foreground">{t('auth.microsoftNewTab')}</p>
      )}
    </div>
  )
}
