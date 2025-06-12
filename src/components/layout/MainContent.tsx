import { useAppSelector } from '@/hooks/redux'
import { PanelView } from '../panels/PanelView'; 

export function MainContent() {
  const selectedPanelId = useAppSelector((state) => state.ui.selectedPanelId) 

  if (!selectedPanelId) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-muted-foreground">
            Select a panel to get started
          </h2>
          <p className="mt-2 text-muted-foreground">
            Create a new panel from the sidebar or select an existing one
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto">
      <PanelView panelId={selectedPanelId} /> {/* Render PanelView */}
    </div>
  )
}
