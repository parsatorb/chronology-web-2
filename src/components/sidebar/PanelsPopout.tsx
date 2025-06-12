import { useState } from 'react';
import { PackagePlus } from 'lucide-react';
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
            <div className="flex gap-2">
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                value={selectedAgentId || ''}
                onChange={(e) => {
                  setSelectedAgentId(e.target.value || null); // Ensure null if empty string
                }}
              >
                <option value="">Select Agent</option>
                {agents?.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Button size="sm" onClick={handleCreatePanel} disabled={isCreatingPanel || !selectedAgentId}>
            Add Panel
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
