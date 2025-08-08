import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTRPC } from '@/utils/trpc';
import AdminPageHeader from '../admin/AdminPageHeader';
import { useQuery } from '@tanstack/react-query';
import { EvaluationChart } from '../charts/EvaluationChart';
import { RouterOutputs } from '@/shared/types/Router.types';

type Evaluation = RouterOutputs['evaluation']['getTaskEvaluationsByMetric'][number];

const TaskPage: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const trpc = useTRPC();

  const { data: tasks } = useQuery(trpc.tasks.getAll.queryOptions());
  const { data: task } = useQuery(trpc.tasks.getById.queryOptions({
    taskId: taskId || '',
  }));

  const { data: evaluations, isLoading: isLoadingEvaluations, error: errorEvaluations } = useQuery(trpc.evaluation.getTaskEvaluationsByMetric.queryOptions({
    taskId: taskId || '',
  }));

  const handleTaskSelect = (selectedTaskId: string) => {
    navigate(`/admin/task/${selectedTaskId}`);
  };

  const evaluationsByMetric = React.useMemo(() => {
    if (!evaluations) return {};
    return evaluations.reduce((acc, evaluation) => {
      const { metricType } = evaluation;
      if (!acc[metricType]) {
        acc[metricType] = [];
      }
      acc[metricType].push(evaluation);
      return acc;
    }, {} as Record<string, Evaluation[]>);
  }, [evaluations]);

  if (!task || !tasks) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <AdminPageHeader
        title="Task"
        currentItemName={task.name}
        items={tasks.map((t) => ({ id: t.id, name: t.name }))}
        onItemSelect={handleTaskSelect}
      />
      <div className="p-4">
        <h2 className="text-2xl font-bold mb-4">Evaluation Metrics</h2>
        {isLoadingEvaluations && <p>Loading evaluations...</p>}
        {errorEvaluations && <p>Error loading evaluations: {errorEvaluations.message}</p>}
        {Object.entries(evaluationsByMetric).map(([metricType, data]) => (
          <EvaluationChart
            key={metricType}
            metricType={metricType}
            data={data}
            isLoading={isLoadingEvaluations}
          />
        ))}
        {evaluations && Object.keys(evaluationsByMetric).length === 0 && !isLoadingEvaluations && (
          <p>No evaluation metrics found for this task.</p>
        )}
      </div>
    </div>
  );
};

export default TaskPage;
