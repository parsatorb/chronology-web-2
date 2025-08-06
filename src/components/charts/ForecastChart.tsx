import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
} from 'recharts'
import { RouterOutputs } from '@/shared/types/Router.types';
import { format } from 'date-fns'
import { useAppDispatch } from '@/hooks/redux';
import { setHoveredData } from '@/store/features/ui/uiSlice';
import { useEffect } from 'react';

type ForecastResponse = RouterOutputs["forecast"]["getByTaskId"]
export type Articles = ForecastResponse[number]["usedData"][number]

export interface ChartDataPoint {
  date: string
  forecastValue?: number 
  historicalPrice?: number
  articles?: Articles[];
}

interface ForecastChartProps {
  data: ForecastResponse | null | undefined;
  isLoading?: boolean;
  error?: any;
}

export function ForecastChart({ data: forecastData, isLoading, error }: ForecastChartProps) {
  const dispatch = useAppDispatch();

  const handleChartMouseMove = (nextState: any) => {
    if (nextState && nextState.activePayload && nextState.activePayload.length > 0) {
      const pointData = nextState.activePayload[0].payload as ChartDataPoint;

      const articles = pointData.articles 
        ? [...pointData.articles]
            .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))
            .slice(0, 5)
        : [];

      const values = {
        date: pointData.date,
        forecastValue: pointData.forecastValue,
        historicalPrice: pointData.historicalPrice,
      };
      
      dispatch(setHoveredData({ articles, values }));

    } 
  };

  useEffect(() => {
    // Clear hovered data when forecast data changes
    dispatch(setHoveredData({ articles: [], values: null }));
  }, [forecastData, dispatch]);

  const parseForecastResponseToChartData = (response: ForecastResponse | null | undefined): ChartDataPoint[] => {
    if (!response || response.length === 0) {
      return []
    }

    const chartPointsMap = new Map<string, ChartDataPoint>();

    response.forEach((point) => {
      // Process forecast data
      const forecastDate = format(new Date(point.timestamp ?? 0), 'MMM dd, yyyy ha');
      let forecastChartPoint = chartPointsMap.get(forecastDate);
      if (!forecastChartPoint) {
        forecastChartPoint = { date: forecastDate };
        chartPointsMap.set(forecastDate, forecastChartPoint);
      }
      forecastChartPoint.forecastValue = point.prediction ?? undefined;
      forecastChartPoint.articles = point.usedData ?? undefined;

      // Process historical price data if available
      if (point.HistoricalPrice) {
        forecastChartPoint.historicalPrice = point.HistoricalPrice.price;
      }
    });

    return Array.from(chartPointsMap.values()).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  const chartData = parseForecastResponseToChartData(forecastData)

  return (
    <div className="w-full">
      {/* Removed the input form section (question, tokenId, limit, submit button) */}

      {isLoading && <p className="text-muted-foreground text-center py-8">Loading forecast data...</p>}
      
      {error && (
        <div className="mb-6 p-3 bg-destructive/10 text-destructive rounded-md text-sm">
          Error: {(error as any).data?.error || (error as any).status || 'Failed to fetch forecast'}
          {(error as any).data?.details && <p className="text-xs mt-1">{(error as any).data.details}</p>}
        </div>
      )}
      
      {error && !chartData.length && !isLoading && (
         <div className="mb-6 p-3 bg-muted text-muted-foreground rounded-md text-sm">
            {error.message || error}
            {console.log(error)}
         </div>
      )}

      {chartData.length > 0 && !isLoading ? (
        <div className="h-96 mb-6">
          {/* <h3 className="font-semibold mb-4 text-lg">Market Forecast Comparison</h3> */}
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart 
              data={chartData}
              onMouseMove={handleChartMouseMove}
              // onMouseLeave={handleChartMouseLeave}
            >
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
                domain={[0, 1]}
                label={{ value: 'Probability / Price', angle: -90, dy:60,  position: 'insideLeft', fill: 'currentColor', fontSize: 12 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--primary))',
                  borderRadius: 'var(--radius)',
                  boxShadow: 'var(--shadow-md)',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
                itemStyle={{ color: 'hsl(var(--foreground))' }}
              />
              <Legend wrapperStyle={{ paddingTop: '50px' }} />
              {forecastData && forecastData[0]?.HistoricalPrice && (
                <Line
                  type="monotone"
                  dataKey="historicalPrice"
                  name="Historical Price"
                  stroke="darkOrange"
                  strokeWidth={2}
                  isAnimationActive={false}
                  dot={{ r: 3, fill: 'darkOrange' }}
                  activeDot={{ r: 6 }}
                />
              )}
              <Line
                type="monotone"
                dataKey="forecastValue"
                name="Agent Forecast"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                isAnimationActive={false}
                dot={{ r: 3, fill: 'hsl(var(--primary))' }}
                activeDot={{ r: 6 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        !isLoading && !error && <p className="text-muted-foreground text-center py-8">No data to display. Use controls above to generate a forecast.</p>
      )}
    </div>
  )
}
