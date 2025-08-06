import { useState, useEffect } from 'react';
import { Menu, PanelLeftClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppSelector, useAppDispatch } from '@/hooks/redux';
import { useTRPC } from '@/utils/trpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deselectTasks } from '@/store/features/ui/uiSlice';

interface NavigationBarProps {
  sidebarOpen: boolean;
  onSidebarToggle: () => void;
}

export function NavigationBar({ sidebarOpen, onSidebarToggle }: NavigationBarProps) {
  const dispatch = useAppDispatch();
  const selectedTask = useAppSelector((state) => state.ui.selectedTask);
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const [taskName, setTaskName] = useState('');

  const { mutate: updateTaskName } = useMutation(
    trpc.tasks.update.mutationOptions({
      onSuccess: async (updatedTask) => {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.tasks.getById.queryKey({ taskId: updatedTask.id }),
          }),
          queryClient.invalidateQueries({
            queryKey: trpc.tasks.getAll.queryKey(),
          }),
          queryClient.invalidateQueries({
            queryKey: trpc.panels.getAll.queryKey(),
          }),
        ]);
      },
    }),
  );

  useEffect(() => {
    if (selectedTask) {
      setTaskName(selectedTask.name);
    } else {
      setTaskName('');
    }
  }, [selectedTask]);

  const handleTaskNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTaskName(e.target.value);
  };

  const handleTaskNameBlur = () => {
    if (selectedTask) {
      const trimmedName = taskName.trim();
      if (trimmedName !== selectedTask.name) {
        if (trimmedName) {
          updateTaskName({ id: selectedTask.id, name: trimmedName });
        } else {
          // If the name is empty, reset it to the original name and deselect
          setTaskName(selectedTask.name);
          dispatch(deselectTasks());
        }
      }
    }
  };

  const handleTaskNameKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  return (
    <div className="h-16 bg-background flex items-center px-4">
      <Button variant="ghost" size="icon" onClick={onSidebarToggle}>
        {sidebarOpen ? <PanelLeftClose className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>
      {selectedTask ? (
        <div className="flex items-center ml-4 flex-1 max-w-2xl">
          <Input
            className="text-lg font-semibold h-auto py-1 border-transparent focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-input w-full"
            value={taskName}
            onChange={handleTaskNameChange}
            onBlur={handleTaskNameBlur}
            onKeyUp={handleTaskNameKeyUp}
            placeholder="Task Name"
          />
        </div>
      ):
        <div className="flex items-center ml-4 flex-1 max-w-2xl">
          <div 
            className="text-lg font-semibold h-auto py-1 px-3 border-transparent focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-input w-full"
            >
            New Forecast
          </div>
        </div>
      }
    </div>
  );
}
