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
import { setTheme } from '@/store/features/ui/uiSlice'
import { Theme } from '@/themes/types';
import { PanelList } from '@/components/sidebar/PanelList'; // Import the new PanelList component
import { AdminMenu } from '@/components/sidebar/AdminMenu';

interface SidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function Sidebar({ open }: SidebarProps) {
  const dispatch = useAppDispatch()
  const theme = useAppSelector((state) => state.ui.theme)

  const availableThemes: Theme[] = ['light', 'dark', 'black', 'white'];

  const handleSetTheme = (theme: Theme) => {
    dispatch(setTheme(theme))
  }

  return (
    <div
      className={`transition-all duration-300 ease-in-out ${
        open ? 'w-64 p-4' : 'w-0 py-4 px-0'
      } border-r bg-background flex flex-col h-full overflow-hidden`}
    >
      {/* Panels Section - now scrollable */}
      <div className="flex-grow overflow-y-auto space-y-4">
        <PanelList />
      </div>
      {/* Admin Section - fixed at bottom */}
      <div className="flex-shrink-0 mt-4">
        <AdminMenu />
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
