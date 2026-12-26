import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ImportFormat } from '../types'

const selectClass =
  'h-9 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring'
const optionLabels: Record<string, string> = { '\t': 'Tab', ' ': 'Space', '': 'None' }

function formatRelationExample(example: string) {
  try {
    return JSON.stringify(JSON.parse(example), null, 2)
  } catch {
    return undefined
  }
}

export function DatasetImportFields({
  formats,
  selected,
  format,
  options,
  onFormatChange,
  onOptionChange,
}: {
  formats: ImportFormat[]
  selected: string
  format: ImportFormat | undefined
  options: Record<string, string>
  onFormatChange: (name: string) => void
  onOptionChange: (name: string, value: string) => void
}) {
  const { t } = useTranslation()
  const example = format?.example
    .trim()
    .replace(/column_data|column_label/g, (column) => options[column] || column)
  const formattedRelationExample =
    format?.display_name === 'JSONL(Relation)' && example
      ? formatRelationExample(example)
      : undefined

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="dataset-import-format">{t('react.file-format', 'File format')}</Label>
        <select
          id="dataset-import-format"
          className={selectClass}
          value={selected}
          required
          onChange={(event) => onFormatChange(event.target.value)}
        >
          <option value="">{t('dataset.importDataMessage1', 'Select a format')}</option>
          {formats.map(({ display_name }) => (
            <option key={display_name} value={display_name}>
              {display_name}
            </option>
          ))}
        </select>
      </div>
      {Object.entries(format?.properties ?? {}).map(([key, field]) => (
        <div key={key} className="grid gap-2">
          <Label htmlFor={`dataset-import-${key}`}>{field.title}</Label>
          {field.enum ? (
            <select
              id={`dataset-import-${key}`}
              className={selectClass}
              value={options[key] ?? ''}
              onChange={(event) => onOptionChange(key, event.target.value)}
            >
              {field.enum.map((value) => (
                <option key={value} value={value}>
                  {optionLabels[value] ?? value}
                </option>
              ))}
            </select>
          ) : (
            <Input
              id={`dataset-import-${key}`}
              required
              value={options[key] ?? ''}
              onChange={(event) => onOptionChange(key, event.target.value)}
            />
          )}
        </div>
      ))}
      {example && (
        <details>
          <summary className="w-fit cursor-pointer text-sm font-medium">
            {t('labels.importMessage1', 'Example file')}
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-md border bg-muted p-3 text-sm">
            <code>{example}</code>
          </pre>
          {formattedRelationExample && (
            <div className="mt-3">
              <p className="text-sm text-muted-foreground">
                {t('react.formatted-relation-example', 'Formatted example')}
              </p>
              <pre className="mt-2 overflow-x-auto rounded-md border bg-muted p-3 text-sm">
                <code>{formattedRelationExample}</code>
              </pre>
            </div>
          )}
        </details>
      )}
    </>
  )
}
