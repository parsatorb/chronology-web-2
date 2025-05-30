import React, { useState } from 'react';
import PolymarketItem from './PolymarketItem';
import { PolymarketEvent, PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types';
import { useGetTrendingPolymarketEventsQuery, useGetNewestPolymarketEventsQuery } from '@/store/features/polymarket/polymarketApiSlice';
import { Button } from '@/components/ui/button';

interface PolymarketGridProps {
  onQuerySelect: (market: PolymarketMarket) => void;
}

type EventType = 'trending' | 'newest';

const PolymarketGrid: React.FC<PolymarketGridProps> = ({ onQuerySelect }) => {
  const [eventType, setEventType] = useState<EventType>('trending');

  const { data: trendingEvents, isLoading: isLoadingTrending } = useGetTrendingPolymarketEventsQuery({active: true, closed: false});
  const { data: newestEvents, isLoading: isLoadingNewest } = useGetNewestPolymarketEventsQuery({});

  const events = eventType === 'trending' ? trendingEvents : newestEvents;
  const isLoading = eventType === 'trending' ? isLoadingTrending : isLoadingNewest;

  if (isLoading) {
    return <div className="text-center text-muted-foreground">Loading Polymarket events...</div>;
  }

  if (!events || events.length === 0) {
    return <div className="text-center text-muted-foreground">No Polymarket events found.</div>;
  }

  return (
    <>
      <h1 className="text-xl font-semibold">Polymarket</h1>
      <div className="p-4">
        <div className="flex justify-left mb-4 space-x-2">
          <Button
            onClick={() => setEventType('trending')}
            variant={eventType === 'trending' ? 'default' : 'outline'}
          >
            Trending
          </Button>
          <Button
            onClick={() => setEventType('newest')}
            variant={eventType === 'newest' ? 'default' : 'outline'}
          >
            Newest
          </Button>
        </div>
        <div className="grid md:grid-cols-1 lg:grid-cols-2 3xl:grid-cols-3 gap-6 bg-background text-foreground">
          {events.map((event: PolymarketEvent) => (
            <PolymarketItem key={event.id} event={event} onQuerySelect={onQuerySelect} />
          ))}
        </div>
      </div>
    </> 
  );
};

export default PolymarketGrid;
