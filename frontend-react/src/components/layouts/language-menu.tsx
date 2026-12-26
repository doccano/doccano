import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu'
import { locales } from '@/lib/i18n'

export function LanguageMenu() {
  const { t, i18n } = useTranslation()
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Globe aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
        {t('react.language', 'Language')}
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent sideOffset={4} collisionPadding={8}>
          <DropdownMenuRadioGroup
            value={i18n.resolvedLanguage ?? 'en'}
            onValueChange={(code) => void i18n.changeLanguage(code)}
          >
            {Object.entries(locales).map(([code, name]) => (
              <DropdownMenuRadioItem key={code} lang={code} value={code}>
                {name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}
