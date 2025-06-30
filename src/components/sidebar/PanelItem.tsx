import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query'; // Added useQueryClient
import { useTRPC } from '@/utils/trpc';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { RouterOutputs } from '@/shared/types/Router.types';
import { useAppDispatch, useAppSelector } from '@/hooks/redux'; 
import { TaskList } from './TaskItem'; 
import { selectPanel } from '@/store/features/ui/uiSlice';

type PanelType = RouterOutputs['panels']['getAll'][number];

interface PanelItemProps {
  panel: PanelType;
}

export function PanelItem({
  panel,
}: PanelItemProps) {
  const dispatch = useAppDispatch();
  const panelViewMode = useAppSelector((state) => state.ui.panelViewMode);
  const selectedPanelId = useAppSelector((state) => state.ui.selectedPanelId);

  const [isOpen, setIsOpen] = useState(false);

  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const handlePanelClick = () => {
    dispatch(selectPanel({ panelId: panel.id, agentId: panel.defaultAgentId || '' }));
  };

  const { mutate: createTaskMutation, isPending: isCreatingTask } = useMutation(
    trpc.tasks.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.tasks.getAll.queryKey(),
        });
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getAll.queryKey(),
        });
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getById.queryKey({ id: panel.id }),
        });
      },
    })
  );

  const handleAddTask = (panelId: string) => {
    createTaskMutation({
      name: `New Forecasting Task`, // Placeholder name
      question: '',
      panelId: panelId,
    });
  };

  const commonContent = (
    <div className="flex items-center justify-between flex-grow min-w-0">
      <span className="text-sm truncate">{panel.name}</span>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 flex-shrink-0"
        onClick={(e) => {
          e.stopPropagation();
          handleAddTask(panel.id);
        }}
        disabled={isCreatingTask}
      >
        <Plus className="h-3 w-3" />
      </Button>
    </div>
  );

  if (panelViewMode === "list") {
    return (
      <Collapsible
        key={panel.id}
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        <div
          className={`flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-accent cursor-pointer ${
            selectedPanelId === panel.id ? 'bg-accent' : ''
          }`}
          onClick={handlePanelClick}
        >
          <CollapsibleTrigger className="flex items-center w-full gap-2 hover:text-muted-foreground flex-grow">
            {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            {commonContent}
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="mt-2 space-y-1 pl-4">
          <TaskList tasks={panel.tasks} />
        </CollapsibleContent>
      </Collapsible>
    );
  } else {
    return (
      <Button
        variant="ghost"
        className={`flex items-center justify-between w-full rounded-md px-2 py-1.5 ${
          selectedPanelId === panel.id ? 'bg-accent' : ''
        }`}
        onClick={handlePanelClick}
      >
        {commonContent}
      </Button>
    );
  }
}
