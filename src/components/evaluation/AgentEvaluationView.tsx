import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTRPC } from '@/utils/trpc';
import { DatePicker } from '@/components/ui/date-picker';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface AgentEvaluationViewProps {
  agentId: string;
  agentName: string;
}

export function AgentEvaluationView({ agentId, agentName }: AgentEvaluationViewProps) {

    const trpc = useTRPC();
  const [dateRange, setDateRange] = useState<{
    from?: Date;
    to?: Date;
  }>({});

  const { data: evaluations, isLoading, error } = useQuery(trpc.evaluation.getAgentEvaluations.queryOptions({
    agentId,
    dateRange: dateRange.from || dateRange.to ? {
      from: dateRange.from?.toISOString(),
      to: dateRange.to?.toISOString(),
    } : undefined,
  }));

  const { data: evaluationHistory } = useQuery(trpc.evaluation.getAgentEvaluationHistory.queryOptions({
    agentId,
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

  // Prepare chart data
  const chartData = evaluations?.map(evaluation => ({
    date: evaluation.date.toLocaleDateString(),
    brier: evaluation.metrics.brier?.score,
    ece: evaluation.metrics.ece?.score,
    betting: evaluation.metrics.betting?.score,
    accuracy: evaluation.metrics.accuracy?.score,
  })) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Agent Evaluation: {agentName}</h2>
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

      <Tabs defaultValue="charts" className="w-full">
        <TabsList>
          <TabsTrigger value="charts">Performance Charts</TabsTrigger>
          <TabsTrigger value="metrics">Current Metrics</TabsTrigger>
          <TabsTrigger value="history">Evaluation History</TabsTrigger>
        </TabsList>

        <TabsContent value="charts" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Brier Score Chart */}
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-lg font-semibold mb-4">Brier Score (Lower is Better)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="brier" stroke="#ef4444" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* ECE Score Chart */}
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-lg font-semibold mb-4">ECE Score (Lower is Better)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="ece" stroke="#f59e0b" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Betting Profit Chart */}
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-lg font-semibold mb-4">Betting Profit (Higher is Better)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="betting" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Accuracy Chart */}
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-lg font-semibold mb-4">Accuracy (Higher is Better)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="accuracy" stroke="#3b82f6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {evaluations?.map((evaluation, index) => (
              <div key={index} className="bg-white p-4 rounded-lg shadow">
                <h4 className="font-semibold text-sm text-gray-600 mb-2">
                  {evaluation.date.toLocaleDateString()}
                </h4>
                <div className="space-y-2">
                  {Object.entries(evaluation.metrics).map(([metricType, metric]) => (
                    <div key={metricType} className="flex justify-between items-center">
                      <span className="text-sm capitalize">{metricType}:</span>
                      <div className="text-right">
                        <div className="font-semibold">{metric.score.toFixed(4)}</div>
                        <div className="text-xs text-gray-500">
                          ±{metric.stdDev.toFixed(4)} ({metric.taskCount} tasks)
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Task</th>
                  <th className="px-4 py-2 text-left">Metric</th>
                  <th className="px-4 py-2 text-left">Score</th>
                </tr>
              </thead>
              <tbody>
                {evaluationHistory?.map((evalHist) => (
                  <tr key={evalHist.id} className="border-t">
                    <td className="px-4 py-2">{evalHist.createdAt.toLocaleDateString()}</td>
                    <td className="px-4 py-2">{evalHist.task?.name || evalHist.task?.id}</td>
                    <td className="px-4 py-2 capitalize">{evalHist.metricType}</td>
                    <td className="px-4 py-2">{evalHist.score.toFixed(4)}</td>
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
