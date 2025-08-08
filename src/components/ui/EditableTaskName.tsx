import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTRPC } from '@/utils/trpc';
import { RouterOutputs } from '@/shared/types/Router.types';

type Task = RouterOutputs['tasks']['getAll'][number];

interface EditableTaskNameProps {
  task: Task;
  panel_id?: string;
}

export function EditableTaskName({ task, panel_id }: EditableTaskNameProps) {
  const [taskName, setTaskName] = useState(task.name);
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const { mutate: updateTaskName } = useMutation(trpc.tasks.update.mutationOptions({
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: trpc.tasks.getById.queryKey({ taskId: task.id }),
        }),
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getById.queryKey({ id: panel_id }),
        }),
        queryClient.invalidateQueries({
          queryKey: trpc.tasks.getAll.queryKey(),
        }),
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getAll.queryKey(),
        }),
      ]);
    },
  }));

  useEffect(() => {
    setTaskName(task.name);
  }, [task]); // Depend on task object to update when task changes

  const handleTaskNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTaskName(e.target.value);
  };

  const handleTaskNameBlur = () => {
    if (taskName.trim() !== task.name) {
      updateTaskName({ id: task.id, name: taskName.trim() });
    }
  };

  const handleTaskNameKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur(); // Trigger blur to save changes
    }
  };

  const handleInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
    e.stopPropagation(); // Prevent the click event from bubbling up to the Rnd component
  };

  return (
    <Input
      className="text-lg font-semibold h-auto py-1 border-transparent bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-input w-full mb-2"
      value={taskName}
      onChange={handleTaskNameChange}
      onBlur={handleTaskNameBlur}
      onKeyUp={handleTaskNameKeyUp}
      onClick={handleInputClick} // Add onClick handler to stop propagation
      placeholder="Task Name"
    />
  );
}
