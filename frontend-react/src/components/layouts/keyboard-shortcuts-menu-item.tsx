import { Keyboard } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

export function KeyboardShortcutsMenuItem({ onSelect }: { onSelect: () => void }) {
  const { t } = useTranslation()

  return (
    <DropdownMenuItem onSelect={onSelect}>
      <Keyboard aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
      {t('react.keyboard-shortcuts', 'Keyboard shortcuts')}
    </DropdownMenuItem>
  )
}
