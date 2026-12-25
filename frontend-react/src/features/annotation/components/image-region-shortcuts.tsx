import { useTranslation } from 'react-i18next'

export function ImageRegionShortcuts({ segmentation }: { segmentation: boolean }) {
  const { t } = useTranslation()
  const arrows = '↑ ↓ ← →'
  const shortcuts = [
    [t('react.box-undo', 'Undo'), 'Ctrl+Z', '⌘Z'],
    [t('react.box-redo', 'Redo'), 'Ctrl+Shift+Z', 'Ctrl+Y', '⇧⌘Z'],
    [
      segmentation
        ? t('react.polygon-select', 'Select polygons')
        : t('react.box-select', 'Select boxes'),
      'V',
    ],
    [segmentation ? t('react.polygon-draw', 'Draw polygon') : t('react.box-draw', 'Draw box'), 'R'],
    [t('react.canvas-pan', 'Pan image'), t('react.box-shortcut-space-drag', 'Space + drag')],
    [t('react.box-fit-image', 'Fit to screen'), 'F'],
    [t('react.canvas-zoom-in', 'Zoom in'), '+'],
    [t('react.canvas-zoom-out', 'Zoom out'), '−'],
    [t('react.box-duplicate', 'Duplicate'), 'Ctrl+D', '⌘D'],
    [
      segmentation
        ? t('react.polygon-shortcut-move-one', 'Move selected polygons by 1 px')
        : t('react.box-shortcut-move-one', 'Move selected boxes by 1 px'),
      arrows,
    ],
    [
      segmentation
        ? t('react.polygon-shortcut-move-ten', 'Move selected polygons by 10 px')
        : t('react.box-shortcut-move-ten', 'Move selected boxes by 10 px'),
      `Shift + ${arrows}`,
    ],
    [t('react.box-shortcut-toggle-names', 'Toggle label names'), 'T'],
    [
      segmentation
        ? t('react.polygon-shortcut-toggle-lock', 'Lock or unlock selected polygons')
        : t('react.box-shortcut-toggle-lock', 'Lock or unlock selected boxes'),
      'L',
    ],
    [t('react.box-shortcut-cancel', 'Cancel drawing or clear selection'), 'Esc'],
    [t('generic.delete', 'Delete'), 'Delete', 'Backspace (⌫)'],
    [
      segmentation
        ? t('react.polygon-shortcut-toggle-boxes', 'Toggle polygon visibility')
        : t('react.box-shortcut-toggle-boxes', 'Toggle box visibility'),
      'H',
    ],
    [t('react.box-select-all', 'Select all'), 'Ctrl+A', '⌘A'],
    ...(segmentation
      ? [
          [t('react.finish-polygon', 'Finish polygon'), 'Enter'],
          [t('react.undo-point', 'Undo point'), 'Backspace (⌫)'],
          [
            t('react.polygon-shortcut-remove-vertex', 'Remove selected vertex'),
            'Delete',
            'Backspace (⌫)',
          ],
        ]
      : []),
  ]

  return (
    <section className="grid gap-2 border-t pt-3">
      <h3 className="text-sm font-semibold">
        {segmentation
          ? t('overview.projectTypes.7', 'Image segmentation')
          : t('overview.projectTypes.6', 'Object detection')}
      </h3>
      <dl className="grid gap-2 text-sm">
        {shortcuts.map(([action, ...keys]) => (
          <div key={action} className="flex justify-between gap-4">
            <dt>{action}</dt>
            <dd className="flex flex-wrap items-start justify-end gap-1">
              {keys.map((key) => (
                <kbd key={key} className="rounded border px-1.5 py-0.5 text-xs whitespace-nowrap">
                  {key}
                </kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        {segmentation
          ? t(
              'react.polygon-shortcut-context',
              'With the canvas focused, hold an arrow key to keep moving selected polygons. Enter finishes a polygon in progress. Project label shortcuts take precedence.',
            )
          : t(
              'react.box-shortcut-context',
              'Arrow keys move selected boxes when the canvas has focus. Hold a key to keep moving. Project label shortcuts take precedence.',
            )}
      </p>
    </section>
  )
}
