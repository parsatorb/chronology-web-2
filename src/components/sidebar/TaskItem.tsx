import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { selectTask } from '@/store/features/ui/uiSlice';
import { RouterOutputs } from '@/shared/types/Router.types';
import { DeleteTaskButton } from '@/components/ui/DeleteTaskButton';
import { Button } from '@/components/ui/button';


type PanelTask = RouterOutputs['panels']['getAll'][number]['tasks'][number];

interface TaskItemProps {
  panelTask: PanelTask;
}

export function TaskItem({ panelTask }: TaskItemProps) {
  const selectedTask = useAppSelector((state) => state.ui.selectedTask);
  const dispatch = useAppDispatch();

  return (
    <div
      key={panelTask.task.id}
      className={`flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-accent cursor-pointer ${
        selectedTask === panelTask.task.id ? 'bg-accent' : ''
      }`}
      onClick={() => {
        dispatch(selectTask(panelTask));
      }}
    >
      <span className="text-sm">{panelTask.task.name}</span>
      <DeleteTaskButton taskId={panelTask.task.id} panelId={panelTask.panelId} />
    </div>
  );
}

interface TaskListProps {
  tasks: PanelTask[];
}

export function TaskList({ tasks }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="flex justify-center">
        <Button
          variant="ghost"
          className='border'
          size="sm"
          onClick={() => console.log('Add Task button clicked')}
        >
          Add Task
        </Button>
      </div>
    );
  }

  return (
    <>
      {tasks.map((panelTask) => (
        <TaskItem key={panelTask.task.id} panelTask={panelTask} />
      ))}
    </>
  );
}
