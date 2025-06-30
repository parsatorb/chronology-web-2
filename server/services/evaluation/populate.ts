import { fi } from "zod/dist/types/v4/locales";
import { PrismaClient } from "../../../generated/prisma";
import { get_markets } from "../../tools/polymarket/GetAllMarkets";
import { fetchPolymarketPricesHistory } from "../../tools/polymarket/PriceHistories";
import { Context } from "@server/trpc/core";

// This function populates historical prices for all markets from Polymarket.
// First it fetches all markets, and saves them in the HistoricalMarket table (ignoring already closed or archived markets).
// For each market, it takes the tokens (typically the "yes" and "no" tokens) and saves it in the MarketToken table.
// It then fetches the price history for each token and stores it in the HistoricalPrice table.
// This function can be used to populate historical prices for all markets in the database.
// parameters:
// - interval: the time interval for price history (default is "all")
// - fidelity: the fidelity of the price history in minutes (default is 1440, which is 24 hours)
export async function populateHistoricalPrices(context: Context, interval: string = "all", fidelity: number = 1440): Promise<void> {
  const prisma = context.prisma;

  console.log("Starting to populate historical prices...");
  try {
    // Fetch all markets without using a checkpoint file
    const markets = await get_markets();
    console.log(`Fetched ${markets.length} markets.`);

    // Fetch existing closed or archived markets from the database
    const existingClosedOrArchivedMarkets = await prisma.historicalMarket.findMany({
      where: {
        OR: [
          { closed: true },
          { archived: true },
          { active: false } // Consider markets that are not active as closed or archived (todo: learn if this is correct)
        ],
      },
      select: {
        conditionId: true,
      },
    });

    const closedOrArchivedConditionIds = new Set(
      existingClosedOrArchivedMarkets.map(market => market.conditionId)
    );
    console.log(`Found ${closedOrArchivedConditionIds.size} existing closed or archived markets in DB.`);

    for (const market of markets) {
      // Skip markets that are already closed or archived in the database
      if (closedOrArchivedConditionIds.has(market.condition_id)) {
        console.log(`Skipping already closed/archived market: ${market.market_slug}`);
        continue;
      }

      try {
        // Create or update HistoricalMarket entry
        const historicalMarket = await prisma.historicalMarket.upsert({
          where: { conditionId: market.condition_id },
          update: {
            slug: market.market_slug,
            question: market.question,
            description: market.description,
            active: market.active,
            closed: market.closed,
            archived: market.archived,
            endDate: market.end_date_iso ? new Date(market.end_date_iso) : null,
            image: market.image,
            icon: market.icon,
            tags: market.tags ? JSON.stringify(market.tags) : undefined,
            source: "Polymarket",
          },
          create: {
            conditionId: market.condition_id,
            slug: market.market_slug,
            question: market.question,
            description: market.description,
            active: market.active,
            closed: market.closed,
            archived: market.archived,
            endDate: market.end_date_iso ? new Date(market.end_date_iso) : null,
            image: market.image,
            icon: market.icon,
            tags: market.tags ? JSON.stringify(market.tags) : undefined,
            source: "Polymarket",
          },
        });
        console.log(`Processed HistoricalMarket: ${historicalMarket.slug}`);

        // Process market tokens
        for (const token of market.tokens) { // There should be two tokens per market
          const marketToken = await prisma.marketToken.upsert({
            where: {
              historicalMarketId_tokenId: {
                historicalMarketId: historicalMarket.id,
                tokenId: token.token_id,
              },
            },
            update: {
              outcome: token.outcome,
              price: token.price,
              winner: token.winner,
            },
            create: {
              historicalMarketId: historicalMarket.id,
              tokenId: token.token_id,
              outcome: token.outcome,
              price: token.price,
              winner: token.winner,
            },
          });
          console.log(`Processed MarketToken: ${marketToken.outcome} for market ${historicalMarket.slug}`);

          const priceHistoryResponse = await fetchPolymarketPricesHistory({
            market: token.token_id,
            interval: interval,
            fidelity: fidelity, // in minutes
          });

          if (priceHistoryResponse.success) {
            for (const pricePoint of priceHistoryResponse.data) {
              if (pricePoint.price !== null) {
                await prisma.historicalPrice.upsert({
                  where: {
                    marketTokenId_timestamp: {
                      marketTokenId: marketToken.id,
                      timestamp: new Date(pricePoint.timestamp * 1000),
                    },
                  },
                  update: {
                    price: pricePoint.price,
                  },
                  create: {
                    marketTokenId: marketToken.id,
                    timestamp: new Date(pricePoint.timestamp * 1000),
                    price: pricePoint.price,
                  },
                });
              }
            }
            console.log(`Fetched and stored ${priceHistoryResponse.data.length} price points for token ${token.outcome}`);
          } else {
            console.warn(`Failed to fetch price history for token ${token.token_id}`);
          }
        }
      } catch (marketError) {
        console.error(`Error processing market ${market.condition_id}:`, marketError);
      }
    }
    console.log("Finished populating historical prices.");
  } catch (error) {
    console.error("Error in populateHistoricalPrices:", error);
  } finally {
    await prisma.$disconnect();
  }
}

// Example usage (can be called from a CLI or scheduled job)
// populateHistoricalPrices();
