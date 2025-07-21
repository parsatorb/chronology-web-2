import React, { useState } from "react";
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
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// Fake data for demonstration
interface TimePoint {
  timestamp: string;
  mean: number;
  sd: number;
}
interface AgentSeries {
  name: string;
  color: string;
  data: TimePoint[];
}

interface SummaryPageProps {
  metricType: string;
}

const fakeAgents: AgentSeries[] = [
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
    ],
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
    ],
  },
];

const SummaryPage: React.FC<SummaryPageProps> = ({
  metricType,
}) => {
  // Visibility toggles per agent
  const [visible, setVisible] = useState<Record<string, boolean>>(
    fakeAgents.reduce((acc, a) => ({ ...acc, [a.name]: true }), {})
  );

  // Compute aggregate metrics (using 'mean' & 'sd' here regardless of metricType)
  const totalAgents = fakeAgents.length;
  const latestValues = fakeAgents.map((a) => a.data[a.data.length - 1]);
  const avgMean = (
    latestValues.reduce((sum, t) => sum + t.mean, 0) / totalAgents
  ).toFixed(2);
  const avgSd = (
    latestValues.reduce((sum, t) => sum + t.sd, 0) / totalAgents
  ).toFixed(2);

  // Prepare data for the chart
  const allTimestamps = [
    ...new Set(fakeAgents.flatMap((a) => a.data.map((d) => d.timestamp))),
  ].sort();

  const chartData = allTimestamps.map((timestamp) => {
    const pointData: { timestamp: string; [key: string]: any } = {
      timestamp,
    };
    for (const agent of fakeAgents) {
      const agentDataPoint = agent.data.find(
        (d) => d.timestamp === timestamp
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

  return (
    <div className="flex flex-col h-full bg-background">
      <main className="p-6 flex-1 overflow-auto">
        <h1 className="text-2xl font-bold mb-4">Summary</h1>

        {/* Metrics cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Total Agents</CardTitle>
            </CardHeader>
            <CardContent>{totalAgents}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Average {metricType}</CardTitle>
            </CardHeader>
            <CardContent>{avgMean}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{metricType} Std Dev</CardTitle>
            </CardHeader>
            <CardContent>{avgSd}</CardContent>
          </Card>
        </div>

        {/* Line chart with shaded SD */}
        <div className="h-80 mb-8 bg-card p-4 rounded-2xl shadow">
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Legend />

              {fakeAgents.map((agent) =>
                visible[agent.name] ? (
                  <React.Fragment key={agent.name}>
                    <Line
                      type="monotone"
                      dataKey={`${agent.name}_mean`}
                      stroke={agent.color}
                      name={`${agent.name} Mean`}
                      dot={false}
                    />
                    <Area
                      type="monotone"
                      dataKey={`${agent.name}_range`}
                      fill={agent.color}
                      strokeWidth={0}
                      fillOpacity={0.2}
                      name={`${agent.name} ±1SD`}
                    />
                  </React.Fragment>
                ) : null
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Agent visibility toggles and list */}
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
            {fakeAgents.map((agent) => {
              const latest = agent.data[agent.data.length - 1];
              return (
                <TableRow key={agent.name}>
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={visible[agent.name]}
                      onChange={() =>
                        setVisible((v) => ({
                          ...v,
                          [agent.name]: !v[agent.name],
                        }))
                      }
                      className="accent-primary"
                    />
                  </TableCell>
                  <TableCell>
                    <a
                      href={`/agents/${agent.name}`}
                      className="text-primary hover:underline"
                    >
                      {agent.name}
                    </a>
                  </TableCell>
                  <TableCell>{latest.mean.toFixed(2)}</TableCell>
                  <TableCell>{latest.sd.toFixed(2)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </main>
    </div>
  );
};

export default SummaryPage;
