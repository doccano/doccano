import type { UseMutationResult } from '@tanstack/react-query'
import { DialogClose } from '@/components/ui/dialog'
import { useState, type SubmitEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  saveAutoLabelingConfig,
  testAutoLabelingExtraction,
  testAutoLabelingMapping,
  testAutoLabelingRequest,
} from '../api/auto-labeling-api'
import type { AutoLabelingConfig, AutoLabelingTaskType, AutoLabelingTemplate } from '../types'
import { initialParameters, parseLabelMapping, parseModelAttributes } from '../utils'
import {
  ConnectionFields,
  ExtractionFields,
  MappingFields,
  type Preview,
} from './auto-labeling-configuration-fields'

const steps = ['connection', 'extraction', 'mapping'] as const
type Step = (typeof steps)[number]

export function AutoLabelingConfigurationForm({
  projectId,
  sampleKind,
  config,
  taskType,
  template,
  operation,
  onBack,
  onSaved,
}: {
  projectId: number
  sampleKind: 'text' | 'image' | 'audio'
  config?: AutoLabelingConfig
  taskType: AutoLabelingTaskType
  template: AutoLabelingTemplate
  operation: Pick<
    UseMutationResult<void, Error, () => Promise<void>>,
    'mutate' | 'reset' | 'isPending' | 'error'
  >
  onBack?: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [step, setStep] = useState<Step>('connection')
  const [parameters, setParameters] = useState(() =>
    initialParameters(template.schema, config?.model_attrs),
  )
  const [sample, setSample] = useState<string | File>('')
  const [rule, setRule] = useState(config?.template ?? template.template)
  const [mapping, setMapping] = useState(JSON.stringify(config?.label_mapping ?? {}, null, 2))
  const [results, setResults] = useState<Partial<Record<Step, Preview>>>({})
  const [validation, setValidation] = useState('')

  const busy = operation.isPending
  const stepIndex = steps.indexOf(step)
  const passed = Boolean(results[step])
  const error = validation || operation.error?.message
  const titles = {
    connection: t('react.auto-labeling-parameters', 'Connection'),
    extraction: t('react.auto-labeling-extraction', 'Label extraction'),
    mapping:
      taskType === 'Text'
        ? t('react.auto-labeling-result', 'Result')
        : t('react.auto-labeling-mapping', 'Label mapping'),
  }

  function clearErrors() {
    setValidation('')
    operation.reset()
  }

  function invalidateResultsFrom(changedStep: Step) {
    clearErrors()
    setResults((current) => {
      const next = { ...current }
      for (const affectedStep of steps.slice(steps.indexOf(changedStep))) {
        delete next[affectedStep]
      }
      return next
    })
  }

  function changeParameter(name: string, value: string) {
    setParameters((current) => ({ ...current, [name]: value }))
    invalidateResultsFrom('connection')
  }

  function changeSample(value: string | File) {
    setSample(value)
    invalidateResultsFrom('connection')
  }

  function changeRule(value: string) {
    setRule(value)
    invalidateResultsFrom('extraction')
  }

  function changeMapping(value: string) {
    setMapping(value)
    invalidateResultsFrom('mapping')
  }

  function readParameters() {
    const parsed = parseModelAttributes(template.schema, parameters, config?.model_attrs)
    if ('invalidField' in parsed) {
      setValidation(
        t('react.auto-labeling-invalid-parameter', {
          defaultValue: 'Enter a JSON object for {field}.',
          field: parsed.invalidField,
        }),
      )
      return
    }
    return parsed.attributes
  }

  function runTest(test: () => Promise<unknown>) {
    operation.mutate(async () => {
      const value = await test()
      setResults((current) => ({ ...current, [step]: { value } }))
    })
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    clearErrors()

    if (passed && step !== 'mapping') {
      setStep(steps[stepIndex + 1])
      return
    }

    if (step === 'connection') {
      const modelAttrs = readParameters()
      if (!modelAttrs || !sample) return
      runTest(() =>
        testAutoLabelingRequest(
          projectId,
          {
            model_name: template.schema.title,
            model_attrs: modelAttrs,
          },
          sample,
        ),
      )
    } else if (step === 'extraction' && results.connection) {
      const response = results.connection.value
      runTest(() =>
        testAutoLabelingExtraction(projectId, { task_type: taskType, template: rule }, response),
      )
    } else if (step === 'mapping' && results.extraction) {
      const labelMapping = parseLabelMapping(mapping)
      if (!labelMapping) {
        setValidation(
          t(
            'react.auto-labeling-invalid-mapping',
            'Enter a JSON object with label names as values.',
          ),
        )
        return
      }
      const values = { task_type: taskType, label_mapping: labelMapping }
      if (!passed) {
        const extracted = results.extraction.value
        runTest(() => testAutoLabelingMapping(projectId, values, extracted))
        return
      }
      const modelAttrs = readParameters()
      if (!modelAttrs) return
      operation.mutate(async () => {
        await saveAutoLabelingConfig(
          projectId,
          {
            ...values,
            model_name: template.schema.title,
            model_attrs: modelAttrs,
            template: rule,
          },
          config,
        )
        onSaved()
      })
    }
  }

  function goBack() {
    if (step === 'connection') {
      onBack?.()
      return
    }
    clearErrors()
    setStep(steps[stepIndex - 1])
  }

  return (
    <form onSubmit={submit} className="grid min-w-0 gap-4" aria-busy={busy}>
      <ol className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
        {steps.map((item, index) => (
          <li
            key={item}
            aria-current={step === item ? 'step' : undefined}
            className="aria-[current=step]:font-semibold aria-[current=step]:text-foreground"
          >
            {index + 1}. {titles[item]}
          </li>
        ))}
      </ol>
      <fieldset disabled={busy} className="grid min-w-0 gap-4">
        {step === 'connection' && (
          <ConnectionFields
            template={template}
            parameters={parameters}
            sample={sample}
            sampleKind={sampleKind}
            response={results.connection}
            onParameterChange={changeParameter}
            onSampleChange={changeSample}
          />
        )}
        {step === 'extraction' && results.connection && (
          <ExtractionFields
            response={results.connection}
            rule={rule}
            extracted={results.extraction}
            onRuleChange={changeRule}
          />
        )}
        {step === 'mapping' && results.extraction && (
          <MappingFields
            taskType={taskType}
            extracted={results.extraction}
            mapping={mapping}
            mapped={results.mapping}
            onMappingChange={changeMapping}
          />
        )}
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive wrap-anywhere">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="ghost" disabled={busy}>
            {t('generic.cancel', 'Cancel')}
          </Button>
        </DialogClose>
        {(step !== 'connection' || onBack) && (
          <Button type="button" variant="outline" disabled={busy} onClick={goBack}>
            {t('react.previous', 'Previous')}
          </Button>
        )}
        <Button type="submit" disabled={busy}>
          {busy
            ? t('generic.loading', 'Loading…')
            : !passed
              ? t('react.auto-labeling-test', 'Test')
              : step !== 'mapping'
                ? t('react.next', 'Next')
                : t('generic.save', 'Save')}
        </Button>
      </div>
    </form>
  )
}
