import type { TFunction } from 'i18next'
import { projectTypes, type LabelKind, type ProjectSection, type ProjectType } from './types'

const projectsWithLabels = new Set<string>([
  'DocumentClassification',
  'SequenceLabeling',
  'IntentDetectionAndSlotFilling',
  'ImageClassification',
  'BoundingBox',
  'Segmentation',
])

const annotationSections = {
  DocumentClassification: 'text-classification',
  ImageClassification: 'image-classification',
  ImageCaptioning: 'image-captioning',
  BoundingBox: 'object-detection',
  Segmentation: 'segmentation',
  Speech2text: 'speech-to-text',
  IntentDetectionAndSlotFilling: 'intent-detection-and-slot-filling',
  SequenceLabeling: 'sequence-labeling',
  Seq2seq: 'sequence-to-sequence',
} as const satisfies Record<ProjectType, ProjectSection>

export function getProjectTypeLabel(type: string, t: TFunction) {
  const message = projectTypes[type as ProjectType]
  return message ? t(message[0], { defaultValue: message[1] }) : type
}

export function supportsProjectLabels(type: string) {
  return projectsWithLabels.has(type)
}

export function getProjectLabelKinds(type: string, useRelation = false): LabelKind[] {
  if (type === 'IntentDetectionAndSlotFilling') return ['category', 'span']
  if (type === 'SequenceLabeling') return useRelation ? ['span', 'relation'] : ['span']
  return supportsProjectLabels(type) ? ['category'] : []
}

export function getAnnotationSection(projectType: string) {
  if (!Object.hasOwn(annotationSections, projectType)) return undefined
  return annotationSections[projectType as ProjectType]
}
