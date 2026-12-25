import { useId, useState } from 'react'

type AnnotationTab = 'comments' | 'guideline'

export function useAnnotationPanels(hasGuideline: boolean) {
  const ids = { comments: useId(), guideline: useId(), progress: useId() }
  // Keep the most recently selected tab last so closing it reveals the other open tab.
  const [openTabs, setOpenTabs] = useState<AnnotationTab[]>([])
  const [progressOpen, setProgressOpen] = useState(false)
  const visibleTabs = openTabs.filter((tab) => tab !== 'guideline' || hasGuideline)
  const activeTab = visibleTabs.at(-1) ?? ''

  function toggleTab(tab: AnnotationTab) {
    setOpenTabs((current) =>
      current.includes(tab) ? current.filter((item) => item !== tab) : [...current, tab],
    )
  }

  function selectTab(tab: string) {
    if (tab !== 'comments' && tab !== 'guideline') return
    setOpenTabs((current) => {
      if (!current.includes(tab) || current.at(-1) === tab) return current
      return [...current.filter((item) => item !== tab), tab]
    })
  }

  return {
    ids,
    hasGuideline,
    commentsOpen: visibleTabs.includes('comments'),
    guidelineOpen: visibleTabs.includes('guideline'),
    progressOpen,
    sidebarOpen: progressOpen || visibleTabs.length > 0,
    showTabs: visibleTabs.length > 1,
    activeTab,
    toggleTab,
    selectTab,
    toggleProgress: () => setProgressOpen((open) => !open),
  }
}

export type AnnotationPanels = ReturnType<typeof useAnnotationPanels>
