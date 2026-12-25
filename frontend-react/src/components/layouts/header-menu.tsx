import { useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useThemePreference } from '@/hooks/use-theme-preference'
import { AccountMenuLabel } from './account-menu-label'
import { KeyboardShortcutsDialog } from './keyboard-shortcuts-dialog'
import { KeyboardShortcutsMenuItem } from './keyboard-shortcuts-menu-item'
import { LanguageMenu } from './language-menu'
import { LogoutMenuItem } from './logout-menu-item'
import { ThemeMenu } from './theme-menu'

export type HeaderAccount = { username: string; busy: boolean; onLogout: () => void }

export function HeaderMenu({
  account,
  shortcutDetails,
}: {
  account?: HeaderAccount
  shortcutDetails?: ReactNode
}) {
  const { t } = useTranslation()
  const themePreference = useThemePreference()
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={menuTrigger}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={
              account ? t('react.account-menu', 'Account menu') : t('settings.title', 'Settings')
            }
            disabled={account?.busy}
          >
            <span aria-hidden="true" className="text-xl leading-none">
              ⋮
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-40"
          onCloseAutoFocus={(event) => {
            if (shortcutsOpen) event.preventDefault()
          }}
        >
          {account && (
            <>
              <AccountMenuLabel username={account.username} />
              <DropdownMenuSeparator />
            </>
          )}
          <LanguageMenu />
          <ThemeMenu preference={themePreference} />
          {account && (
            <>
              <DropdownMenuSeparator />
              <KeyboardShortcutsMenuItem onSelect={() => setShortcutsOpen(true)} />
              <DropdownMenuSeparator />
              <LogoutMenuItem onSelect={account.onLogout} />
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {account && (
        <KeyboardShortcutsDialog
          open={shortcutsOpen}
          onOpenChange={setShortcutsOpen}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            menuTrigger.current?.focus()
          }}
        >
          {shortcutDetails}
        </KeyboardShortcutsDialog>
      )}
    </>
  )
}
