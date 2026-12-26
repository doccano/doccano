import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function ProjectGuide() {
  const { t } = useTranslation()
  const [active, setActive] = useState(0)
  const steps = [
    { title: t('projectHome.importData', 'Import a dataset'), video: 'dA4ID1DSxCE' },
    {
      title: t('projectHome.createLabels', 'Create labels for this project'),
      video: '1bSML270quU',
    },
    {
      title: t('projectHome.addMembers', 'Add members for collaborative work'),
      video: 'NI09dcBz-qA',
    },
    {
      title: t('projectHome.defineGuideline', 'Define a guideline for the work'),
      video: 'AvvX3Xs32nA',
    },
    { title: t('projectHome.annotateDataset', 'Annotate the dataset'), video: 'F3XoSdyiMhA' },
    { title: t('projectHome.viewStatistics', 'View statistics'), video: 'kfRpa0mNQMY' },
    { title: t('projectHome.exportDataset', 'Export the dataset'), video: 'Pfy_QcHEeQ4' },
  ]

  return (
    <ol className="divide-y border-t" role="list">
      {steps.map(({ title, video }, index) => (
        <li key={title}>
          <button
            type="button"
            aria-expanded={active === index}
            aria-controls={`project-guide-step-${index}`}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-accent"
            onClick={() => setActive(index)}
          >
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
            >
              {index + 1}
            </span>
            {title}
          </button>
          <div id={`project-guide-step-${index}`} hidden={active !== index}>
            {active === index && (
              <div className="grid gap-4 px-4 pb-4 sm:pl-14">
                <iframe
                  title={title}
                  src={`https://www.youtube-nocookie.com/embed/${video}`}
                  loading="lazy"
                  allowFullScreen
                  className="aspect-video w-full max-w-[560px] rounded-md border bg-muted"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    disabled={index === 0}
                    onClick={() => setActive(index - 1)}
                  >
                    {t('react.back', 'Back')}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={index === steps.length - 1}
                    onClick={() => setActive(index + 1)}
                  >
                    {t('generic.continue', 'Continue')}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
