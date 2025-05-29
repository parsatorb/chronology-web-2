import { useCallback, useState } from 'react'
import { Task } from '@/store/features/tasks/tasksSlice'
import PolymarketGrid from './PolymarketGrid'
import { TaskView } from './TaskView'

interface TaskContainerProps {
  task: Task
}

export function TaskContainer({ task }: TaskContainerProps) {
  const [query, setQuery] = useState('')

  const handlePolymarketQuerySelect = useCallback((question: string) => {
    setQuery(question)
  }, [])

  return (
    <div className="p-6 flex space-x-6">
      <TaskView task={task} query={query} setQuery={setQuery} />

      <div className="flex-1 min-w-0 p-4 rounded-lg">
        <h1 className="text-xl font-semibold">Polymarket</h1>
        <PolymarketGrid onQuerySelect={handlePolymarketQuerySelect} />
      </div>
    </div>
  )
}
