import { useState, useEffect } from 'react';
import { Menu, PanelLeftClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppSelector, useAppDispatch } from '@/hooks/redux';
import { PanelViewMode, setPanelViewMode } from '@/store/features/ui/uiSlice';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTRPC } from '@/utils/trpc';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

interface NavigationBarProps {
  sidebarOpen: boolean;
  onSidebarToggle: () => void;
}

export function NavigationBar({ sidebarOpen, onSidebarToggle }: NavigationBarProps) {
  const dispatch = useAppDispatch();
  const panelViewMode = useAppSelector((state) => state.ui.panelViewMode);
  const selectedPanelId = useAppSelector((state) => state.ui.selectedPanelId);
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const [panelName, setPanelName] = useState('');

  const { data: panel, isLoading: isLoadingPanel, error: panelError } = useQuery(
    trpc.panels.getById.queryOptions({ id: selectedPanelId || '' }, { enabled: !!selectedPanelId })
  );

  const { mutate: updatePanelName } = useMutation(trpc.panels.update.mutationOptions({
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getById.queryKey({ id: selectedPanelId || '' }),
        }),
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getAll.queryKey(),
        }),
      ]);
    },
  }));

  useEffect(() => {
    if (panel) {
      setPanelName(panel.name);
    }
  }, [panel]);

  const handlePanelNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPanelName(e.target.value);
  };

  const handlePanelNameBlur = () => {
    if (panel && panelName.trim() !== panel.name) {
      updatePanelName({ id: panel.id, name: panelName.trim() });
    }
  };

  const handlePanelNameKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur(); // Trigger blur to save changes
    }
  };

  return (
    <div className="h-16 border-b bg-background flex items-center px-4">
      <Button variant="ghost" size="icon" onClick={onSidebarToggle}>
        {sidebarOpen ? <PanelLeftClose className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>
      {selectedPanelId && (
        <div className="flex items-center ml-4 flex-1 max-w-2xl">
          {isLoadingPanel ? (
            <span className="text-lg font-semibold">Loading panel name...</span>
          ) : panelError ? (
            <span className="text-lg font-semibold text-red-500">Error: {panelError.message}</span>
          ) : (
            <Input
              className="text-lg font-semibold h-auto py-1 border-transparent focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-input w-full"
              value={panelName}
              onChange={handlePanelNameChange}
              onBlur={handlePanelNameBlur}
              onKeyUp={handlePanelNameKeyUp}
              placeholder="Panel Name"
            />
          )}
        </div>
      )}
      {/* View Switcher */}
      <Tabs value={panelViewMode} onValueChange={(value: string) => dispatch(setPanelViewMode(value as PanelViewMode))} className="ml-auto">
        <TabsList>
          <TabsTrigger value="list">List View</TabsTrigger>
          <TabsTrigger value="grid">Grid View</TabsTrigger>
          <TabsTrigger value="window">Window View</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}
