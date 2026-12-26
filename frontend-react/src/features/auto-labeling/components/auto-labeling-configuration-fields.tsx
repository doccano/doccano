import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { AutoLabelingTaskType, AutoLabelingTemplate } from '../types'
import { isObjectField } from '../utils'

export const fieldClass =
  'w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50'

export type Preview = { value: unknown }

function JsonPreview({ title, preview }: { title: string; preview: Preview }) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium">{title}</span>
      <pre tabIndex={0} className="max-h-36 overflow-auto rounded-md bg-muted p-3 text-xs">
        {JSON.stringify(preview.value, null, 2)}
      </pre>
    </div>
  )
}

export function ConnectionFields({
  template,
  parameters,
  sample,
  sampleKind,
  response,
  onParameterChange,
  onSampleChange,
}: {
  template: AutoLabelingTemplate
  parameters: Record<string, string>
  sample: string | File
  sampleKind: 'text' | 'image' | 'audio'
  response?: Preview
  onParameterChange: (name: string, value: string) => void
  onSampleChange: (sample: string | File) => void
}) {
  const { t } = useTranslation()
  const isText = sampleKind === 'text'

  return (
    <>
      <p className="text-sm font-medium">{template.name}</p>
      {Object.entries(template.schema.properties).map(([name, property], index) => {
        const id = `auto-labeling-parameter-${index}`
        const choices =
          property.enum ??
          property.anyOf?.flatMap((item) => (item.const === undefined ? [] : [item.const]))
        const required = template.schema.required?.includes(name)
        const onChange = (value: string) => onParameterChange(name, value)
        return (
          <div key={name} className="grid gap-2">
            <Label htmlFor={id}>{name}</Label>
            {isObjectField(property) ? (
              <textarea
                id={id}
                value={parameters[name]}
                rows={2}
                className={`${fieldClass} font-mono`}
                onChange={(event) => onChange(event.target.value)}
              />
            ) : choices?.length ? (
              <select
                id={id}
                value={parameters[name]}
                required={required}
                className={fieldClass}
                onChange={(event) => onChange(event.target.value)}
              >
                <option value="">—</option>
                {choices.map((choice) => (
                  <option key={choice}>{choice}</option>
                ))}
              </select>
            ) : (
              <Input
                id={id}
                required={required}
                value={parameters[name]}
                readOnly={property.const !== undefined}
                type={/key|secret|token|password/i.test(name) ? 'password' : 'text'}
                autoComplete="off"
                onChange={(event) => onChange(event.target.value)}
              />
            )}
          </div>
        )
      })}
      <div className="grid gap-2">
        <Label htmlFor="auto-labeling-sample">
          {isText
            ? t('react.auto-labeling-sample-text', 'Sample text')
            : t('react.auto-labeling-sample-file', 'Sample file')}
        </Label>
        {isText ? (
          <Input
            id="auto-labeling-sample"
            required
            value={typeof sample === 'string' ? sample : ''}
            onChange={(event) => onSampleChange(event.target.value)}
          />
        ) : (
          <Input
            id="auto-labeling-sample"
            type="file"
            required={!sample}
            accept={sampleKind === 'audio' ? 'audio/*' : 'image/*'}
            onChange={(event) => onSampleChange(event.target.files?.[0] ?? '')}
          />
        )}
        {typeof sample !== 'string' && (
          <p className="text-sm text-muted-foreground wrap-anywhere">{sample.name}</p>
        )}
      </div>
      {response && (
        <JsonPreview title={t('react.auto-labeling-response', 'API response')} preview={response} />
      )}
    </>
  )
}

export function ExtractionFields({
  response,
  rule,
  extracted,
  onRuleChange,
}: {
  response: Preview
  rule: string
  extracted?: Preview
  onRuleChange: (rule: string) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <JsonPreview title={t('react.auto-labeling-response', 'API response')} preview={response} />
      <div className="grid gap-2">
        <Label htmlFor="auto-labeling-rule">
          {t('react.auto-labeling-extraction-template', 'Extraction template')}
        </Label>
        <textarea
          id="auto-labeling-rule"
          required
          rows={6}
          value={rule}
          className={`${fieldClass} font-mono`}
          onChange={(event) => onRuleChange(event.target.value)}
        />
        <p className="text-sm text-muted-foreground">
          {t(
            'react.auto-labeling-extraction-hint',
            'The Jinja2 template receives the API response as input and must produce doccano labels as JSON.',
          )}
        </p>
      </div>
      {extracted && (
        <JsonPreview
          title={t('react.auto-labeling-extracted', 'Extracted labels')}
          preview={extracted}
        />
      )}
    </>
  )
}

export function MappingFields({
  taskType,
  extracted,
  mapping,
  mapped,
  onMappingChange,
}: {
  taskType: AutoLabelingTaskType
  extracted: Preview
  mapping: string
  mapped?: Preview
  onMappingChange: (mapping: string) => void
}) {
  const { t } = useTranslation()
  const isText = taskType === 'Text'

  return (
    <>
      <JsonPreview
        title={t('react.auto-labeling-extracted', 'Extracted labels')}
        preview={extracted}
      />
      {!isText && (
        <div className="grid gap-2">
          <Label htmlFor="auto-labeling-mapping">
            {t('react.auto-labeling-mapping', 'Label mapping')}
          </Label>
          <textarea
            id="auto-labeling-mapping"
            required
            rows={4}
            value={mapping}
            className={`${fieldClass} font-mono`}
            onChange={(event) => onMappingChange(event.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            {t(
              'react.auto-labeling-mapping-hint',
              'Map API labels to project labels in a JSON object. If you provide a mapping, only its listed labels are kept.',
            )}
          </p>
        </div>
      )}
      {mapped && (
        <JsonPreview
          title={
            isText
              ? t('react.auto-labeling-result', 'Result')
              : t('react.auto-labeling-mapped', 'Mapped labels')
          }
          preview={mapped}
        />
      )}
    </>
  )
}
