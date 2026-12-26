import { useTranslation } from 'react-i18next'
import textClassification from '@/assets/images/tasks/text_classification.png'
import sequenceLabeling from '@/assets/images/tasks/sequence_labeling.png'
import seq2seq from '@/assets/images/tasks/seq2seq.png'
import intentDetection from '@/assets/images/tasks/intent_detection.png'
import imageClassification from '@/assets/images/tasks/image_classification.png'
import imageCaptioning from '@/assets/images/tasks/image_captioning.jpg'
import objectDetection from '@/assets/images/tasks/object_detection.jpg'
import segmentation from '@/assets/images/tasks/segmentation.jpg'
import speechToText from '@/assets/images/tasks/speech_to_text.png'
import { getProjectTypeLabel } from '../utils'
import type { ProjectType } from '../types'

const previews: Record<ProjectType, string> = {
  DocumentClassification: textClassification,
  SequenceLabeling: sequenceLabeling,
  Seq2seq: seq2seq,
  IntentDetectionAndSlotFilling: intentDetection,
  ImageClassification: imageClassification,
  ImageCaptioning: imageCaptioning,
  BoundingBox: objectDetection,
  Segmentation: segmentation,
  Speech2text: speechToText,
}

export function ProjectTypeField({
  value,
  onChange,
}: {
  value: ProjectType
  onChange: (value: ProjectType) => void
}) {
  const { t } = useTranslation()
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold">
        {t('overview.projectType', 'Project type')}
      </legend>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {(Object.keys(previews) as ProjectType[]).map((type) => (
          <label key={type} className="cursor-pointer">
            <input
              className="peer sr-only"
              type="radio"
              name="projectType"
              checked={value === type}
              onChange={() => onChange(type)}
            />
            <span className="block h-full overflow-hidden rounded-lg border peer-checked:border-primary peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:cursor-default">
              <img
                src={previews[type]}
                alt=""
                loading="lazy"
                className="h-28 w-full bg-white object-contain sm:h-36"
              />
              <span className="flex items-start gap-2 px-3 py-2 text-sm font-medium">
                {value === type && (
                  <span aria-hidden="true" className="text-primary">
                    ✓
                  </span>
                )}
                {getProjectTypeLabel(type, t)}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
