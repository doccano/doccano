import { ChevronDown, Download, Plus, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { LabelKind } from '@/features/projects/types'
import { downloadProjectLabels } from '../api/labels-api'
import type { ProjectLabel } from '../types'
import { labelPageUrl } from '../utils'

export function LabelActionsMenu({
  projectId,
  kind,
  canManage,
  labels,
  busy,
}: {
  projectId: number
  kind: LabelKind
  canManage: boolean
  labels: ProjectLabel[]
  busy: boolean
}) {
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button">
          {t('dataset.actions', 'Actions')}
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-40">
        <DropdownMenuItem asChild>
          <a href={labelPageUrl(projectId, kind, 'add/')}>
            <Plus aria-hidden="true" />
            {t('labels.createLabel', 'Create label')}
          </a>
        </DropdownMenuItem>
        {canManage && (
          <>
            <DropdownMenuItem asChild>
              <a href={labelPageUrl(projectId, kind, 'import/')}>
                <Upload aria-hidden="true" />
                {t('labels.importLabels', 'Import labels')}
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={busy || !labels.length}
              onSelect={() => downloadProjectLabels(labels)}
            >
              <Download aria-hidden="true" />
              {t('labels.exportLabels', 'Export labels')}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
