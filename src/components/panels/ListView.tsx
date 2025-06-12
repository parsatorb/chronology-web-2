import { TaskView } from '../tasks/TaskView';
import { useAppSelector } from '@/hooks/redux';
import { useTRPC } from '@/utils/trpc';
import { RouterOutputs } from '@/shared/types/Router.types';
import { useQuery } from '@tanstack/react-query';
import TelemetryView from '../tasks/TelemetryView';
import PolymarketGrid from '../tasks/PolymarketGrid';
import { useState } from 'react';
import { PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types';

type Panel = RouterOutputs['panels']['getAll'][number];

interface ListViewProps {
  panel: Panel; // not used here. For comptatibility.
}

export function ListView({ panel }: ListViewProps) {
  const selectedTaskId = useAppSelector((state) => state.ui.selectedTask);
  const trpc = useTRPC();
  const [selectedMarket, setSelectedMarket] = useState<PolymarketMarket | null>(null);
  
  const {
    data: activeTask,
    isLoading,
    isError,
  } = useQuery(
    trpc.tasks.getById.queryOptions(
    { 
      taskId: selectedTaskId || '' 
    },
    {
      enabled: selectedTaskId !== null
    }
  ));

  if (!selectedTaskId) {
    return (
      <div>
        <p className="text-muted-foreground">Please select a task from the left hand side.</p>
      </div>
    );
  }

  if (isLoading) {
    return <p className="text-muted-foreground">Loading task...</p>;
  }

  if (isError) {
    return <p className="text-destructive">Error loading task.</p>;
  }

  return (
    <div className="flex">
      <div className="w-1/2">
        {activeTask ? (
          <div key={activeTask.id} className="p-4 bg-card">
            <h3 className="text-lg font-semibold mb-2">{activeTask.name}</h3>
            <TaskView task={activeTask} market={selectedMarket} />
          </div>
        ) : (
          <p className="text-muted-foreground">No active task selected in this panel.</p>
        )}
      </div>
      <div className="w-1/2">
        {activeTask && (
          activeTask.hasForecasts ? (
            <TelemetryView />
          ) : (
            <PolymarketGrid onQuerySelect={(market) => setSelectedMarket(market)} />
          )
        )}
      </div>
    </div>
  );
}
