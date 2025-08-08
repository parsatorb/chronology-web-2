import { useEffect } from 'react'; // Removed useState
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { useTRPC } from '@/utils/trpc';
import { RouterOutputs } from '@/shared/types/Router.types';
import { useQuery } from '@tanstack/react-query'; // Removed useMutation
import { selectPanel } from '@/store/features/ui/uiSlice';
import { NewPanelsPopout } from '@/components/sidebar/PanelsPopout';
import { PanelItem } from '@/components/sidebar/PanelItem';

type Panel = RouterOutputs['panels']['getAll'][number];

export function PanelList() {
  const dispatch = useAppDispatch();
  const selectedPanelId = useAppSelector((state) => state.ui.selectedPanelId);

  // Removed openPanelCollapsibles state

  const trpc = useTRPC();
  const { data: panels, isLoading: isLoadingPanels } = useQuery(trpc.panels.getAll.queryOptions()); // Removed refetchPanels as it's not directly used here for delete anymore
  const { data: agents } = useQuery(trpc.agents.getAll.queryOptions());

  // Removed deletePanel mutation and handleDeletePanel function

  const handleSelectPanel = (panelId: string) => {
    if (!panelId) {
      return;
    }
    const panel = panels?.find((p) => p.id === panelId);
    let determinedAgentId: string | null = null;
    let determinedHyperparameters: any | null = null;

    if (panel && panel.tasks.length > 0 && panel.tasks[0].task.agentId) {
      const agent = agents?.find((a) => a.id === panel.tasks[0].task.agentId);
      if (agent) {
        determinedAgentId = agent.id;
        determinedHyperparameters = agent.hyperparameters;
      }
    }

    // Fallback if no agent is associated with the panel's tasks or panel has no tasks
    if (!determinedAgentId && agents && agents.length > 0) {
      determinedAgentId = agents[0].id; // Default to the first agent
      determinedHyperparameters = agents[0].hyperparameters;
      console.warn(`Panel ${panelId} has no associated agent via tasks. Defaulting to agent ${determinedAgentId}.`);
    }

    if (determinedAgentId) {
      dispatch(
        selectPanel({
          panelId,
          agentId: determinedAgentId,
        }),
      );
    } else {
      // This case should ideally not be reached if there's at least one agent in the system.
      // If it is, it means there are no agents to default to, which is a problem for the selectPanel signature.
      console.error("Cannot select panel: No agent ID could be determined (no task agent and no default agents available).");
    }
  };

  useEffect(() => {
    // Ensure initial panel selection also adheres to the new logic
    if (!selectedPanelId && panels && panels.length > 0 && agents) { // ensure agents is also loaded
      handleSelectPanel(panels[0].id);
    }
  }, [panels, selectedPanelId, agents]); 

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between">
        <span className="font-semibold">Panels</span>
        <NewPanelsPopout />
      </div>
      <div className="mt-2 space-y-1">
        {isLoadingPanels ? (
          <div>Loading panels...</div>
        ) : (
          panels?.map((panel: Panel) => (
            <PanelItem
              key={panel.id}
              panel={panel}
            />
          ))
        )}
      </div>
    </div>
  );
}
