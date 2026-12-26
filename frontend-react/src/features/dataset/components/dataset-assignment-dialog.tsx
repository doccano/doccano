import { useTranslation } from 'react-i18next'
import type { Member } from '@/features/members/types'
import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { AssignmentStrategy, AssignmentWorkload } from '../types'

type DatasetAssignmentDialogProps = {
  members: Member[]
  busy: boolean
  error: boolean
  close: () => void
  restoreFocus: () => void
  confirm: (strategy: AssignmentStrategy, workloads: AssignmentWorkload[]) => void
}

export function DatasetAssignmentDialog({
  members,
  busy,
  error,
  close,
  restoreFocus,
  confirm,
}: DatasetAssignmentDialogProps) {
  const { t } = useTranslation()
  const [strategy, setStrategy] = useState<AssignmentStrategy>('weighted_sequential')
  const [weights, setWeights] = useState(() =>
    members.map((_, index) => {
      return Math.floor(100 / members.length) + Number(index < 100 % members.length)
    }),
  )
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  const sampling = strategy === 'sampling_without_replacement'
  const validWeights = weights.every(
    (weight) => Number.isInteger(weight) && weight >= 0 && weight <= 100,
  )
  const canAssign = members.length > 0 && validWeights && (sampling ? total > 0 : total === 100)

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close()
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!busy && canAssign) {
              confirm(
                strategy,
                members.map(({ id }, index) => ({ member_id: id, weight: weights[index] })),
              )
            }
          }}
        >
          <div className="grid gap-2">
            <AlertDialogTitle>
              {t('react.assign-examples-to-members', 'Assign examples to members')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                'react.choose-how-to-distribute-examples-that-are-currently-unassigned',
                'Choose how to distribute examples that are currently unassigned.',
              )}
            </AlertDialogDescription>
          </div>
          <fieldset className="grid gap-3" disabled={busy}>
            <div className="grid gap-2">
              <Label htmlFor="dataset-strategy">
                {t('react.assignment-strategy', 'Assignment strategy')}
              </Label>
              <select
                id="dataset-strategy"
                value={strategy}
                onChange={(event) => setStrategy(event.target.value as AssignmentStrategy)}
                className="h-9 rounded-md border border-input bg-card px-2 text-sm"
              >
                <option value="weighted_sequential">
                  {t('react.weighted-sequential', 'Weighted sequential')}
                </option>
                <option value="weighted_random">
                  {t('react.weighted-random', 'Weighted random')}
                </option>
                <option value="sampling_without_replacement">
                  {t('react.sampling-without-replacement', 'Sampling without replacement')}
                </option>
              </select>
            </div>
            <p className="text-sm text-muted-foreground">
              {sampling
                ? t(
                    'react.set-the-percentage-of-examples-to-sample-for-each-member',
                    'Set the percentage of examples to sample for each member.',
                  )
                : t(
                    'react.assignment-weight-total',
                    'Weights must total 100%. Current total: {total}%.',
                    { total },
                  )}
            </p>
            <div className="grid max-h-56 gap-2 overflow-y-auto">
              {members.map(({ id, username }, index) => (
                <div key={id} className="flex items-center justify-between gap-3">
                  <Label htmlFor={`workload-${id}`} className="wrap-anywhere">
                    {username}
                  </Label>
                  <Input
                    id={`workload-${id}`}
                    className="w-24"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    required
                    value={Number.isNaN(weights[index]) ? '' : weights[index]}
                    onChange={(event) => {
                      const weight = event.currentTarget.valueAsNumber
                      setWeights((current) =>
                        current.map((item, i) => (i === index ? weight : item)),
                      )
                    }}
                  />
                </div>
              ))}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {t('react.the-operation-failed-try-again', 'The operation failed. Try again.')}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialogCancel type="button" disabled={busy}>
              {t('generic.cancel', 'Cancel')}
            </AlertDialogCancel>
            <Button type="submit" disabled={busy || !canAssign}>
              {busy ? t('react.working', 'Working…') : t('react.assign', 'Assign')}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
