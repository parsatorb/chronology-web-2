import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTRPC } from '@/utils/trpc';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088FE', '#00C49F'];

interface SummaryPageProps {
  metricType: string;
  onAgentClick: (agentName: string) => void;
  range: [Date, Date];
}

const SummaryPage: React.FC<SummaryPageProps> = ({
  metricType,
  range,
}) => {
  const trpc = useTRPC();

  const { data: summary, isLoading: isLoadingSummary } = useQuery(
    trpc.evaluation.getSummaryMetrics.queryOptions({
      metricType,
      dateRange: {
        from: range[0].toISOString(),
        to: range[1].toISOString(),
      },
    }),
  );

  const { data: agents, isLoading: isLoadingAgents } = useQuery(
    trpc.evaluation.getMultiAgentEvaluations.queryOptions({
      metricType,
      dateRange: {
        from: range[0].toISOString(),
        to: range[1].toISOString(),
      },
    }),
  );

  const [visible, setVisible] = useState<Record<string, boolean>>({});

  const chartData = useMemo(() => {
    if (!agents) return [];
    const allTimestamps = [
      ...new Set(agents.flatMap((a) => a.timeSeries.map((d) => d.timestamp))),
    ].sort();

    return allTimestamps.map((timestamp) => {
      const pointData: { timestamp: string; [key: string]: any } = {
        timestamp,
      };
      for (const agent of agents) {
        const agentDataPoint = agent.timeSeries.find(
          (d) => d.timestamp === timestamp,
        );
        if (agentDataPoint) {
          pointData[`${agent.name}_mean`] = agentDataPoint.mean;
          pointData[`${agent.name}_range`] = [
            agentDataPoint.mean - agentDataPoint.sd,
            agentDataPoint.mean + agentDataPoint.sd,
          ];
        }
      }
      return pointData;
    });
  }, [agents]);

  if (isLoadingSummary || isLoadingAgents) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex flex-col h-full bg-background">
      <main className="p-6 flex-1 overflow-auto">
        <h1 className="text-2xl font-bold mb-4">Summary</h1>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Total Agents</CardTitle>
            </CardHeader>
            <CardContent>{agents?.length || 0}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Average {metricType}</CardTitle>
            </CardHeader>
            <CardContent>
              {summary?.averageScore?.toFixed(2) || 'N/A'}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Best Agent</CardTitle>
            </CardHeader>
            <CardContent>{summary?.bestAgent?.name || 'N/A'}</CardContent>
          </Card>
        </div>

        <div className="h-80 mb-8 bg-card p-4 rounded-2xl shadow">
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Legend />

              {agents?.map((agent, index) =>
                visible[agent.name] ?? true ? (
                  <React.Fragment key={agent.name}>
                    <Line
                      type="monotone"
                      dataKey={`${agent.name}_mean`}
                      stroke={COLORS[index % COLORS.length]}
                      name={`${agent.name} Mean`}
                      dot={false}
                    />
                    <Area
                      type="monotone"
                      dataKey={`${agent.name}_range`}
                      fill={COLORS[index % COLORS.length]}
                      strokeWidth={0}
                      fillOpacity={0.2}
                      name={`${agent.name} ±1SD`}
                    />
                  </React.Fragment>
                ) : null,
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Show</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead>{metricType}</TableHead>
              <TableHead>{metricType} Std Dev</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agents?.map((agent) => (
              <TableRow key={agent.agentId}>
                <TableCell>
                  <input
                    type="checkbox"
                    checked={visible[agent.name] ?? true}
                    onChange={() =>
                      setVisible((v) => ({
                        ...v,
                        [agent.name]: !(v[agent.name] ?? true),
                      }))
                    }
                    className="accent-primary"
                  />
                </TableCell>
                <TableCell>{agent.name}</TableCell>
                <TableCell>{agent.averageScore.toFixed(2)}</TableCell>
                <TableCell>{agent.stdDev.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </main>
    </div>
  );
};

export default SummaryPage;
