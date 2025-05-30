import { useCallback, useState } from 'react'
import { Task } from '@/store/features/tasks/tasksSlice'
import PolymarketGrid from './PolymarketGrid'
import { TaskView } from './TaskView'
import { PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types'
import TelemetryView from './TelemetryView'

interface TaskContainerProps {
  task: Task
}

export function TaskContainer({ task }: TaskContainerProps) {
  const [selectedMarket, setSelectedMarket] = useState<PolymarketMarket | null>(null)
  const [isForecastActiveOrCompleted, setIsForecastActiveOrCompleted] = useState(false); // New state

  const handlePolymarketQuerySelect = useCallback((market: PolymarketMarket) => {
    setSelectedMarket(market)
  }, [])

  // Callback to receive forecast status from TaskView
  const handleForecastStatusChange = useCallback((status: boolean) => {
    setIsForecastActiveOrCompleted(status);
  }, []);

  return (
    <div className="p-6 flex space-x-6">
      <TaskView 
        task={task} 
        market={selectedMarket} 
        onForecastStatusChange={handleForecastStatusChange} // Pass callback
      />

      <div className="flex-1 min-w-0 p-4 rounded-lg">
        {isForecastActiveOrCompleted ? ( // Use new state for conditional rendering
          <TelemetryView/>
        ) : (
          <PolymarketGrid onQuerySelect={handlePolymarketQuerySelect} />
        )}
      </div>
    </div>
  )
}
