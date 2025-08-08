import { Sun, Moon, Check } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { deselectTasks, setTheme, selectTask } from '@/store/features/ui/uiSlice'
import { Theme } from '@/themes/types';
import { TaskList } from '@/components/sidebar/TaskList';
import { UserButton } from '@clerk/clerk-react'
import { useUser } from '@/hooks/useUser'
import { dark,  } from '@clerk/themes'
import { Link } from 'react-router-dom'
import { useEffect, useCallback } from 'react';
import { useTRPC } from '@/utils/trpc';
import { useQuery } from '@tanstack/react-query';

interface SidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SidebarV2({ open }: SidebarProps) {
  const dispatch = useAppDispatch()
  const theme = useAppSelector((state) => state.ui.theme)
  const selectedTask = useAppSelector((state) => state.ui.selectedTask);
  const { user } = useUser()
  console.log('SidebarV2 user:', user);
  const trpc = useTRPC();
  const { data: tasks } = useQuery(trpc.tasks.getAll.queryOptions());

  const availableThemes: Theme[] = ['black', 'white'];

  const handleSetTheme = (theme: Theme) => {
    dispatch(setTheme(theme))
  }

  const handleHomeClick = () => {
    dispatch(deselectTasks());
  }

  const clerkTheme = theme === 'black' ? dark : undefined;

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!tasks || tasks.length === 0) return;

    const sortedTasks = [...tasks].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const currentIndex = selectedTask ? sortedTasks.findIndex(task => task.id === selectedTask.id) : -1;

    let newIndex = currentIndex;

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      newIndex = (currentIndex + 1) % sortedTasks.length;
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      newIndex = (currentIndex - 1 + sortedTasks.length) % sortedTasks.length;
    }

    if (newIndex !== currentIndex) {
      dispatch(selectTask(sortedTasks[newIndex]));
    }
  }, [tasks, selectedTask]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  return (
    <div
      className={`transition-all duration-300 ease-in-out ${
        open ? 'w-64 p-4' : 'w-0 py-4 px-0'
      } border-r bg-background flex flex-col h-full overflow-hidden`}
    >
      {/* Top Section: Logo and Company Name */}
      <div className="flex items-center justify-center mb-4">
        {/* Placeholder for Logo */}
        {/* <div className="w-8 h-8 bg-gray-300 rounded-full mr-2 flex items-center justify-center text-xs">
          Logo
        </div> */}
        {/* Note: Adamina font needs to be imported, e.g., from Google Fonts, for this to render correctly. */}
        <Link onClick={handleHomeClick} to="/" className="no-underline">
          <h1 className="text-[#a12c40] text-xl" style={{ fontFamily: 'Adamina' }}>
            Chronology
          </h1>
        </Link>
      </div>
      {/* Tasks Section - now scrollable */}
      <div className="flex-grow overflow-y-auto space-y-4">
        <TaskList />
      </div>
      {/* Bottom Section Profile and Theme Section */}
      <div className="mt-auto flex items-center justify-between pt-4">
        <div className="flex items-center gap-3">
          <span className="font-semibold">{user?.name}</span>
          <UserButton appearance={{theme: clerkTheme}} userProfileProps={{appearance: {theme: clerkTheme}}} />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-6 w-6">
              {theme === 'light' || theme === 'white' ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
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
