import { useNavigate } from '@tanstack/react-router'
import { LogOutIcon, MoonIcon, PackagePlusIcon, SearchIcon, ShieldPlusIcon, SunIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isAllowed, useMe } from '@/app/auth'
import { NAVIGATION } from '@/app/navigation'
import { useTheme } from '@/app/theme'
import { NEW_RECORD } from '@/components/data-table/list-search'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { keepOpenForToast, useReturnFocus } from '@/lib/dialog'
import { useSignOut } from './use-sign-out'

/** What can be started from anywhere: each opens the form of its list. */
const NEW_RECORDS = [
  { to: '/products', permission: 'products.create', label: 'products.create', icon: PackagePlusIcon },
  { to: '/roles', permission: 'roles.manage', label: 'roles.create', icon: ShieldPlusIcon },
] as const

const IS_MAC = /mac/i.test(navigator.userAgent)

export function CommandMenu() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const me = useMe()
  const signOut = useSignOut()
  const { setTheme } = useTheme()
  const returnFocus = useReturnFocus()
  const chosen = useRef<() => void>(undefined)
  const pages = NAVIGATION.flatMap((group) => group.items).filter((item) => isAllowed(me, item.anyOf))

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      chosen.current = undefined
      setIsOpen((open) => !open)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const run = (action: () => void) => () => {
    chosen.current = action
    setIsOpen(false)
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="gap-2 font-normal text-muted-foreground sm:w-44 sm:justify-start lg:w-60"
        onClick={() => setIsOpen(true)}
        aria-label={t('command.open')}
      >
        <SearchIcon />
        <span className="hidden sm:inline">{t('command.open')}</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 font-sans text-[11px] sm:inline">
          {IS_MAC ? '⌘K' : 'Ctrl K'}
        </kbd>
      </Button>
      {/* Not the CommandDialog of shadcn/ui: it takes no handlers for the focus, and leaves its title on the page. */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent
          onOpenAutoFocus={returnFocus.onOpenAutoFocus}
          onCloseAutoFocus={(event) => {
            returnFocus.onCloseAutoFocus(event)
            // Only now: a form or question it opens gives the focus back to what has it at this moment.
            chosen.current?.()
            chosen.current = undefined
          }}
          className="overflow-hidden p-0"
          showCloseButton={false}
          onInteractOutside={keepOpenForToast}
        >
          <DialogTitle className="sr-only">{t('command.open')}</DialogTitle>
          <DialogDescription className="sr-only">{t('command.placeholder')}</DialogDescription>
          <Command className="**:data-[slot=command-group]:px-2 **:data-[slot=command-input]:h-12 **:data-[slot=command-input-wrapper]:h-12 **:data-[slot=command-item]:py-3 **:data-[slot=command-item]:[&_svg]:size-5">
            <CommandInput placeholder={t('command.placeholder')} />
            <CommandList label={t('command.open')}>
              <CommandEmpty>{t('command.empty')}</CommandEmpty>
              <CommandGroup heading={t('command.pages')}>
                {pages.map(({ label, to, icon: Icon }) => (
                  <CommandItem key={to} onSelect={run(() => void navigate({ to }))}>
                    <Icon />
                    {t(`nav.${label}`)}
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandGroup heading={t('command.actions')}>
                {NEW_RECORDS.filter(({ permission }) => isAllowed(me, [permission])).map(
                  ({ to, label, icon: Icon }) => (
                    <CommandItem
                      key={to}
                      onSelect={run(() => void navigate({ to, search: { form: NEW_RECORD } }))}
                    >
                      <Icon />
                      {t(label)}
                    </CommandItem>
                  ),
                )}
                <CommandItem onSelect={run(() => setTheme('light'))}>
                  <SunIcon />
                  {t('settings.theme')}: {t('settings.themes.light')}
                </CommandItem>
                <CommandItem onSelect={run(() => setTheme('dark'))}>
                  <MoonIcon />
                  {t('settings.theme')}: {t('settings.themes.dark')}
                </CommandItem>
                <CommandItem onSelect={run(() => void signOut())}>
                  <LogOutIcon />
                  {t('auth.logout')}
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  )
}
