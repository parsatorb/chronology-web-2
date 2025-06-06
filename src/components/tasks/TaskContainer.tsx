import { useCallback, useState } from 'react'
import PolymarketGrid from './PolymarketGrid'
import { TaskView } from './TaskView'
import { PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types'
import TelemetryView from './TelemetryView'
import { RouterOutputs } from '@/shared/types/Router.types'

interface TaskContainerProps {
  task: RouterOutputs["tasks"]["getAll"][number]
}

export function TaskContainer({ task }: TaskContainerProps) {
  const [selectedMarket, setSelectedMarket] = useState<PolymarketMarket | null>(null)

  const handlePolymarketQuerySelect = useCallback((market: PolymarketMarket) => {
    setSelectedMarket(market)
  }, [])

  return (
    <div className="p-6 flex space-x-6">
      <TaskView 
        task={task} 
        market={selectedMarket} 
      />

      <div className="flex-1 min-w-0 p-4 rounded-lg">
        {task.hasForecasts ? (
          <TelemetryView/>
        ) : (
          <PolymarketGrid onQuerySelect={handlePolymarketQuerySelect} />
        )}
      </div>
    </div>
  )
}
