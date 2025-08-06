import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppSelector, useAppDispatch } from '@/hooks/redux'; // Import useDispatch
import { selectTask } from '@/store/features/ui/uiSlice'; // Import selectTask action
import { PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types';
import { useTRPC } from '@/utils/trpc';
import PolymarketGrid from './PolymarketGrid';

export function NewTaskView() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch(); // Initialize dispatch

  const testMode = useAppSelector((state) => state.ui.testMode);
  const [tokenId, setTokenId] = useState<string>('');
  const [limit, setLimit] = useState<number>(30);
  const [query, setQuery] = useState<string>('');
  const [selectedMarket, setSelectedMarket] = useState<PolymarketMarket | null>(null);

  const {
    mutate: submitTaskAndForecast, 
    isPending: isLoading,
    isError: isSubmitError,
    reset: resetSubmit,
  } = useMutation(trpc.tasks.submit.mutationOptions({ // Use new submit mutation
    onSuccess: async (newTask) => {
      // Select the new task in Redux
      dispatch(selectTask(newTask));

      // Invalidate relevant queries
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: trpc.tasks.getAll.queryKey(),
        }),
        queryClient.invalidateQueries({
          queryKey: trpc.panels.getAll.queryKey(),
        }),
        queryClient.invalidateQueries({
          queryKey: trpc.forecast.getByTaskId.queryKey({ taskId: newTask.id }),
        }),
      ]);
    },
    onError: () => {
      // Reset the view on error
      resetSubmit();
      alert('Failed to create task or get forecast. Please try again.');
    }
  }));

  useEffect(() => {
    if (selectedMarket) {
      setQuery(selectedMarket.question || '');
      setTokenId(JSON.parse(selectedMarket.clobTokenIds)[0] || '');
    }
  }, [selectedMarket]);

  useEffect(() => {
    if (tokenId && query !== selectedMarket?.question) {
      setTokenId('');
      setSelectedMarket(null);
    }
  }, [query, tokenId, selectedMarket]);

  const handleSubmit = async () => {
    if (!query.trim()) {
      alert('Please enter a question.');
      return;
    }

    if (testMode) {
      console.log('Test mode: Skipping actual API call for task submission and forecast.');
      return;
    }

    const params = {
      question: query,
      limit: limit,
      polymarketTokenId: tokenId.trim().length > 0 ? tokenId : undefined,
    };
    await submitTaskAndForecast(params); // Call the new submit mutation
  };

  // Reset view if there was a submission error
  useEffect(() => {
    if (isSubmitError) {
      setQuery('');
      setLimit(30);
      setTokenId('');
      setSelectedMarket(null);
    }
  }, [isSubmitError]);

  return (
    <div className="flex flex-col h-full p-4 md:p-6">
      <div className="flex-grow flex flex-col">
        <div className="bg-card border rounded-lg shadow p-4 space-y-4">
          <label htmlFor="task-query-input" className="block text-sm font-medium text-muted-foreground">
            What would you like to forecast?
          </label>
          <Input
            id="task-query-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type your question here..."
            className="w-full"
            onKeyUp={(e) => e.key === 'Enter' && handleSubmit()}
          />
          <div className="flex items-center space-x-4">
            <label htmlFor="task-limit-input" className="text-sm font-medium text-muted-foreground">
              Number of days
            </label>
            <Input
              id="task-limit-input"
              type="number"
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value, 10) || 0)}
              placeholder="e.g., 30"
              className="w-24"
              onKeyUp={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
          <Button onClick={handleSubmit} disabled={isLoading} className="w-full">
            {isLoading ? 'Loading Forecast...' : 'Get Forecast'}
          </Button>
        </div>
        <div className="flex-grow mt-4 overflow-y-auto">
          <PolymarketGrid onQuerySelect={setSelectedMarket} />
        </div>
      </div>
    </div>
  );
}
