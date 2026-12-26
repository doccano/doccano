export const projectTypes = {
  DocumentClassification: ['overview.projectTypes.0', 'Text classification'] as const,
  SequenceLabeling: ['overview.projectTypes.1', 'Sequence labeling'] as const,
  Seq2seq: ['overview.projectTypes.2', 'Sequence to sequence'] as const,
  IntentDetectionAndSlotFilling: [
    'overview.projectTypes.3',
    'Intent detection and slot filling',
  ] as const,
  ImageClassification: ['overview.projectTypes.4', 'Image classification'] as const,
  ImageCaptioning: ['overview.projectTypes.5', 'Image captioning'] as const,
  BoundingBox: ['overview.projectTypes.6', 'Object detection'] as const,
  Segmentation: ['overview.projectTypes.7', 'Image segmentation'] as const,
  Speech2text: ['overview.projectTypes.8', 'Speech to text'] as const,
}

export type ProjectType = keyof typeof projectTypes
export type ProjectSection =
  | 'home'
  | 'dataset'
  | 'dataset/import'
  | 'dataset/export'
  | 'dataset/edit'
  | 'labels'
  | 'members'
  | 'comments'
  | 'guideline'
  | 'metrics'
  | 'settings'
  | 'text-classification'
  | 'image-classification'
  | 'image-captioning'
  | 'object-detection'
  | 'segmentation'
  | 'speech-to-text'
  | 'sequence-labeling'
  | 'intent-detection-and-slot-filling'
  | 'sequence-to-sequence'

export type LabelKind = 'category' | 'span' | 'relation'

export type Project = {
  id: number
  name: string
  description: string
  project_type: string
  created_at: string
  author: string
  tags: { id: number; text: string }[]
}

export type ProjectPage = {
  count: number
  next: string | null
  previous: string | null
  results: Project[]
}

export type ProjectDetails = Project & {
  is_text_project: boolean
  updated_at: string
  guideline: string
  single_class_classification: boolean
  random_order: boolean
  collaborative_annotation: boolean
  allow_member_to_create_label_type: boolean
  allow_overlapping?: boolean
  grapheme_mode?: boolean
  use_relation?: boolean
}

export type NewProject = {
  name: string
  description: string
  project_type: ProjectType
  tags: { text: string }[]
  random_order: boolean
  collaborative_annotation: boolean
  single_class_classification: boolean
  allow_member_to_create_label_type: boolean
  allow_overlapping?: boolean
  grapheme_mode?: boolean
  use_relation?: boolean
}

export type ProjectSettingsPatch = Partial<
  Pick<
    ProjectDetails,
    | 'name'
    | 'description'
    | 'random_order'
    | 'collaborative_annotation'
    | 'allow_member_to_create_label_type'
  >
> & { tag_names?: string[] }
