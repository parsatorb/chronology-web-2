import { useState } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { SidebarV2 as Sidebar } from '@/components/sidebar/SidebarV2';
import { NavigationBar } from '@/components/layout/NavigationBar';
// import { TaskView } from '../tasks/TaskView';
import { ListView } from '../panels/ListView';
import { NewTaskView } from '../tasks/NewTaskView';

export function MainContent() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const selectedTask = useAppSelector((state) => state.ui.selectedTask);

  return (
    <div className="flex h-screen bg-background">
      <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
      <div className="flex flex-col flex-1">
        <NavigationBar sidebarOpen={sidebarOpen} onSidebarToggle={() => setSidebarOpen(!sidebarOpen)} />
        {/* This is where the task content or placeholder will be rendered */}
        <div className="flex-1 overflow-auto mt-10">
          {selectedTask ? (
            <ListView />
          ) : (
            <NewTaskView/>
          )}
        </div>
      </div>
    </div>
  );
}
