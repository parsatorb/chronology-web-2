import React, { useState } from "react";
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
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// Fake data interfaces
interface TimePoint {
  timestamp: string;
  mean: number;
  sd: number;
}
interface HistoricalPoint {
  timestamp: string;
  price: number;
}

interface MultiAgentComparisonPageProps {
  metricType: string;
}

// Fake agents data
const fakeAgents = [
  {
    name: "Agent A",
    color: "#8884d8",
    data: [
      { timestamp: "2025-07-14", mean: 0.72, sd: 0.04 },
      { timestamp: "2025-07-15", mean: 0.75, sd: 0.05 },
      { timestamp: "2025-07-16", mean: 0.7, sd: 0.06 },
      { timestamp: "2025-07-17", mean: 0.78, sd: 0.05 },
      { timestamp: "2025-07-18", mean: 0.8, sd: 0.04 },
      { timestamp: "2025-07-19", mean: 0.76, sd: 0.05 },
      { timestamp: "2025-07-20", mean: 0.79, sd: 0.04 },
    ] as TimePoint[],
  },
  {
    name: "Agent B",
    color: "#82ca9d",
    data: [
      { timestamp: "2025-07-14", mean: 0.65, sd: 0.03 },
      { timestamp: "2025-07-15", mean: 0.68, sd: 0.04 },
      { timestamp: "2025-07-16", mean: 0.7, sd: 0.05 },
      { timestamp: "2025-07-17", mean: 0.72, sd: 0.04 },
      { timestamp: "2025-07-18", mean: 0.74, sd: 0.03 },
      { timestamp: "2025-07-19", mean: 0.71, sd: 0.04 },
      { timestamp: "2025-07-20", mean: 0.73, sd: 0.03 },
    ] as TimePoint[],
  },
];

// Fake historical market data
const fakeHistorical: HistoricalPoint[] = [
  { timestamp: "2025-07-14", price: 0.7 },
  { timestamp: "2025-07-15", price: 0.74 },
  { timestamp: "2025-07-16", price: 0.72 },
  { timestamp: "2025-07-17", price: 0.77 },
  { timestamp: "2025-07-18", price: 0.79 },
  { timestamp: "2025-07-19", price: 0.75 },
  { timestamp: "2025-07-20", price: 0.78 },
];

const MultiAgentComparisonPage: React.FC<MultiAgentComparisonPageProps> = () => {
  const [selectedAgents, setSelectedAgents] = useState<string[]>(
    fakeAgents.map((a) => a.name)
  );

  const toggleAgent = (name: string) => {
    setSelectedAgents((prev) =>
      prev.includes(name)
        ? prev.filter((n) => n !== name)
        : [...prev, name]
    );
  };

  // Compute metrics for table
  const agentMetrics = fakeAgents
    .filter((a) => selectedAgents.includes(a.name))
    .map((a) => {
      const mean =
        a.data.reduce((sum, p) => sum + p.mean, 0) / a.data.length;
      const sd =
        a.data.reduce((sum, p) => sum + p.sd, 0) / a.data.length;
      return {
        name: a.name,
        mean: +mean.toFixed(2),
        sd: +sd.toFixed(2),
        evals: a.data.length,
      };
    });

  return (
    <div className="flex flex-col h-full bg-background">
      <main className="p-6 flex-1 overflow-auto">
        <h1 className="text-2xl font-bold mb-4">Multi-Agent Comparison</h1>

        {/* Agent multi-select */}
        <div className="mb-6">
          <label className="font-medium mr-2 text-foreground">Agents:</label>
          {fakeAgents.map((agent) => (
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

        {/* Chart */}
        <div className="h-80 mb-8 bg-card p-4 rounded-2xl shadow">
          <ResponsiveContainer>
            <LineChart>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Legend />

              {/* Historical price */}
              <Line
                type="monotone"
                dataKey="price"
                data={fakeHistorical}
                name="Historical Price"
                stroke="var(--foreground)"
                strokeDasharray="3 3"
              />

              {fakeAgents.map((agent) =>
                selectedAgents.includes(agent.name) ? (
                  <React.Fragment key={agent.name}>
                    <Line
                      type="monotone"
                      dataKey="mean"
                      data={agent.data}
                      name={`${agent.name} Mean`}
                      stroke={agent.color}
                      dot={false}
                    />
                    <Area
                      type="monotone"
                      dataKey={(d: TimePoint) => [d.mean - d.sd, d.mean + d.sd]}
                      data={agent.data}
                      name={`${agent.name} ±1SD`}
                      stroke="transparent"
                      fill={agent.color}
                      fillOpacity={0.2}
                    />
                  </React.Fragment>
                ) : null
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Metrics table */}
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
            {agentMetrics.map((m) => (
              <TableRow key={m.name}>
                <TableCell>{m.name}</TableCell>
                <TableCell>{m.mean.toFixed(2)}</TableCell>
                <TableCell>{m.sd.toFixed(2)}</TableCell>
                <TableCell>{m.evals}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </main>
    </div>
  );
};

export default MultiAgentComparisonPage;
