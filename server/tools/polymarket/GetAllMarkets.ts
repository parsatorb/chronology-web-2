import { Chain, ClobClient } from "@polymarket/clob-client";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

dotenv.config();

interface Token {
    token_id: string;
    outcome: string;
    price: number;
    winner: boolean;
}

interface Rewards {
    rates: any; // Can be null or an array of objects
    min_size: number;
    max_spread: number;
}

interface MarketResponse {
    enable_order_book: boolean;
    active: boolean;
    closed: boolean;
    archived: boolean;
    accepting_orders: boolean;
    accepting_order_timestamp: string | null;
    minimum_order_size: number;
    minimum_tick_size: number;
    condition_id: string;
    question_id: string;
    question: string;
    description: string;
    market_slug: string;
    end_date_iso: string | null;
    game_start_time: string | null;
    seconds_delay: number;
    fpmm: string;
    maker_base_fee: number;
    taker_base_fee: number;
    notifications_enabled: boolean;
    neg_risk: boolean;
    neg_risk_market_id: string;
    neg_risk_request_id: string;
    icon: string;
    image: string;
    rewards: Rewards;
    is_50_50_outcome: boolean;
    tokens: Token[];
    tags: string[] | null;
}

interface CheckpointData {
    markets: MarketResponse[];
    next_cursor: string;
}

function loadCheckpoint(checkpointFilePath: string): CheckpointData | null {
    if (fs.existsSync(checkpointFilePath)) {
        try {
            const checkpointData = JSON.parse(fs.readFileSync(checkpointFilePath, "utf8"));
            console.log(`Resuming from checkpoint: ${checkpointFilePath} with cursor: ${checkpointData.next_cursor}`);
            return checkpointData;
        } catch (error) {
            console.error("Failed to read or parse checkpoint file, starting fresh:", error);
            return null;
        }
    }
    return null;
}

function saveCheckpoint(checkpointFilePath: string, data: CheckpointData): void {
    try {
        fs.writeFileSync(checkpointFilePath, JSON.stringify(data, null, 2));
        console.log(`Markets data checkpoint saved to ${checkpointFilePath}`);
    } catch (error) {
        console.error("Failed to save markets checkpoint:", error);
    }
}
/* * This script fetches all markets from the Polymarket CLOB API.
 * It supports optionally saving & resuming from a checkpoint file to avoid fetching the same markets again.
 * */
export async function get_markets(limit: number | undefined = undefined, checkpointFilePath: string | undefined = undefined): Promise<MarketResponse[]> {
    const host = "https://clob.polymarket.com/";
    const chainId = parseInt(`${process.env.CHAIN_ID || Chain.AMOY}`) as Chain;
    const clobClient = new ClobClient(host, chainId);

    let markets: MarketResponse[] = [];
    let next_cursor = "";

    if (checkpointFilePath) {
        const checkpointData = loadCheckpoint(checkpointFilePath);
        if (checkpointData) {
            markets = checkpointData.markets || [];
            next_cursor = checkpointData.next_cursor || "";
        }
    }

    while (next_cursor !== "LTE=") {
        const response = await clobClient.getMarkets(next_cursor);
        markets.push(...response.data);
        next_cursor = response.next_cursor;
        console.log(next_cursor);

        if (checkpointFilePath && markets.length > 0) {
            saveCheckpoint(checkpointFilePath, { markets: markets, next_cursor: next_cursor });
        }

        if ((limit && markets.length >= limit)) {
            break;
        }
    }
    return markets;
}

async function main() {
    const checkpointFilePath = path.resolve(process.cwd(), "markets_checkpoint.json");
    const markets = await get_markets(1, checkpointFilePath);
    console.log(`Total markets fetched: ${markets.length}`);
    return markets;
}

// For running the script directly
if (require.main === module) {
  main().then((markets) => {
    console.log("Finished fetching markets:", markets.length);
  });
}
