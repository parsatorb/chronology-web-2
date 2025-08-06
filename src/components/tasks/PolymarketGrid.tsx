import React, { useState, useEffect, useRef } from 'react';
import PolymarketItem from './PolymarketItem';
import { PolymarketEvent, PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types';
import { useTRPC } from '@/utils/trpc';
import { Button } from '@/components/ui/button';
import { useInfiniteQuery } from '@tanstack/react-query';

interface PolymarketGridProps {
  onQuerySelect: (market: PolymarketMarket) => void;
}

type EventType = 'trending' | 'newest';

const PolymarketGrid: React.FC<PolymarketGridProps> = ({ onQuerySelect }) => {
  const [eventType, setEventType] = useState<EventType>('trending');
  const trpc = useTRPC();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const {
    data: trendingData,
    fetchNextPage: fetchNextTrendingPage,
    hasNextPage: hasNextTrendingPage,
    isFetchingNextPage: isFetchingNextTrendingPage,
    isLoading: isLoadingTrending,
  } = useInfiniteQuery(
    trpc.polymarket.trending.infiniteQueryOptions(
      {},
      {
        getNextPageParam: (lastPage, allPages) => {
          return lastPage.length > 0 ? allPages.length + 1 : undefined;
        },
      },
    ),
  );

  const {
    data: newestData,
    fetchNextPage: fetchNextNewestPage,
    hasNextPage: hasNextNewestPage,
    isFetchingNextPage: isFetchingNextNewestPage,
    isLoading: isLoadingNewest,
  } = useInfiniteQuery(
    trpc.polymarket.newest.infiniteQueryOptions(
      {},
      {
        getNextPageParam: (lastPage, allPages) => {
          return lastPage.length > 0 ? allPages.length + 1 : undefined;
        },
      },
    ),
  );

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    eventType === 'trending'
      ? {
          data: trendingData,
          fetchNextPage: fetchNextTrendingPage,
          hasNextPage: hasNextTrendingPage,
          isFetchingNextPage: isFetchingNextTrendingPage,
          isLoading: isLoadingTrending,
        }
      : {
          data: newestData,
          fetchNextPage: fetchNextNewestPage,
          hasNextPage: hasNextNewestPage,
          isFetchingNextPage: isFetchingNextNewestPage,
          isLoading: isLoadingNewest,
        };

  const events = data?.pages.flatMap((page) => page) ?? [];

  const handleScroll = () => {
    if (
      scrollContainerRef.current &&
      !isFetchingNextPage &&
      hasNextPage &&
      scrollContainerRef.current.scrollHeight - scrollContainerRef.current.scrollTop <=
        scrollContainerRef.current.clientHeight + 200
    ) {
      fetchNextPage();
    }
  };

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', handleScroll);
    }
    return () => {
      if (scrollContainer) {
        scrollContainer.removeEventListener('scroll', handleScroll);
      }
    };
  }, [handleScroll]);

  if (isLoading && events.length === 0) {
    return <div className="text-center text-muted-foreground">Loading Polymarket events...</div>;
  }

  if (!events || events.length === 0) {
    return <div className="text-center text-muted-foreground">No Polymarket events found.</div>;
  }

  return (
    <div className="p-4 overflow-y-auto w-5/6 mx-auto" ref={scrollContainerRef}>
      <div className="flex justify-left mb-4 space-x-2">
        <span className="self-center font-medium mr-2 hover:underline">
          <a target="_blank" href="https://polymarket.com/" rel="noopener noreferrer">
            Suggestions from Polymarket
          </a>
        </span>
        <Button
          className='hidden'
          onClick={() => setEventType('trending')}
          variant={eventType === 'trending' ? 'default' : 'outline'}
        >
          Trending
        </Button>
        <Button
          className='hidden'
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
      {isFetchingNextPage && (
        <div className="text-center text-muted-foreground mt-4">Loading more...</div>
      )}
      {hasNextPage && !isFetchingNextPage && (
        <div className="text-center mt-4">
          <Button onClick={() => fetchNextPage()}>Load More</Button>
        </div>
      )}
    </div>
  );
};

export default PolymarketGrid;
