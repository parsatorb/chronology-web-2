import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAppSelector, useAppDispatch } from '@/hooks/redux';
import { selectTask } from '@/store/features/ui/uiSlice';
import { PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types';
import { useTRPC } from '@/utils/trpc';
import PolymarketGrid from './PolymarketGrid';
import { TaskChatBox } from './TaskChatBox';
import { ChevronUp, ChevronDown } from "lucide-react";
import { Button } from '../ui/button';


export function NewTaskView() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();

  const testMode = useAppSelector((state) => state.ui.testMode);
  const [tokenId, setTokenId] = useState('');
  const [limit, setLimit] = useState(5);
  const [query, setQuery] = useState('');
  const [selectedMarket, setSelectedMarket] = useState<PolymarketMarket | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const {
    mutate: submitTaskAndForecast,
    isPending: isLoading,
    isError: isSubmitError,
    reset: resetSubmit,
  } = useMutation(
    trpc.tasks.submit.mutationOptions({
      onSuccess: async (newTask) => {
        dispatch(selectTask(newTask));
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: trpc.tasks.getAll.queryKey() }),
          queryClient.invalidateQueries({ queryKey: trpc.panels.getAll.queryKey() }),
          queryClient.invalidateQueries({
            queryKey: trpc.forecast.getByTaskId.queryKey({ taskId: newTask.id }),
          }),
        ]);
      },
      onError: () => {
        resetSubmit();
        alert('Failed to create task or get forecast. Please try again.');
      },
    })
  );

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
    await submitTaskAndForecast({
      question: query,
      limit,
      polymarketTokenId: tokenId.trim().length > 0 ? tokenId : undefined,
    });
  };

  useEffect(() => {
    if (isSubmitError) {
      setQuery('');
      setLimit(5);
      setTokenId('');
      setSelectedMarket(null);
    }
  }, [isSubmitError]);

  return (
    <div className="flex flex-col h-full p-4 md:p-6 mx-auto">
      <div className="flex flex-col flex-grow min-h-0 px-12">
        {/* Animated wrapper for TaskChatBox */}
        <div
          className="transition-transform duration-300 ease-in-out"
          style={{
            transform: showSuggestions ? 'translateY(0)' : 'translateY(150px)',
          }}
        >
          <TaskChatBox
            query={query}
            setQuery={setQuery}
            limit={limit}
            setLimit={setLimit}
            handleSubmit={handleSubmit}
            isLoading={isLoading}
          />
          { (
            <div className="mt-4 flex justify-center">
              <Button
                type="button"
                variant={"ghost"}
                onClick={() => setShowSuggestions(!showSuggestions)}
                aria-expanded={showSuggestions}
                className="rounded-md px-3 py-2 text-sm font-medium inline-flex items-center gap-2"
              >
                <span>Polymarket Suggestions</span>
                {showSuggestions ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Fade in grid when suggestions are shown */}
        <div
          className={`transition-opacity duration-300 flex-grow  overflow-y-auto ${
            showSuggestions ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className={showSuggestions ? "" : "hidden"} > <PolymarketGrid onQuerySelect={setSelectedMarket} /></div>
        </div>
      </div>
    </div>
  );
}
