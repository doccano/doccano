import { ChevronDown, Download, RotateCcw, Trash2, Upload, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type DatasetActionsMenuProps = {
  projectId: number
  canAssign: boolean
  canReset: boolean
  canDeleteDataset: boolean
  dialogOpen: boolean
  onAssign: () => void
  onReset: () => void
  onDeleteDataset: () => void
}

export function DatasetActionsMenu({
  projectId,
  canAssign,
  canReset,
  canDeleteDataset,
  dialogOpen,
  onAssign,
  onReset,
  onDeleteDataset,
}: DatasetActionsMenuProps) {
  const { t } = useTranslation()
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button">
          {t('dataset.actions', 'Actions')}
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          if (dialogOpen) event.preventDefault()
        }}
        className="min-w-44"
      >
        <DropdownMenuItem asChild>
          <a href={`/projects/${projectId}/dataset/import/`}>
            <Upload aria-hidden="true" />
            {t('dataset.importDataset', 'Import dataset')}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={`/projects/${projectId}/dataset/export/`}>
            <Download aria-hidden="true" />
            {t('dataset.exportDataset', 'Export dataset')}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!canAssign} onSelect={onAssign}>
          <UserPlus aria-hidden="true" />
          {t('react.assign-to-members', 'Assign to members')}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!canReset} onSelect={onReset}>
          <RotateCcw aria-hidden="true" />
          {t('react.reset-assignments', 'Reset assignments')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={!canDeleteDataset}
          onSelect={onDeleteDataset}
          variant="destructive"
        >
          <Trash2 aria-hidden="true" />
          {t('react.delete-dataset', 'Delete dataset')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
