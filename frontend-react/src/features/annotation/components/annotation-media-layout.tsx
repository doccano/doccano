import type { ComponentProps, ReactNode } from 'react'

export function AnnotationMediaLayout({
  children,
  sidebar,
  ref,
  'aria-busy': busy,
}: Pick<ComponentProps<'div'>, 'ref' | 'aria-busy'> & {
  children: ReactNode
  sidebar?: ReactNode
}) {
  return (
    <div ref={ref} aria-busy={busy} className="@container">
      <div className={`grid min-w-0 ${sidebar ? '@[48rem]:grid-cols-[minmax(0,1fr)_16rem]' : ''}`}>
        {children}
        {sidebar && (
          <aside className="grid min-w-0 content-start divide-y border-t @[48rem]:border-t-0 @[48rem]:border-l">
            {sidebar}
          </aside>
        )}
      </div>
    </div>
  )
}
