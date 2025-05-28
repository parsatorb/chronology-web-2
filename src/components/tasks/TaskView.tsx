import { useState } from 'react'
import { format } from 'date-fns'
import { Task } from '@/store/features/tasks/tasksSlice'
import { useGetForecastMutation } from '@/store/features/forecast/forecastSlice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DatePicker } from '@/components/ui/date-picker'
import { ForecastChart } from '@/components/charts/ForecastChart'
import { useAppSelector } from '@/hooks/redux'

interface TaskViewProps {
  task: Task
}

// Mock data generator - in a real implementation, this would parse the forecast response
function generateMockChartData() {
  const days = 10
  const data = []
  
  for (let i = 0; i < days; i++) {
    const date = new Date()
    date.setDate(date.getDate() - (days - i - 1))
    
    const forecast = Math.random()
    const uncertainty = Math.random() * 0.1
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      forecast: Math.max(0, Math.min(1, forecast)),
      upperBound: Math.min(1, forecast + uncertainty),
      lowerBound: Math.max(0, forecast - uncertainty),
    })
  }
  
  return data
}

export function TaskView({ task }: TaskViewProps) {
  const testMode = useAppSelector((state) => state.app.testMode)
  const [query, setQuery] = useState('')
  const [startDate, setStartDate] = useState<Date | undefined>(
    new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) // 10 days ago
  )
  const [endDate, setEndDate] = useState<Date | undefined>(new Date())
  const [getForecast, { data, isLoading, error }] = useGetForecastMutation()

  
  // Determine chart data based on testMode and data availability
  let chartData = data?.forecast || (testMode ? generateMockChartData() : undefined)

  const handleSubmit = async () => {
    if (!query.trim() || !startDate || !endDate) return

    if (testMode) {
      // Mock data
      return generateMockChartData()
    } else {
      // Real API call
      await getForecast({
        question: query,
        start_date: format(startDate, 'yyyy-MM-dd'),
        end_date: format(endDate, 'yyyy-MM-dd'),
        top_k: 5,
      })
    }
  }

  return (
    <div className="p-6 flex space-x-6"> 
      {/* Left Column */}
      <div className="flex-1 p-4 rounded-lg"> 
        <h1 className="text-2xl font-bold mb-6">{task.name}</h1>
        
        <div className="space-y-4 mb-6">
        <div>
          <label className="block text-sm font-medium mb-2">Query</label>
          <div className="flex gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter your forecast question"
              onKeyUp={(e) => e.key === 'Enter' && handleSubmit()}
            />
            <Button onClick={handleSubmit} disabled={isLoading}>
              {isLoading ? 'Loading...' : 'Submit'}
            </Button>
          </div>
        </div>

        <div className="flex gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Start Date</label>
            <DatePicker
              date={startDate}
              onDateChange={setStartDate}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">End Date</label>
            <DatePicker
              date={endDate}
              onDateChange={setEndDate}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-destructive/10 text-destructive rounded-md">
          Error: {(error as any).data?.error || 'Failed to fetch forecast'}
        </div>
      )}

      {chartData && (
        <div className="space-y-6">
          <div className="p-4 bg-muted rounded-md">
            <h3 className="font-semibold mb-2">Forecast Result</h3>
          </div>
          
          <ForecastChart data={chartData} />
        </div>
      )}
      </div>


      <div className="flex-1 p-4 rounded-lg"> 
        <h1 className="text-xl font-semibold mb-4">Polymarket</h1>
      </div>
    </div>
  )
}
