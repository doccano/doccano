import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <main className="mx-auto max-w-page px-gutter py-12">
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t('react.page-unavailable', 'Page unavailable')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t(
              'react.the-address-may-be-incorrect-or-the-page-may-still-be-under-development',
              'The address may be incorrect, or the page may still be under development.',
            )}
          </p>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild>
            <a href="/">{t('react.back-to-home', 'Back to home')}</a>
          </Button>
          <Button asChild variant="outline">
            <a href="/projects/">{t('header.projects', 'Projects')}</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
