import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ForecastChart } from '@/components/charts/ForecastChart'
import { useAppSelector } from '@/hooks/redux'
import { PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types'
import { useTRPC } from '@/utils/trpc';
import { RouterOutputs } from '@/shared/types/Router.types';

interface TaskViewProps {
  task: RouterOutputs["tasks"]["getAll"][number]
  market: PolymarketMarket | null
}

export function TaskView({ task, market }: TaskViewProps) { // Updated props
  const trpc = useTRPC();
  const queryClient = useQueryClient();


  const testMode = useAppSelector((state) => state.app.testMode)
  const [tokenId, setTokenId] = useState<string>("")
  const [limit, setLimit] = useState<number>(30)
  const [query, setQuery] = useState<string>("");

  const {
    mutate:       makeForecast,
    isPending:    isLoading,
    error,
  } = useMutation(trpc.forecast.compare.mutationOptions({
    onSuccess: ()=>{
      queryClient.invalidateQueries({
        queryKey: trpc.forecast.getByTaskId.queryKey({ taskId: task.id })
      });
      queryClient.invalidateQueries({
        queryKey: trpc.tasks.getAll.queryKey()
      })
    }
  }));

  const {
    data: forecastData
  }= useQuery(trpc.forecast.getByTaskId.queryOptions({taskId: task.id}))
  const hasData = task.hasForecasts;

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
    const params = {
      question: query,
      limit: limit,
      taskId: task.id,
      polymarketTokenId: tokenId.trim().length > 0 ? tokenId : undefined,
    }
    await makeForecast(params)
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
              disabled={hasData}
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
              disabled={hasData}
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
              disabled={hasData}
              onKeyUp={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
          {!hasData && (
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
