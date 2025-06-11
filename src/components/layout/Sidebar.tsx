import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, Plus, MoreHorizontal, Trash2, Sun, Moon, Check } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/hooks/redux' // Keep for appSlice
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { toggleTestMode, setTheme } from '@/store/features/app/appSlice'
import { selectTask } from '@/store/features/tasks/tasksSlice'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useTRPC } from '@/utils/trpc';
import { RouterOutputs } from '@/shared/types/Router.types';
import { useMutation, useQuery } from '@tanstack/react-query'
import { Theme } from '@/themes/types';

interface SidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Define Task type from RouterOutputs
type TaskType = RouterOutputs['tasks']['getAll'][number];

export function Sidebar({ open }: SidebarProps) {
  const dispatch = useAppDispatch() // Keep for appSlice
  const testMode = useAppSelector((state) => state.app.testMode)
  const theme = useAppSelector((state) => state.app.theme)

  const [tasksOpen, setTasksOpen] = useState(true)
  const [newTaskName, setNewTaskName] = useState('New Task')
  const [isAddingTaskInputVisible, setIsAddingTaskInputVisible] = useState(false)

  const selectedTaskId = useAppSelector((state) => state.tasks.selectedTaskId)
  
  const trpc = useTRPC();
  
  const { data: tasks, isLoading: isLoadingTasks, refetch: refetchTasks } = useQuery(trpc.tasks.getAll.queryOptions());
  const { mutate: createTask, isPending: isCreatingTask } = useMutation(trpc.tasks.create.mutationOptions({
    onSuccess: (newTask) => {
      refetchTasks();
      setNewTaskName('New Task ' + (tasks && tasks.length !== 0 ? tasks!.length + 1: ""));
      setIsAddingTaskInputVisible(false);
      handleSelectTask(newTask.id)
    },
  }));
  const { mutate: deleteTask, isPending: isDeletingTask } = useMutation(trpc.tasks.delete.mutationOptions({
    onSuccess: () => {
      refetchTasks();
    },
  }));

  const handleCreateTask = () => {
    if (newTaskName.trim()) {
      createTask({ name: newTaskName.trim() });
    }
  }

  const handleToggleTestMode = () => {
    dispatch(toggleTestMode())
  }

  const handleDeleteTask = (taskId: string) => {
    deleteTask({ taskId });
  }

  const handleSelectTask = (taskId: string) => {
    dispatch(selectTask(taskId))
  }

  const availableThemes: Theme[] = ['light', 'dark', 'black', 'white'];

  const handleSetTheme = (theme: Theme) => {
    dispatch(setTheme(theme))
  }

  // Automatically select the first task if none is selected and tasks are loaded
  useEffect(() => {
    if (!selectedTaskId && tasks && tasks.length > 0) {
    }
  }, [tasks, selectedTaskId]);

  if (!open) return null

  return (
    <div className="w-64 border-r bg-background p-4 flex flex-col">
      <div className="flex-grow space-y-4">
        {/* Tasks Section */}
        <Collapsible open={tasksOpen} onOpenChange={setTasksOpen}>
          <div className="flex items-center justify-between">
            <CollapsibleTrigger className="flex items-center gap-2 hover:text-muted-foreground">
              {tasksOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              <span className="font-semibold">Tasks</span>
            </CollapsibleTrigger>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => {setIsAddingTaskInputVisible(true);setTasksOpen(true)}}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <CollapsibleContent className="mt-2 space-y-1">
            {isAddingTaskInputVisible && (
              <div className="flex gap-2">
                <Input
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  onKeyUp={(e) => e.key === 'Enter' && handleCreateTask()}
                  placeholder="Task name"
                  autoFocus
                />
                <Button size="sm" onClick={handleCreateTask} disabled={isCreatingTask}>
                  Add
                </Button>
              </div>
            )}
            {isLoadingTasks ? (
              <div>Loading tasks...</div>
            ) : (
              tasks?.map((task: TaskType) => (
                <div
                  key={task.id}
                  className={`flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-accent cursor-pointer ${
                    selectedTaskId === task.id ? 'bg-accent' : ''
                  }`}
                  onClick={() => handleSelectTask(task.id)}
                >
                  <span className="text-sm">{task.name}</span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteTask(task.id)
                        }}
                        disabled={isDeletingTask}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Test Mode Toggle */}
        <div className="flex items-center justify-between">
          <span className="font-semibold">Test Mode</span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              value=""
              className="sr-only peer"
              checked={testMode}
              onChange={handleToggleTestMode}
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
          </label>
        </div>
      </div>
      {/* Theme Selector */}
      <div className="mt-auto flex items-center justify-between pt-4">
        <span className="font-semibold">Theme</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-6 w-6">
              {theme === 'light' || theme === 'white' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Select Theme</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {availableThemes.map((availableTheme) => (
              <DropdownMenuItem
                key={availableTheme}
                onClick={() => handleSetTheme(availableTheme)}
              >
                <div className="flex items-center">
                  {theme === availableTheme && <Check className="mr-2 h-4 w-4" />}
                  <span>{availableTheme.charAt(0).toUpperCase() + availableTheme.slice(1)}</span>
                </div>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
