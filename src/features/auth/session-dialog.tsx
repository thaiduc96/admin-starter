import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { forgetAccount } from '@/app/session'
import { useMayDiscardPage } from '@/components/form/unsaved-changes'
import { Modal } from '@/components/modal'
import { Button } from '@/components/ui/button'
import { SignInMethods } from './sign-in-methods'

/**
 * An open drawer takes the focus back from a field with `autoFocus`, and the dialog would then start at the
 * e-mail, where a password typed without looking can be read.
 */
function focusPassword(event: Event) {
  const dialog = event.currentTarget
  const password = dialog instanceof HTMLElement && dialog.querySelector<HTMLElement>('[type=password]')
  if (!password) return
  event.preventDefault()
  password.focus()
}

/**
 * Lies over the page whose session has ended, so that nothing typed there is lost. It closes by signing in
 * only, here or in another tab.
 */
export function SessionDialog({ email }: { email: string }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const mayDiscard = useMayDiscardPage()

  const changeAccount = async () => {
    if (await mayDiscard()) forgetAccount(queryClient)
  }

  return (
    <Modal
      title={t('auth.sessionEnded')}
      description={t('auth.sessionEndedHint')}
      onOpenAutoFocus={focusPassword}
    >
      <SignInMethods email={email} returnTo="/" isMicrosoftInNewTab />
      <Button variant="ghost" onClick={() => void changeAccount()}>
        {t('auth.otherAccount')}
      </Button>
    </Modal>
  )
}
