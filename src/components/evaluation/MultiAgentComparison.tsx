import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTRPC } from '@/utils/trpc';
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
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088FE', '#00C49F'];

interface MultiAgentComparisonPageProps {
  metricType: string;
  onAgentClick: (agentName: string) => void;
  range: [Date, Date];
}

const MultiAgentComparisonPage: React.FC<MultiAgentComparisonPageProps> = ({
  metricType,
  onAgentClick,
  range,
}) => {
  const trpc = useTRPC();
  const { data: agents, isLoading } = useQuery(
    trpc.evaluation.getMultiAgentEvaluations.queryOptions({
      metricType,
      dateRange: {
        from: range[0].toISOString(),
        to: range[1].toISOString(),
      },
    }),
  );

  const [selectedAgents, setSelectedAgents] = useState<string[]>([]);

  useMemo(() => {
    if (agents) {
      setSelectedAgents(agents.map((a) => a.name));
    }
  }, [agents]);

  const toggleAgent = (name: string) => {
    setSelectedAgents((prev) =>
      prev.includes(name)
        ? prev.filter((n) => n !== name)
        : [...prev, name],
    );
  };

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

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex flex-col h-full bg-background">
      <main className="p-6 flex-1 overflow-auto">
        <h1 className="text-2xl font-bold mb-4">Multi-Agent Comparison</h1>

        <div className="mb-6">
          <label className="font-medium mr-2 text-foreground">Agents:</label>
          {agents?.map((agent) => (
            <label key={agent.name} className="inline-flex items-center mr-4 text-foreground">
              <input
                type="checkbox"
                className="mr-1"
                checked={selectedAgents.includes(agent.name)}
                onChange={() => toggleAgent(agent.name)}
              />
              {agent.name}
            </label>
          ))}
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
                selectedAgents.includes(agent.name) ? (
                  <React.Fragment key={agent.name}>
                    <Line
                      type="monotone"
                      dataKey={`${agent.name}_mean`}
                      name={`${agent.name} Mean`}
                      stroke={COLORS[index % COLORS.length]}
                      dot={false}
                    />
                    <Area
                      type="monotone"
                      dataKey={`${agent.name}_range`}
                      name={`${agent.name} ±1SD`}
                      stroke="transparent"
                      fill={COLORS[index % COLORS.length]}
                      fillOpacity={0.2}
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
              <TableHead>Agent</TableHead>
              <TableHead>Mean</TableHead>
              <TableHead>Std Dev</TableHead>
              <TableHead># Evals</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agents
              ?.filter((a) => selectedAgents.includes(a.name))
              .map((agent) => (
                <TableRow key={agent.agentId} >
                  <TableCell>{agent.name}</TableCell>
                  <TableCell>{agent.averageScore.toFixed(2)}</TableCell>
                  <TableCell>{agent.stdDev.toFixed(2)}</TableCell>
                  <TableCell>{agent.timeSeries.length}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </main>
    </div>
  );
};

export default MultiAgentComparisonPage;
