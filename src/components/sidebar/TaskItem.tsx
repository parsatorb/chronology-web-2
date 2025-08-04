import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { selectTask } from '@/store/features/ui/uiSlice';
import { RouterOutputs } from '@/shared/types/Router.types';

type Task = RouterOutputs['tasks']['getAll'][number];

interface TaskItemProps {
  task: Task;
}

export function TaskItem({ task }: TaskItemProps) {
  const dispatch = useAppDispatch();
  const selectedTask = useAppSelector((state) => state.ui.selectedTask);

  const handleTaskClick = () => {
    dispatch(selectTask(task));
  };

  return (
    <div
      className={`p-2 text-sm rounded-md hover:bg-muted cursor-pointer ${
        selectedTask?.id === task.id ? 'bg-accent' : ''
      }`}
      onClick={handleTaskClick}
    >
      {task.name}
    </div>
  );
}
