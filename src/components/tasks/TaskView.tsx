import { useState, Dispatch, SetStateAction, useEffect, useCallback } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query';
import { Task } from '@/store/features/tasks/tasksSlice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ForecastChart } from '@/components/charts/ForecastChart'
import { useAppSelector } from '@/hooks/redux'
import { PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types'
import { useTRPC } from '@/utils/trpc';


interface TaskViewProps {
  task: Task
  market: PolymarketMarket | null
  onForecastStatusChange: (isActiveOrCompleted: boolean) => void // New prop
}

export function TaskView({ task, market, onForecastStatusChange }: TaskViewProps) { // Updated props
  const trpc = useTRPC();

  const testMode = useAppSelector((state) => state.app.testMode)
  const [tokenId, setTokenId] = useState<string>("")
  const [limit, setLimit] = useState<number>(30)
  const [query, setQuery] = useState<string>("");

  // const [getForecast, { data: forecastData, isLoading, error }] = useGetForecastMutation()
  const {
    mutate:       getForecast,
    data:         forecastData,
    isPending:    isLoading,
    error,
  } = useMutation(trpc.forecast.compare.mutationOptions());

  const isForecastActiveOrCompleted = isLoading || !!forecastData;

  // Effect to notify parent about forecast status change
  useEffect(() => {
    onForecastStatusChange(isForecastActiveOrCompleted);
  }, [isForecastActiveOrCompleted, onForecastStatusChange]);

  useEffect(() => {
    if (market) {
      setQuery(market.question || "");
      setTokenId(JSON.parse(market.clobTokenIds)[0] || null);
    }
  }, [market]);

  const handleSubmit = async () => {
    if (!query.trim()) {
      // Basic validation
      alert("Please enter a question and a market ID.");
      return;
    }

    if (testMode) {
      console.log("Test mode: Skipping actual API call for forecast-compare.");
      // Here you could set mock ForecastResponse data if needed for testing UI
      // For example: setMockForecastData(generateMockForecastResponse());
      return;
    }
    
    await getForecast({
      question: query,
      tokenId: tokenId,
      limit: limit,
    })
  }

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 rounded-lg">
      <h1 className="text-2xl font-bold mb-6">{task.name}</h1>

      <div className="space-y-4 mb-6 p-4 border rounded-lg bg-card shadow">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label htmlFor="task-query-input" className="block text-sm font-medium mb-1 text-muted-foreground">Forecast Question</label>
            <Input
              id="task-query-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter your forecast question"
              disabled={isForecastActiveOrCompleted}
              onKeyUp={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
          <div>
            <label htmlFor="task-tokenid-input" className="block text-sm font-medium mb-1 text-muted-foreground">Token ID (Optional, include for Polymarket comparison)</label>
            <Input
              id="task-tokenid-input"
              value={tokenId}
              onChange={(e) => setTokenId(e.target.value)}
              placeholder="Enter token ID"
              disabled={isForecastActiveOrCompleted}
              onKeyUp={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
          <div>
            <label htmlFor="task-limit-input" className="block text-sm font-medium mb-1 text-muted-foreground">Number of days to analyze</label>
            <Input
              id="task-limit-input"
              type="number"
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value, 10) || 0)}
              placeholder="e.g., 30"
              disabled={isForecastActiveOrCompleted}
              onKeyUp={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
          {!isForecastActiveOrCompleted && (
            <Button onClick={handleSubmit} disabled={isLoading} className="w-full md:w-auto">
              {isLoading ? 'Loading Forecast...' : 'Get Forecast'}
            </Button>
          )}
        </div>
      </div>
      
      {/* ForecastChart now receives data, isLoading, and error as props */}
      <ForecastChart data={forecastData} isLoading={isLoading} error={error} />

    </div>
  )
}
