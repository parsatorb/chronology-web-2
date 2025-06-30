import { useState } from 'react';
import { PackagePlus, ChevronDown } from 'lucide-react';
import { useAppDispatch } from '@/hooks/redux';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTRPC } from '@/utils/trpc';
import { useMutation, useQuery } from '@tanstack/react-query';
import { selectPanel } from '@/store/features/ui/uiSlice'; // Only selectPanel is needed for new panel creation success
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function NewPanelsPopout() {
  const dispatch = useAppDispatch();

  const [newPanelName, setNewPanelName] = useState('New Panel');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const trpc = useTRPC();

  const { data: panels, refetch: refetchPanels } = useQuery(trpc.panels.getAll.queryOptions()); // Keep panels and refetch for naming and refetching after creation
  const { data: agents, isLoading: isLoadingAgents } = useQuery(trpc.agents.getAll.queryOptions());

  const { mutate: createTask } = useMutation(trpc.tasks.create.mutationOptions({
    onSuccess: (_newTask) => {
      refetchPanels();
    }
  }));

  const { mutate: createPanel, isPending: isCreatingPanel } = useMutation(trpc.panels.create.mutationOptions({
    onSuccess: (newPanel) => {
      setNewPanelName('New Panel ' + (panels && panels.length !== 0 ? panels!.length + 1 : ""));
      if (selectedAgentId) {
        const selectedAgent = agents?.find(agent => agent.id === selectedAgentId);
        dispatch(
          selectPanel({
            panelId: newPanel.id,
            agentId: selectedAgentId,
          }),
        );
      }
      createTask({
        name: "New Forecasting Task",
        panelId: newPanel.id,
      });
      setIsPopoverOpen(false); // Close popover after creating a panel
    },
  }));

  const handleCreatePanel = () => {
    if (newPanelName.trim() && selectedAgentId) { // Ensure an agent is selected
      createPanel({ name: newPanelName.trim(), defaultAgentId: selectedAgentId });
    } else if (!selectedAgentId) {
      // Optionally, provide feedback to the user that an agent must be selected
      console.warn("Please select an agent before creating a panel.");
      // Or display an alert/toast message
    }
  };

  return (
    <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
        >
          <PackagePlus className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-4">
        <div className="flex flex-col gap-2">
          <span className="font-semibold">Add New Panel</span>
          <Input
            value={newPanelName}
            onChange={(e) => setNewPanelName(e.target.value)}
            onKeyUp={(e) => e.key === 'Enter' && handleCreatePanel()}
            placeholder="Panel name"
            autoFocus
          />
          {isLoadingAgents ? (
            <div>Loading agents...</div>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full justify-between">
                  {selectedAgentId ? agents?.find(agent => agent.id === selectedAgentId)?.name : 'Select Agent'}
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => setSelectedAgentId(null)}>
                  Select Agent
                </DropdownMenuItem>
                {agents?.map((agent) => (
                  <DropdownMenuItem
                    key={agent.id}
                    onSelect={() => setSelectedAgentId(agent.id)}
                  >
                    {agent.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button size="sm" onClick={handleCreatePanel} disabled={isCreatingPanel || !selectedAgentId}>
            Add Panel
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
