import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, Plus, MoreHorizontal, Trash2, Sun, Moon } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { addTask, deleteTask, selectTask } from '@/store/features/tasks/tasksSlice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { toggleTestMode, toggleTheme } from '@/store/features/app/appSlice'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface SidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function Sidebar({ open }: SidebarProps) {
  const dispatch = useAppDispatch()
  const tasks = useAppSelector((state) => state.tasks.tasks)
  const selectedTaskId = useAppSelector((state) => state.tasks.selectedTaskId)
  const testMode = useAppSelector((state) => state.app.testMode)
  const theme = useAppSelector((state) => state.app.theme)
  const [tasksOpen, setTasksOpen] = useState(true)
  const [telemetryOpen, setTelemetryOpen] = useState(false)
  const [counter, setCounter] = useState(2)
  const [newTaskName, setNewTaskName] = useState('New Task')
  const [isCreatingTask, setIsCreatingTask] = useState(false)

  const handleCreateTask = () => {
    if (newTaskName.trim()) {
      dispatch(addTask({ name: newTaskName.trim() }))
      setCounter(counter + 1) // Update counter based on current tasks
      console.log(counter)
      setNewTaskName('New Task ' + counter)
      setIsCreatingTask(false)
    }
  }

  const handleToggleTestMode = () => {
    dispatch(toggleTestMode())
  }

  const handleDeleteTask = (taskId: string) => {
    dispatch(deleteTask(taskId))
  }

  const handleSelectTask = (taskId: string) => {
    dispatch(selectTask(taskId))
  }

  const handleToggleTheme = () => {
    dispatch(toggleTheme())
  }

  // Assuming for now tasks only change by adding a new task, set active task to latest task
  useEffect(() => {
    if (tasks.length > 0) {
      dispatch(selectTask(tasks[tasks.length - 1].id))
    }
  }, [tasks])

  if (!open) return null

  return (
    <div className="w-64 border-r bg-background-darker p-4 flex flex-col">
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
              onClick={() => {setIsCreatingTask(true);setTasksOpen(true)}}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <CollapsibleContent className="mt-2 space-y-1">
            {isCreatingTask && (
              <div className="flex gap-2">
                <Input
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  onKeyUp={(e) => e.key === 'Enter' && handleCreateTask()}
                  placeholder="Task name"
                  autoFocus
                />
                <Button size="sm" onClick={handleCreateTask}>
                  Add
                </Button>
              </div>
            )}
            {tasks.map((task) => (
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
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>

        {/* Telemetry Section */}
        <Collapsible open={telemetryOpen} onOpenChange={setTelemetryOpen}>
          <CollapsibleTrigger className="flex items-center gap-2 hover:text-muted-foreground">
            {telemetryOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            <span className="font-semibold">Telemetry</span>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2">
            <div className="px-2 py-1.5 text-sm text-muted-foreground">
              Coming soon...
            </div>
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
      {/* Light Mode Toggle */}
      <div className="mt-auto flex items-center justify-between pt-4">
        <span className="font-semibold">Light Mode</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={handleToggleTheme}
        >
          {theme === 'light' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  )
}
