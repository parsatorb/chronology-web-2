import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import {
  ResponsiveContainer,
  LineChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Line,
} from "recharts";

// Fake data for demonstration
interface TimePoint {
  timestamp: string;
  value: number;
  sd: number;
}
interface TaskSummary {
  id:string;
  name: string;
  mean: number;
  sd: number;
  active: boolean;
}

interface AgentDetailPageProps {
  metricType: string;
}

const fakeTimeSeries: TimePoint[] = [
  { timestamp: "2025-07-14", value: 0.72, sd: 0.04 },
  { timestamp: "2025-07-15", value: 0.75, sd: 0.05 },
  { timestamp: "2025-07-16", value: 0.7, sd: 0.06 },
  { timestamp: "2025-07-17", value: 0.78, sd: 0.05 },
  { timestamp: "2025-07-18", value: 0.8, sd: 0.04 },
  { timestamp: "2025-07-19", value: 0.76, sd: 0.05 },
  { timestamp: "2025-07-20", value: 0.79, sd: 0.04 },
];

const fakeTasks: TaskSummary[] = [
  { id: "1", name: "Task Alpha", mean: 0.78, sd: 0.05, active: true },
  { id: "2", name: "Task Beta", mean: 0.72, sd: 0.06, active: true },
  { id: "3", name: "Task Gamma", mean: 0.8, sd: 0.04, active: false },
];

const AgentDetailPage: React.FC<AgentDetailPageProps> = ({
  metricType,
}) => {
  // Compute agent-level aggregates
  const meanOverall = (
    fakeTimeSeries.reduce((sum, p) => sum + p.value, 0) /
    fakeTimeSeries.length
  ).toFixed(2);
  const sdOverall = (
    fakeTimeSeries.reduce((sum, p) => sum + p.sd, 0) /
    fakeTimeSeries.length
  ).toFixed(2);

  const taskCount = fakeTasks.length;

  return (
    <div className="flex flex-col h-full bg-background">
      <main className="p-6 flex-1 overflow-auto">
        <h1 className="text-2xl font-bold mb-1">Agent A</h1>
        <p className="text-muted-foreground mb-6">This agent uses a random forest with tuned hyperparameters.</p>

        {/* Metrics cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Mean {metricType}</CardTitle>
            </CardHeader>
            <CardContent>{meanOverall}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{metricType} Std Dev</CardTitle>
            </CardHeader>
            <CardContent>{sdOverall}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle># Tasks</CardTitle>
            </CardHeader>
            <CardContent>{taskCount}</CardContent>
          </Card>
        </div>

        {/* Agent timeline chart */}
        <div className="h-80 mb-8 bg-card p-4 rounded-2xl shadow">
          <ResponsiveContainer>
            <LineChart data={fakeTimeSeries}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="value"
                name={`${metricType} Mean`}
                stroke="var(--primary)"
              />
              <Area
                type="monotone"
                dataKey={(d: TimePoint) => [d.value - d.sd, d.value + d.sd]}
                name="±1SD"
                fill="var(--primary)"
                fillOpacity={0.2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Tasks list */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Task Name</TableHead>
              <TableHead>{metricType}</TableHead>
              <TableHead>{metricType} Std Dev</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fakeTasks.map((task) => (
              <TableRow key={task.id}>
                <TableCell>
                  <a href={`/tasks/${task.id}`} className="text-primary hover:underline">
                    {task.name}
                  </a>
                </TableCell>
                <TableCell>{task.mean.toFixed(2)}</TableCell>
                <TableCell>{task.sd.toFixed(2)}</TableCell>
                <TableCell>{task.active ? "Active" : "Inactive"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </main>
    </div>
  );
};

export default AgentDetailPage;
