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
import { useState } from 'react'; // Added useState
import {
  ForecastArticle,
} from '../../store/features/forecast/forecastSlice' // Corrected import path
import { RouterOutputs } from '@/shared/types/Router.types';
import { format } from 'date-fns'

interface ChartDataPoint {
  date: string
  forecastValue?: number 
  historicalPrice?: number
  articles?: ForecastArticle[]; // Added articles field
}

type ForecastResponse = RouterOutputs["forecast"]["compare"]

interface ForecastChartProps {
  data: ForecastResponse | null | undefined;
  isLoading?: boolean; // Optional: to show a loading state if TaskView wants to pass it
  error?: any; // Optional: to show an error state if TaskView wants to pass it
}

// Helper to parse "Yes: XX%, No: YY%" string to a number (assuming Yes percentage)
const parseForecastString = (forecastStr: string): number | undefined => {
  if (!forecastStr || typeof forecastStr !== 'string') return undefined;
  const match = forecastStr.match(/Yes: (\d+(\.\d+)?)%/);
  if (match && match[1]) {
    return parseFloat(match[1]) / 100;
  }
  const directMatch = forecastStr.match(/(\d+(\.\d+)?)/);
  if (directMatch && directMatch[1]) {
    // Check if it's already a decimal (0-1) or a percentage (1-100)
    const val = parseFloat(directMatch[1]);
    if (val >= 0 && val <= 1) return val;
    if (val > 1 && val <= 100) return val / 100;
  }
  
  const numericValue = parseFloat(forecastStr);
  if (!isNaN(numericValue) && numericValue >= 0 && numericValue <= 1) {
    return numericValue;
  }
  if (!isNaN(numericValue) && numericValue > 1 && numericValue <=100) {
    return numericValue / 100;
  }

  console.warn(`Could not parse forecast string: "${forecastStr}"`);
  return undefined;
};

export function ForecastChart({ data: forecastData, isLoading, error }: ForecastChartProps) {

  const parseForecastResponseToChartData = (response: ForecastResponse | null | undefined): ChartDataPoint[] => {
    if (!response || !response.forecasts || response.forecasts.length === 0) {
      return []
    }

    return response.forecasts.map((point) => {
      const forecastValue = parseForecastString(point.forecast)
      return {
        date: format(new Date(point.historicalDataPoint.timestamp * 1000), 'MMM dd, yyyy'),
        forecastValue: forecastValue,
        historicalPrice: point.historicalDataPoint.price,
        articles: point.search_results?.results || [], // Populate articles
      }
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  const chartData = parseForecastResponseToChartData(forecastData)
  const [hoveredArticles, setHoveredArticles] = useState<ForecastArticle[]>([]);
  const [hoveredChartValues, setHoveredChartValues] = useState<{ date: string; forecastValue?: number; historicalPrice?: number } | null>(null);

  const handleChartMouseMove = (nextState: any) => {
    if (nextState && nextState.activePayload && nextState.activePayload.length > 0) {
      const pointData = nextState.activePayload[0].payload as ChartDataPoint;

      // Update hovered articles
      if (pointData.articles && pointData.articles.length > 0) {
        const sortedArticles = [...pointData.articles]
          .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
          .slice(0, 5);
        
        if (JSON.stringify(hoveredArticles) !== JSON.stringify(sortedArticles)) {
          setHoveredArticles(sortedArticles);
        }
      } else {
        if (hoveredArticles.length > 0) {
          setHoveredArticles([]);
        }
      }

      // Update hovered chart values
      setHoveredChartValues({
        date: pointData.date,
        forecastValue: pointData.forecastValue,
        historicalPrice: pointData.historicalPrice,
      });

    } 
  };

  // const handleChartMouseLeave = () => {
  // };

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
          <h3 className="font-semibold mb-4 text-lg">Market Forecast Comparison</h3>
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
                label={{ value: 'Probability / Price', angle: -90, position: 'insideLeft', fill: 'currentColor', fontSize: 12 }}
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
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              
              <Line
                type="monotone"
                dataKey="historicalPrice"
                name="Historical Price"
                stroke="darkOrange"
                strokeWidth={2}
                dot={{ r: 3, fill: 'darkOrange' }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="forecastValue"
                name="Agent Forecast"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ r: 3, fill: 'hsl(var(--primary))' }}
                activeDot={{ r: 6 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        !isLoading && !error && <p className="text-muted-foreground text-center py-8">No data to display. Use controls above to fetch a forecast.</p>
      )}

      {chartData.length > 0 && hoveredArticles.length > 0 && hoveredChartValues && (
        <div className="mt-12 p-4 border border-muted rounded-md bg-card">
          <div className="grid grid-cols-3 gap-2 text-sm mb-2">
            <div>
              <p className="text-muted-foreground">Date:</p>
              <p className="font-medium">{hoveredChartValues.date}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Agent Forecast:</p>
              <p className="font-medium">
                {hoveredChartValues.forecastValue !== undefined 
                  ? `$${(hoveredChartValues.forecastValue).toFixed(2)}`
                  : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Historical Price:</p>
              <p className="font-medium">
                {hoveredChartValues.historicalPrice !== undefined 
                  ? `$${hoveredChartValues.historicalPrice.toFixed(2)}`
                  : 'N/A'}
              </p>
            </div>
          </div>
          <h4 className="font-semibold mb-3 text-md text-card-foreground">
            Supporting Articles
          </h4>
          <ul className="space-y-2">
            {hoveredArticles.map((article, index) => (
              <li key={article.id || article.url || index} className="text-sm">
                <a 
                  href={article.url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-primary hover:underline break-words"
                >
                  {article.title || 'Untitled Article'}
                </a>
                {(article.score !== undefined && article.score !== null) && (
                  <span className="ml-2 text-xs text-muted-foreground">(Score: {article.score.toFixed(2)})</span>
                )}
                {article.source && (
                  <span className="ml-2 text-xs text-muted-foreground">[{article.source}]</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
