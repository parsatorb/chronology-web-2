import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
} from 'recharts';
import { useMemo } from 'react';
import { RouterOutputs } from '@/shared/types/Router.types';
import { format } from 'date-fns';

type EvaluationData = RouterOutputs['evaluation']['getTaskEvaluationsByMetric'];

interface ChartDataPoint {
  date: string;
  score: number;
}

interface EvaluationChartProps {
  data: EvaluationData;
  metricType: string;
  isLoading?: boolean;
  error?: any;
}

export function EvaluationChart({ data, metricType, isLoading, error }: EvaluationChartProps) {
  const chartData = useMemo(() => {
    if (!data) return [];
    return data
      .map((item) => ({
        date: format(new Date(item.endDate), 'MMM dd, yyyy HH:mm'),
        score: item.score,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [data]);

  if (isLoading) {
    return <p className="text-muted-foreground text-center py-8">Loading {metricType} data...</p>;
  }

  if (error) {
    return (
      <div className="mb-6 p-3 bg-destructive/10 text-destructive rounded-md text-sm">
        Error loading {metricType}: {error.message || 'Failed to fetch data'}
      </div>
    );
  }

  if (chartData.length === 0) {
    return <p className="text-muted-foreground text-center py-8">No data available for {metricType}.</p>;
  }

  return (
    <div className="h-96 mb-6">
      <h3 className="font-semibold mb-4 text-lg">{metricType}</h3>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="date"
            className="text-xs"
            tick={{ fill: 'currentColor' }}
            angle={-30}
            textAnchor="end"
            height={50}
          />
          <YAxis
            className="text-xs"
            tick={{ fill: 'currentColor' }}
            label={{ value: 'Score', angle: -90, position: 'insideLeft', fill: 'currentColor', fontSize: 12 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--background))',
              border: '1px solid hsl(var(--primary))',
              borderRadius: 'var(--radius)',
            }}
            labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
          />
          <Legend wrapperStyle={{ paddingTop: '50px' }} />
          <Line
            type="monotone"
            dataKey="score"
            name={metricType}
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 6 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
