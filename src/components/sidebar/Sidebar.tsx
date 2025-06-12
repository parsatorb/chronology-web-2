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
import { toggleTestMode, setTheme } from '@/store/features/ui/uiSlice'
import { Theme } from '@/themes/types';
import { PanelList } from '@/components/sidebar/PanelList'; // Import the new PanelList component

interface SidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function Sidebar({ open }: SidebarProps) {
  const dispatch = useAppDispatch()
  const testMode = useAppSelector((state) => state.ui.testMode)
  const theme = useAppSelector((state) => state.ui.theme)

  const handleToggleTestMode = () => {
    dispatch(toggleTestMode())
  }

  const availableThemes: Theme[] = ['light', 'dark', 'black', 'white'];

  const handleSetTheme = (theme: Theme) => {
    dispatch(setTheme(theme))
  }

  return (
    <div
      className={`transition-all duration-300 ease-in-out ${
        open ? 'w-64 p-4' : 'w-0 py-4 px-0'
      } border-r bg-background flex flex-col overflow-hidden`}
    >
      <div className="flex-grow space-y-4">
        {/* Panels Section */}
        <PanelList />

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
