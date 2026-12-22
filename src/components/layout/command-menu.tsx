import { useNavigate } from '@tanstack/react-router'
import { LogOutIcon, MoonIcon, PackagePlusIcon, SearchIcon, ShieldPlusIcon, SunIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isAllowed, useMe } from '@/app/auth'
import { NAVIGATION } from '@/app/navigation'
import { useTheme } from '@/app/theme'
import { NEW_RECORD } from '@/components/data-table/list-search'
import { Button } from '@/components/ui/button'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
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
  const pages = NAVIGATION.flatMap((group) => group.items).filter((item) => isAllowed(me, item.anyOf))

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      setIsOpen((open) => !open)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const run = (action: () => void) => () => {
    setIsOpen(false)
    action()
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
      <CommandDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        title={t('command.open')}
        description={t('command.placeholder')}
        showCloseButton={false}
      >
        <CommandInput placeholder={t('command.placeholder')} />
        <CommandList>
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
      </CommandDialog>
    </>
  )
}
