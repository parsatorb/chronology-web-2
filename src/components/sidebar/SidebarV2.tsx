import { Sun, Moon, Check, Divide } from 'lucide-react'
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
import { setTheme } from '@/store/features/ui/uiSlice'
import { Theme } from '@/themes/types';
import { TaskList } from '@/components/sidebar/TaskList';
import { useUser, UserButton } from '@clerk/clerk-react'
import { dark,  } from '@clerk/themes'



interface SidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SidebarV2({ open }: SidebarProps) {
  const dispatch = useAppDispatch()
  const theme = useAppSelector((state) => state.ui.theme)
  const { user } = useUser()

  const availableThemes: Theme[] = ['black', 'white'];

  const handleSetTheme = (theme: Theme) => {
    dispatch(setTheme(theme))
  }

  const clerkTheme = theme === 'black' ? dark : undefined;


  return (
    <div
      className={`transition-all duration-300 ease-in-out ${
        open ? 'w-64 p-4' : 'w-0 py-4 px-0'
      } border-r bg-background flex flex-col h-full overflow-hidden`}
    >
      {/* Tasks Section - now scrollable */}
      <div className="flex-grow overflow-y-auto space-y-4">
        <TaskList />
      </div>
      {/* Bottom Section Profile and Theme Section */}
      <div className="mt-auto flex items-center justify-between pt-4">
        <div className="flex items-center gap-3">
          <span className="font-semibold">{user?.fullName}</span>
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
