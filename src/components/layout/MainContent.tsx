import { useState } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { NavigationBar } from '@/components/layout/NavigationBar';
import { PanelView } from '../panels/PanelView';

export function MainContent() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const selectedPanelId = useAppSelector((state) => state.ui.selectedPanelId);

  return (
    <div className="flex h-screen bg-background">
      <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
      <div className="flex flex-col flex-1">
        <NavigationBar sidebarOpen={sidebarOpen} onSidebarToggle={() => setSidebarOpen(!sidebarOpen)} />
        {/* This is where the panel content or placeholder will be rendered */}
        <div className="flex-1 overflow-auto">
          {selectedPanelId ? (
            <PanelView panelId={selectedPanelId} />
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}
