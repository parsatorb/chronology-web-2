import { useTRPC } from '@/utils/trpc';
import { RouterOutputs } from '@/shared/types/Router.types';
import { useQuery } from '@tanstack/react-query';
import { TaskItem } from '@/components/sidebar/TaskItem';

type Task = RouterOutputs['tasks']['getAll'][number];

export function TaskList() {
  const trpc = useTRPC();
  const { data: tasks, isLoading: isLoadingTasks } = useQuery(trpc.tasks.getAll.queryOptions());

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between">
        <span className="font-semibold">Forecasts</span>
      </div>
      <div className="mt-2 space-y-1">
        {isLoadingTasks ? (
          <div>Loading tasks...</div>
        ) : (
          tasks?.map((task: Task) => <TaskItem key={task.id} task={task} />)
        )}
      </div>
    </div>
  );
}
