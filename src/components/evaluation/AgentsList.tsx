import React, { useState } from "react";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

// Fake data for demonstration
interface AgentSummary {
  name: string;
  activeTasks: number;
  mean: number;
  sd: number;
  lastUpdated: string; // ISO date
}

interface AgentsListPageProps {
  metricType: string;
}

const fakeAgentSummaries: AgentSummary[] = [
  { name: "Agent A", activeTasks: 5, mean: 0.78, sd: 0.05, lastUpdated: "2025-07-20" },
  { name: "Agent B", activeTasks: 3, mean: 0.73, sd: 0.04, lastUpdated: "2025-07-20" },
  { name: "Agent C", activeTasks: 4, mean: 0.81, sd: 0.03, lastUpdated: "2025-07-19" },
];

const AgentsListPage: React.FC<AgentsListPageProps> = ({
  metricType,
}) => {
  const [search, setSearch] = useState<string>("");

  const filtered = fakeAgentSummaries.filter((a) =>
    a.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-background">
      <main className="p-6 flex-1 overflow-auto">
        <h1 className="text-2xl font-bold mb-4">Agents</h1>

        {/* Search */}
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search agents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-border rounded px-3 py-2 w-full max-w-sm bg-input text-foreground"
          />
        </div>

        {/* Metrics cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Total Agents</CardTitle>
            </CardHeader>
            <CardContent>{fakeAgentSummaries.length}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Average {metricType}</CardTitle>
            </CardHeader>
            <CardContent>
              {(
                fakeAgentSummaries.reduce((sum, a) => sum + a.mean, 0) /
                fakeAgentSummaries.length
              ).toFixed(2)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{metricType} Std Dev</CardTitle>
            </CardHeader>
            <CardContent>
              {(
                fakeAgentSummaries.reduce((sum, a) => sum + a.sd, 0) /
                fakeAgentSummaries.length
              ).toFixed(2)}
            </CardContent>
          </Card>
        </div>

        {/* Agents table */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agent Name</TableHead>
              <TableHead>Active Tasks</TableHead>
              <TableHead>{metricType}</TableHead>
              <TableHead>{metricType} Std Dev</TableHead>
              <TableHead>Last Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((agent) => (
              <TableRow key={agent.name}>
                <TableCell>
                  <a
                    href={`/agents/${agent.name}`}
                    className="text-primary hover:underline"
                  >
                    {agent.name}
                  </a>
                </TableCell>
                <TableCell>
                  <a
                    href={`/agents/${agent.name}/tasks`}
                    className="text-primary hover:underline"
                  >
                    {agent.activeTasks}
                  </a>
                </TableCell>
                <TableCell>{agent.mean.toFixed(2)}</TableCell>
                <TableCell>{agent.sd.toFixed(2)}</TableCell>
                <TableCell>{agent.lastUpdated}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </main>
    </div>
  );
};

export default AgentsListPage;
