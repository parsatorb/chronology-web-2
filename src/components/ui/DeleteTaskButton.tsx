import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTRPC } from '@/utils/trpc';
import { useAppDispatch } from '@/hooks/redux';
import { unselectTaskIfDeleted, deleteWindowLayoutForTask } from '@/store/features/ui/uiSlice';

interface DeleteTaskButtonProps {
  taskId: string;
  panelId: string;
  className?: string;
}

export function DeleteTaskButton({ taskId, panelId, className }: DeleteTaskButtonProps) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();

  const { mutate: deleteTaskMutation } = useMutation(
    trpc.tasks.delete.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.tasks.getAll.queryKey(),
        });
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getAll.queryKey(),
        });
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getById.queryKey({ id: panelId }),
        });
        dispatch(unselectTaskIfDeleted(taskId)); // Unselect task if it was the selected one
        dispatch(deleteWindowLayoutForTask({ panelId, taskId })); // Delete window layout
      },
    })
  );

  const handleDeleteTask = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent other click events from firing
    deleteTaskMutation({ taskId });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className || "h-6 w-6 flex-shrink-0"}
      onClick={handleDeleteTask}
    >
      <Trash2 className="h-3 w-3" />
    </Button>
  );
}
