import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface TaskChatBoxProps {
  query: string;
  setQuery: (query: string) => void;
  limit: number;
  setLimit: (limit: number) => void;
  handleSubmit: () => void;
  isLoading: boolean;
}

export function TaskChatBox({
  query,
  setQuery,
  limit,
  setLimit,
  handleSubmit,
  isLoading,
}: TaskChatBoxProps) {
  return (
    <div className="bg-card border rounded-lg shadow p-4 space-y-4">
      <label htmlFor="task-query-input" className="block text-sm font-medium text-foreground">
        What would you like to forecast?
      </label>
      <Input
        id="task-query-input"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Type your query here..."
        className="w-full"
        onKeyUp={(e) => e.key === 'Enter' && handleSubmit()}
      />
      <div className="flex items-center space-x-4">
        <label htmlFor="task-limit-input" className="text-sm font-medium text-muted-foreground">
          Past days to analyze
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
        <Button onClick={handleSubmit} disabled={isLoading} className="ml-auto">
            {isLoading ? 'Loading Forecast...' : 'Generate Forecast'}
        </Button>
      </div>
      
    </div>
  );
}
