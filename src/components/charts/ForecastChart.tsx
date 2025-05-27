import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from 'recharts'
import { ForecastResponse } from '@/store/features/forecast/forecastSlice'
import { useAppSelector } from '@/hooks/redux'

interface ForecastChartProps {
  data: ForecastResponse | null
}

export function ForecastChart({ data }: ForecastChartProps) {
  const testMode = useAppSelector((state) => state.app.testMode)

  // Determine chart data based on testMode and data availability
  let chartData
  if (testMode) {
    // In test mode, always use mock data
    chartData = generateMockChartData()
  } else {
    // Not in test mode, use real data if available, otherwise mock data
    if (data) {
      chartData = parseForecastData(data)
    } 
  }

  return (
    <div className="w-full h-96">
      <h3 className="font-semibold mb-4">Forecast Visualization</h3>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis 
            dataKey="date" 
            className="text-xs"
            tick={{ fill: 'currentColor' }}
          />
          <YAxis 
            className="text-xs"
            tick={{ fill: 'currentColor' }}
            domain={[0, 1]}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'hsl(var(--background))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '6px',
            }}
          />
          <Legend />
          
          {/* Uncertainty band */}
          <Area
            type="monotone"
            dataKey="upperBound"
            stackId="1"
            stroke="none"
            fill="hsl(var(--primary) / 0.1)"
          />
          <Area
            type="monotone"
            dataKey="lowerBound"
            stackId="1"
            stroke="none"
            fill="hsl(var(--background))"
          />
          
          {/* Main forecast line */}
          <Line
            type="monotone"
            dataKey="forecast"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ fill: 'hsl(var(--primary))' }}
            activeDot={{ r: 6 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
      
      {/* Articles section */}
      {data && (data?.search_result?.results?.length ?? 0) > 0 && (
        <div className="mt-6">
          <h4 className="font-semibold mb-2">Related Articles</h4>
          <div className="space-y-2">
            {data.search_result.results.slice(0, 5).map((article, index) => (
              <div key={index} className="p-3 border rounded-md">
                <a 
                  href={article.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm font-medium hover:underline"
                >
                  {article.title}
                </a>
                <p className="text-xs text-muted-foreground mt-1">
                  {article.date} {article.source_domain && `• ${article.source_domain}`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Mock data generator - in a real implementation, this would parse the forecast response
function generateMockChartData() {
  const days = 10
  const data = []
  const baseValue = 0.5
  
  for (let i = 0; i < days; i++) {
    const date = new Date()
    date.setDate(date.getDate() - (days - i - 1))
    
    const forecast = baseValue + (Math.random() - 0.5) * 0.2
    const uncertainty = Math.random() * 0.1 + 0.05
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      forecast: Math.max(0, Math.min(1, forecast)),
      upperBound: Math.min(1, forecast + uncertainty),
      lowerBound: Math.max(0, forecast - uncertainty),
    })
  }
  
  return data
}

function parseForecastData(data: ForecastResponse) {
  // Implement logic to parse the API response and transform it into chart data
  // This is a placeholder - replace with your actual parsing logic
  return generateMockChartData()
}
