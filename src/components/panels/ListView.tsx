import { TaskView } from '../tasks/TaskView';
import { useAppSelector } from '@/hooks/redux';
import { useTRPC } from '@/utils/trpc';
import { RouterOutputs } from '@/shared/types/Router.types';
import { useQuery } from '@tanstack/react-query';
import { ReasoningView } from '../tasks/ReasoningView';
import PolymarketGrid from '../tasks/PolymarketGrid';
import { useState } from 'react';
import { PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types';

type Panel = RouterOutputs['panels']['getAll'][number];

interface ListViewProps {
  panel?: Panel; 
}

export function ListView({  }: ListViewProps) {
  const selectedTaskId = useAppSelector((state) => state.ui.selectedTask?.id);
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

  if (selectedTaskId == null || selectedTaskId === '') {
    return (
      <div>
        <p className="text-muted-foreground m-20">Please select a task from the left hand side.</p>
      </div>
    );
  }

  if (isLoading) {
    return <p className="text-muted-foreground">Loading task...</p>;
  }

  if (isError) {
    console.log("Error loading task:", selectedTaskId);
    return <p className="text-destructive">Error loading task.</p>;
  }

  return (
    <div className="flex flex-col md:flex-row">
      <div className="w-full md:w-1/2">
        {activeTask ? (
          <div key={activeTask.id} className="p-4 bg-card">
            <TaskView task={activeTask} market={selectedMarket} />
          </div>
        ) : (
          <p className="text-muted-foreground">No active task selected in this panel.</p>
        )}
      </div>
      <div className="w-full md:w-1/2 p-4">
        {activeTask && (
          activeTask.hasForecasts ? (
            <ReasoningView />
          ) : (
            <PolymarketGrid onQuerySelect={(market) => setSelectedMarket(market)} />
          )
        )}
      </div>
    </div>
  );
}
