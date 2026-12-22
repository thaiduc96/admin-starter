import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { ConfirmProvider } from '@/components/confirm'
import { Toaster } from '@/components/ui/sonner'
import { queryClient } from './query-client'
import type { AppRouter } from './router'
import { ThemeProvider } from './theme'

export function App({ router }: { router: AppRouter }) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <ConfirmProvider>
          <RouterProvider router={router} />
        </ConfirmProvider>
        <Toaster position="top-right" />
      </QueryClientProvider>
    </ThemeProvider>
  )
}
