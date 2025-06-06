import { useAppSelector } from '@/hooks/redux'
import { TaskContainer } from '../tasks/TaskContainer'
import { useTRPC } from '@/utils/trpc';
import { useQuery } from '@tanstack/react-query';

export function MainContent() {
  const selectedTaskId = useAppSelector((state) => state.tasks.selectedTaskId)

  const trpc = useTRPC()
  const { data: tasks } = useQuery(trpc.tasks.getAll.queryOptions());
  const selectedTask = tasks?.find(task => task.id === selectedTaskId)

  if (!selectedTask) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-muted-foreground">
            Select a task to get started
          </h2>
          <p className="mt-2 text-muted-foreground">
            Create a new task from the sidebar or select an existing one
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto">
      <TaskContainer task={selectedTask} />
    </div>
  )
}
