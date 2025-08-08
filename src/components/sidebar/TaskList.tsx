import { useTRPC } from '@/utils/trpc';
import { RouterOutputs } from '@/shared/types/Router.types';
import { useQuery } from '@tanstack/react-query';
import { TaskItem } from '@/components/sidebar/TaskItem';
import { useDispatch } from 'react-redux';
import { deselectTasks } from '@/store/features/ui/uiSlice';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';

type Task = RouterOutputs['tasks']['getAll'][number];

export function TaskList() {
  const trpc = useTRPC();
  const dispatch = useDispatch();
  const { data: tasks, isLoading: isLoadingTasks } = useQuery(trpc.tasks.getAll.queryOptions());

  const handleNewTaskButton = () => {
    dispatch(deselectTasks());
  };

  return (
    <TooltipProvider delayDuration={350}>
      <div className="flex flex-col">
        <div className="flex items-center justify-between">
          <span className="font-semibold">Forecasts</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleNewTaskButton}
              >
                <span className="text-xl">+</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>New Forecast</p>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="mt-2 space-y-1">
          {isLoadingTasks ? (
            <div>Loading tasks...</div>
          ) : (
            tasks?.map((task: Task) => <TaskItem key={task.id} task={task} />)
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
