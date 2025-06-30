import { useState } from 'react';
import { useTRPC } from '@/utils/trpc';
import { DatePicker } from '@/components/ui/date-picker';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery } from '@tanstack/react-query';

interface TaskEvaluationViewProps {
  taskId: string;
  taskName: string;
}

export function TaskEvaluationView({ taskId, taskName }: TaskEvaluationViewProps) {
    const trpc = useTRPC();
  const [dateRange, setDateRange] = useState<{
    from?: Date;
    to?: Date;
  }>({});

  const { data: evaluations, isLoading, error } = useQuery(trpc.evaluation.getTaskEvaluations.queryOptions({
    taskId,
    dateRange: dateRange.from || dateRange.to ? {
      from: dateRange.from?.toISOString(),
      to: dateRange.to?.toISOString(),
    } : undefined,
  }));

  const { data: evaluationHistory } = useQuery(trpc.evaluation.getTaskEvaluationHistory.queryOptions({
    taskId,
    dateRange: dateRange.from || dateRange.to ? {
      from: dateRange.from?.toISOString(),
      to: dateRange.to?.toISOString(),
    } : undefined,
  }));

  if (isLoading) {
    return <div className="p-4">Loading evaluations...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-500">Error loading evaluations: {error.message}</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Task Evaluation: {taskName}</h2>
        <div className="flex items-center space-x-4">
          <DatePicker
            date={dateRange.from}
            onDateChange={(date) => setDateRange(prev => ({ ...prev, from: date }))}
          />
          <DatePicker
            date={dateRange.to}
            onDateChange={(date) => setDateRange(prev => ({ ...prev, to: date }))}
          />
          <Button
            variant="outline"
            onClick={() => setDateRange({})}
          >
            Clear Filters
          </Button>
        </div>
      </div>

      <Tabs defaultValue="live" className="w-full">
        <TabsList>
          <TabsTrigger value="live">Live Evaluations</TabsTrigger>
          <TabsTrigger value="history">Past Evaluations</TabsTrigger>
        </TabsList>

        <TabsContent value="live" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {evaluations?.map((evaluation, index) => (
              <div key={index} className="bg-white p-4 rounded-lg shadow">
                <h3 className="text-lg font-semibold capitalize mb-2">{evaluation.metricType}</h3>
                <div className="text-2xl font-bold">{evaluation.score.toFixed(4)}</div>
                <div className="text-sm text-gray-500 mt-2">
                  {evaluation.metricType === 'brier' && 'Lower is better'}
                  {evaluation.metricType === 'ece' && 'Lower is better'}
                  {evaluation.metricType === 'betting' && 'Higher is better'}
                  {evaluation.metricType === 'accuracy' && 'Higher is better'}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <div className="shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Metric</th>
                  <th className="px-4 py-2 text-left">Score</th>
                  <th className="px-4 py-2 text-left">Filters</th>
                </tr>
              </thead>
              <tbody>
                {evaluationHistory?.map((evaluation) => (
                  <tr key={evaluation.id} className="border-t">
                    <td className="px-4 py-2">{evaluation.createdAt.toLocaleDateString()}</td>
                    <td className="px-4 py-2 capitalize">{evaluation.metricType}</td>
                    <td className="px-4 py-2">{evaluation.score.toFixed(4)}</td>
                    <td className="px-4 py-2">
                      {evaluation.filters ? JSON.stringify(evaluation.filters) : 'None'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
