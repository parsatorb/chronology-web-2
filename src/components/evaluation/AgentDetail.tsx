import React, { useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTRPC } from '@/utils/trpc';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { setSelectedAgentId as setReduxSelectedAgentId } from '@/store/features/admin/adminUiSlice';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface AgentDetailPageProps {
  metricType: string;
  onTaskClick: (taskId: string) => void;
  range: [Date, Date];
}

const AgentDetailPage: React.FC<AgentDetailPageProps> = ({
  metricType,
  onTaskClick,
  range,
}) => {
  const trpc = useTRPC();
  const dispatch = useAppDispatch();
  const { selectedAgentId } = useAppSelector((state) => state.adminUi);

  const { data: allAgents, isLoading: isLoadingAllAgents } = useQuery(
    trpc.agents.getAll.queryOptions(),
  );

  const setSelectedAgentId = (agentId: string) => {
    dispatch(setReduxSelectedAgentId(agentId));
  };

  useEffect(() => {
    if (allAgents && allAgents.length > 0 && !selectedAgentId) {
      setSelectedAgentId(allAgents[0].id);
    }
  }, [allAgents, selectedAgentId]);

  const { data: agent, isLoading: isLoadingAgent } = useQuery({
    ...trpc.agents.getById.queryOptions({ id: selectedAgentId || '' }),
    enabled: !!selectedAgentId,
  });

  const { data: history, isLoading: isLoadingHistory } = useQuery({
    ...trpc.evaluation.getAgentEvaluationHistory.queryOptions({
      agentId: selectedAgentId || '',
      metricType,
      dateRange: {
        from: range[0].toISOString(),
        to: range[1].toISOString(),
      },
    }),
    enabled: !!selectedAgentId,
  });

  const { data: tasks, isLoading: isLoadingTasks } = useQuery({
    ...trpc.evaluation.getAgentEvaluations.queryOptions({
      agentId: selectedAgentId || '',
      dateRange: {
        from: range[0].toISOString(),
        to: range[1].toISOString(),
      },
    }),
    enabled: !!selectedAgentId,
  });

  const chartData = useMemo(() => {
    if (!history) return [];
    return history
      .filter((h) => h && h.score != null)
      .map((h) => ({
        timestamp: h?.endDate ? new Date(h.endDate).toLocaleDateString() : '',
        value: h?.score ?? 0,
      }));
  }, [history]);

  const meanOverall = useMemo(() => {
    if (!history || history.length === 0) return 0;
    const filteredHistory = history.filter((h) => h && h.score != null);
    if (filteredHistory.length === 0) return 0;
    return filteredHistory.reduce((sum, p) => sum + (p?.score ?? 0), 0) / filteredHistory.length;
  }, [history]);

  const sdOverall = useMemo(() => {
    if (!history || history.length < 2) return 0;
    const filteredHistory = history.filter((h) => h && h.score != null);
    if (filteredHistory.length < 2) return 0;
    const mean = meanOverall;
    return Math.sqrt(
      filteredHistory.reduce((sum, p) => sum + Math.pow((p?.score ?? 0) - mean, 2), 0) /
        (filteredHistory.length - 1),
    );
  }, [history, meanOverall]);

  if (isLoadingAllAgents) {
    return <div>Loading agents...</div>;
  }

  if (!allAgents || allAgents.length === 0) {
    return <div className="p-6">No agents found.</div>;
  }

  if (!selectedAgentId || isLoadingAgent || isLoadingHistory || isLoadingTasks) {
    return <div>Loading agent details...</div>;
  }

  return (
    <div className="flex flex-col h-full bg-background">
      <main className="p-6 flex-1 overflow-auto">
        <div className="flex items-center gap-4 mb-6">
          <h1 className="text-2xl font-bold">Agent:</h1>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-[200px] justify-between">
                {agent?.name || 'Select an agent'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[200px]">
              <DropdownMenuRadioGroup
                value={selectedAgentId}
                onValueChange={setSelectedAgentId}
              >
                {allAgents?.map((a) => (
                  <DropdownMenuRadioItem key={a.id} value={a.id}>
                    {a.name}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="text-muted-foreground mb-6">{agent?.description}</p>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Mean {metricType}</CardTitle>
            </CardHeader>
            <CardContent>{meanOverall.toFixed(2)}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{metricType} Std Dev</CardTitle>
            </CardHeader>
            <CardContent>{sdOverall.toFixed(2)}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle># Tasks</CardTitle>
            </CardHeader>
            <CardContent>{tasks?.length || 0}</CardContent>
          </Card>
        </div>

        <div className="h-80 mb-8 bg-card p-4 rounded-2xl shadow">
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip 
                contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--primary))', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-md)' }}
                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
                itemStyle={{ color: 'hsl(var(--foreground))' }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="value"
                name={`${metricType} Mean`}
                // stroke="var(--primary)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Task Name</TableHead>
              <TableHead>{metricType}</TableHead>
              <TableHead>{metricType} Std Dev</TableHead>
              <TableHead># Evals</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks?.map((task) => (
              <TableRow key={task.taskId}>
                <TableCell className="cursor-pointer">
                  <div onClick={() => onTaskClick(task.taskId || '')}>
                    <span className="text-primary hover:underline">{task.taskName}</span>
                  </div>
                </TableCell>
                <TableCell>{task._avg?.score?.toFixed(2) ?? '0.00'}</TableCell>
                <TableCell>{task._stdDev?.score?.toFixed(2) ?? '0.00'}</TableCell>
                <TableCell>{task._count?.id ?? 0}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </main>
    </div>
  );
};

export default AgentDetailPage;
