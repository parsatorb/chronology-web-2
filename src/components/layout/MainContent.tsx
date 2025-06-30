import { useAppSelector } from '@/hooks/redux';
import { PanelView } from '../panels/PanelView';
import { TaskEvaluationView } from '../evaluation/TaskEvaluationView';
import { AgentEvaluationView } from '../evaluation/AgentEvaluationView';

export function MainContent() {
  const selectedPanelId = useAppSelector((state) => state.ui.selectedPanelId);
  const activeMainView = useAppSelector((state) => state.ui.activeMainView);

  if (activeMainView === 'taskEvaluation') {
    return (
      <div className="flex-1 overflow-auto">
        <TaskEvaluationView taskId="clx0123456789abcdefg" taskName="Example Task for Evaluation" />
      </div>
    );
  }

  if (activeMainView === 'agentEvaluation') {
    return (
      <div className="flex-1 overflow-auto">
        <AgentEvaluationView agentId="dummy-agent-id" agentName="Example Agent for Evaluation" />
      </div>
    );
  }

  // Default to panels view if activeMainView is 'panels' or undefined/null
  if (!selectedPanelId) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-muted-foreground">
            Select a panel to get started
          </h2>
          <p className="mt-2 text-muted-foreground">
            Create a new panel from the sidebar or select an existing one
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <PanelView panelId={selectedPanelId} /> {/* Render PanelView */}
    </div>
  );
}
