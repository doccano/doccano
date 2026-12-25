import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

export function LogoutMenuItem({ onSelect }: { onSelect: () => void }) {
  const { t } = useTranslation()

  return (
    <DropdownMenuItem onSelect={onSelect}>
      <LogOut aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
      {t('user.logout', 'Logout')}
    </DropdownMenuItem>
  )
}
