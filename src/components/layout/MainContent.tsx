import { useState } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { SidebarV2 as Sidebar } from '@/components/sidebar/SidebarV2';
import { NavigationBar } from '@/components/layout/NavigationBar';
// import { TaskView } from '../tasks/TaskView';
import { ListView } from '../panels/ListView';

export function MainContent() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const selectedTask = useAppSelector((state) => state.ui.selectedTask);

  return (
    <div className="flex h-screen bg-background">
      <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
      <div className="flex flex-col flex-1">
        <NavigationBar sidebarOpen={sidebarOpen} onSidebarToggle={() => setSidebarOpen(!sidebarOpen)} />
        {/* This is where the task content or placeholder will be rendered */}
        <div className="flex-1 overflow-auto">
          {selectedTask ? (
            <ListView />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <h2 className="text-2xl font-semibold text-muted-foreground">
                  Select a task to get started
                </h2>
                <p className="mt-2 text-muted-foreground">
                  Select a task from the sidebar
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
