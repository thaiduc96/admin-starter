import { useQuery } from '@tanstack/react-query'
import { getRouteApi, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { config } from '@/app/config'
import { meQuery } from '@/app/session'
import { FormError } from '@/components/form/form-error'
import { BrandMark } from '@/components/layout/app-sidebar'
import { usePageTitle } from '@/lib/page-title'
import { SignInMethods } from './sign-in-methods'

const route = getRouteApi('/login')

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
          <SignInMethods returnTo={returnTo} />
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
