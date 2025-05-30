import { Chain, ClobClient } from "@polymarket/clob-client";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

dotenv.config();

interface CheckpointData {
    markets: any[];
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
export async function get_markets(limit: number | undefined = undefined, checkpointFilePath: string | undefined = undefined): Promise<any[]> {
    const host = "https://clob.polymarket.com/";
    const chainId = parseInt(`${process.env.CHAIN_ID || Chain.AMOY}`) as Chain;
    const clobClient = new ClobClient(host, chainId);

    let markets: any[] = [];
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
    const markets = await get_markets(undefined, checkpointFilePath);
    console.log(`Total markets fetched: ${markets.length}`);
    return markets;
}

// For running the script directly
if (require.main === module) {
  main().then((markets) => {
    console.log("Finished fetching markets:", markets.length);
  });
}
