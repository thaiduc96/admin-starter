import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ConfirmProvider } from '@/components/confirm'
import { Toaster } from '@/components/ui/sonner'
import { queryClient } from './query-client'
import type { AppRouter } from './router'
import { ThemeProvider } from './theme'

export function App({ router }: { router: AppRouter }) {
  const { t } = useTranslation()
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <ConfirmProvider>
          <RouterProvider router={router} />
        </ConfirmProvider>
        {/* An open drawer switches the pointer off for the rest of the page; a toast must stay clickable.
            In the middle of a wide screen, it does not cover the drawer's close button. */}
        <Toaster
          position="top-center"
          containerAriaLabel={t('common.messages')}
          toastOptions={{ style: { pointerEvents: 'auto' } }}
        />
      </QueryClientProvider>
    </ThemeProvider>
  )
}
