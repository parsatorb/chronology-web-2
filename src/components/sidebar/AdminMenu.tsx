import { Button } from '@/components/ui/button';
import { useAppDispatch } from '@/hooks/redux';
import { deselectTasks, setActiveMainView } from '@/store/features/ui/uiSlice';

export function AdminMenu() {
  const dispatch = useAppDispatch();

  const handleTaskEvaluationsClick = () => {
    // dispatch(deselectTasks());
    dispatch(setActiveMainView('taskEvaluation'));
  };

  const handleAgentEvaluationsClick = () => {
    // dispatch(deselectTasks());
    dispatch(setActiveMainView('agentEvaluation'));
  };

  return (
    <div className="w-full space-y-2">
      <h1 className="text-sm font-semibold">
        Admin
      </h1>
      <div className="space-y-0">
        {/* Admin menu items will go here */}
        <Button variant="ghost" className="w-full justify-start" onClick={handleTaskEvaluationsClick}>
          Task Evaluations
        </Button>
        <Button variant="ghost" className="w-full justify-start" onClick={handleAgentEvaluationsClick}>
          Agent Evaluations
        </Button>
      </div>
    </div>
  );
}
