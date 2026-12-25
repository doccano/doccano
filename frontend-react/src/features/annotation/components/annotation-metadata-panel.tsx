import { useTranslation } from 'react-i18next'
import type { Example } from '@/features/dataset/types'

export function AnnotationMetadataPanel({
  meta,
  open,
  onToggle,
}: {
  meta: Example['meta']
  open: boolean
  onToggle: (open: boolean) => void
}) {
  const { t } = useTranslation()

  return (
    <details
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
      className="min-w-0"
    >
      <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">
        {t('dataset.metadata', 'Metadata')}
      </summary>
      <dl className="grid gap-2 px-3 pb-3 text-sm wrap-anywhere">
        {Object.entries(meta).map(([key, value]) => (
          <div key={key} className="grid gap-0.5">
            <dt className="font-medium">{key}</dt>
            <dd className="text-muted-foreground">
              {typeof value === 'string' ? value : JSON.stringify(value)}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
