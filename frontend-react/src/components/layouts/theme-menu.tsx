import { Moon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu'
import { themeOptions, type useThemePreference } from '@/hooks/use-theme-preference'

export function ThemeMenu({ preference }: { preference: ReturnType<typeof useThemePreference> }) {
  const { t } = useTranslation()
  const { theme, isDark, selectTheme } = preference
  const labels = {
    system: t('react.use-device-theme', 'Use device mode'),
    dark: t('react.dark-mode', 'Dark mode'),
    light: t('react.light-mode', 'Light mode'),
  }
  const title = isDark
    ? t('react.design-dark', 'Design: Dark')
    : t('react.design-light', 'Design: Light')
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Moon aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
        {title}
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent sideOffset={4} collisionPadding={8} className="min-w-40">
          <DropdownMenuRadioGroup value={theme} onValueChange={selectTheme}>
            {themeOptions.map((option) => (
              <DropdownMenuRadioItem key={option} value={option}>
                {labels[option]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}
