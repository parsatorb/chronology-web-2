import React from 'react';
import { PolymarketEvent, PolymarketMarket } from '@/shared/types/PolymarketEventSearch.types';
import { Button } from '@/components/ui/button'; // Import the Button component
import { formatVolume } from '@/lib/utils'; // Import the formatVolume function

interface PolymarketItemProps {
  event: PolymarketEvent;
  onQuerySelect: (question: string) => void;
}

const PolymarketItem: React.FC<PolymarketItemProps> = ({ event, onQuerySelect }) => {
  const handleUseAsQuery = (marketQuestion: string) => {
    onQuerySelect(marketQuestion);
  };

  const buttonBidAndSpread = (market: PolymarketMarket) => {
    return (
      <div className="flex justify-between items-center mt-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => handleUseAsQuery(market.question)}
          >
            Use as Query
          </Button>
          <div>
            <p className="text-right">{JSON.parse(market.outcomes)[0]}: {(market.bestAsk * 100)}%</p>
            <p className="text-right">Spread: {market.spread*100}%</p>
          </div>
      </div>
    )
  }

  return (
    <div className="border rounded-lg shadow-md p-4 mb-4 bg-card text-card-foreground">
      <div className="flex items-center mb-2">
        <h2 className="text-xl font-semibold mr-2">{event.title}</h2>
        {event.image && (
          <img src={event.image} alt={event.title} className="w-10 h-10 object-cover lg:w-14 lg:h-14 2xl:w-18 2xl:h-18 p-2" />
        )}
      </div>
      {/* <p className="text-muted-foreground text-sm mb-3">{event.description}</p> */}
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-3">
        <span>Volume: {formatVolume(event.volume)}</span>
        <span>Liquidity: ${event.liquidity?.toLocaleString()}</span>
        <span>Starts: {new Date(event.startDate).toLocaleDateString()}</span>
        <span>Ends: {new Date(event.endDate).toLocaleDateString()}</span>
      </div>

      {event.markets.length === 1 ? (
        buttonBidAndSpread(event.markets[0])
      ) : event.markets.length > 1 ? (
        <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
          {[...event.markets]
            .filter((market: PolymarketMarket) => market.active)
            .filter((market: PolymarketMarket) => market.bestAsk - market.spread > 0)
            .sort((a, b) => (b.bestAsk || 0) - (a.bestAsk || 0))
            .map((market: PolymarketMarket) => (
              <div key={market.id} className="border rounded-md p-3 bg-muted">
                <h4 className="font-medium text-md mb-1">{market.question}</h4>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-2">
                  {market.volumeNum && <span>Volume: {formatVolume(market.volumeNum)}</span>}
                  {market.liquidity && <span>Liquidity: ${market.liquidityNum.toLocaleString()}</span>}
                  <span>Ends: {new Date(market.endDate).toLocaleDateString()}</span>
                </div>
                {buttonBidAndSpread(market)}
              </div>
            ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">No markets available for this event.</p>
      )}
    </div>
  );
};

export default PolymarketItem;
