import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { SidebarV2 } from '@/components/sidebar/SidebarV2';
import { NavigationBar } from '@/components/layout/NavigationBar';
import { ListView } from '../panels/ListView';
import { NewTaskView } from '../tasks/NewTaskView';
import { setSidebarOpen } from '@/store/features/ui/uiSlice';

export function MainContent() {
  const dispatch = useAppDispatch();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const selectedTask = useAppSelector((state) => state.ui.selectedTask);

  const handleSidebarOpenChange = (open: boolean) => {
    dispatch(setSidebarOpen(open));
  };

  return (
    <div className="flex h-screen bg-background">
      <SidebarV2 open={sidebarOpen} onOpenChange={handleSidebarOpenChange} />
      <div className="flex flex-col flex-1">
        <NavigationBar sidebarOpen={sidebarOpen} onSidebarToggle={() => handleSidebarOpenChange(!sidebarOpen)} />
        {/* This is where the task content or placeholder will be rendered */}
        <div className="flex-1 overflow-auto">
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
