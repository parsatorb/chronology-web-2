import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTRPC } from '@/utils/trpc';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface AgentsListPageProps {
  metricType: string;
  onAgentClick: (agentName: string) => void;
  range: [Date, Date];
}

const AgentsListPage: React.FC<AgentsListPageProps> = ({
  metricType,
  onAgentClick,
  range,
}) => {
  const [search, setSearch] = useState<string>('');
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

  const filteredAgents = useMemo(() => {
    if (!agents) return [];
    return agents.filter((a) =>
      a.name.toLowerCase().includes(search.toLowerCase()),
    );
  }, [agents, search]);

  const averageScore = useMemo(() => {
    if (!agents || agents.length === 0) return 0;
    return (
      agents.reduce((sum, a) => sum + a.averageScore, 0) / agents.length
    );
  }, [agents]);

  const averageStdDev = useMemo(() => {
    if (!agents || agents.length === 0) return 0;
    return agents.reduce((sum, a) => sum + a.stdDev, 0) / agents.length;
  }, [agents]);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex flex-col h-full bg-background">
      <main className="p-6 flex-1 overflow-auto">
        <h1 className="text-2xl font-bold mb-4">Agents</h1>

        <div className="mb-4">
          <input
            type="text"
            placeholder="Search agents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-border rounded px-3 py-2 w-full max-w-sm bg-input text-foreground"
          />
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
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
            <CardContent>{averageScore.toFixed(2)}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{metricType} Std Dev</CardTitle>
            </CardHeader>
            <CardContent>{averageStdDev.toFixed(2)}</CardContent>
          </Card>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agent Name</TableHead>
              <TableHead>{metricType}</TableHead>
              <TableHead>{metricType} Std Dev</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAgents.map((agent) => (
              <TableRow key={agent.agentId}>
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

export default AgentsListPage;
