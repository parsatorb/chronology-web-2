# LLM Agent Server

This is a modular server implementation for LLM agents with support for multiple LLM providers and tools.

## Architecture

The server is organized into the following components:

### LLM Providers

- `server/llm/base.js`: Base class for LLM providers
- `server/llm/openai.js`: OpenAI provider implementation
- `server/llm/anthropic.js`: Anthropic provider implementation
- `server/llm/index.js`: Factory for creating LLM providers

### Tools

- `server/tools/base.js`: Base class for tools
- `server/tools/news.js`: News search tool
- `server/tools/newsRanker.js`: News ranking tool with duplicate detection
- `server/tools/calculator.js`: Calculator tool
- `server/tools/wikipedia.js`: Wikipedia search tool
- `server/tools/index.js`: Factory for creating tools

### Agents

- `server/agent/base.js`: Base class for agents
- `server/agent/forecast.js`: Forecast agent implementation
- `server/agent/smartForecast.js`: Advanced forecast agent with LLM-generated search queries and ranked results
- `server/agent/index.js`: Factory for creating agents

### API

- `server/api/forecast.js`: Forecast API endpoints
- `server/api/index.js`: Main API router

### Configuration

- `server/config/default.js`: Default configuration

### Entry Points

- `server/index.js`: Main server entry point
- `server/cli.js`: Command-line interface

## Usage

### Starting the Server

```bash
# Start the server
npm run start

# Start the development server
npm run dev
```

### Using the CLI

```bash
# Start the CLI
npm run cli

# Or directly
./server/cli.js
```

### CLI Commands

- `forecast <question>`: Make a forecast
- `forecast-news <question> [<start_date> <end_date>]`: Make a forecast with news search
  - If dates are omitted, defaults to 10 days ago until today
- `smart-forecast-news <question> [<start_date> <end_date>]`: Make a smart forecast with LLM-generated search queries and ranked results
  - If dates are omitted, defaults to 10 days ago until today
- `rank-news <question> <query> [<start_date> <end_date>] [--top_k <number>] [--no-duplicates]`: Rank news articles by relevance to a question
  - If dates are omitted, defaults to 10 days ago until today
  - Use `--top_k <number>` to specify the number of results to return
  - Use `--no-duplicates` to keep duplicate articles (by default, duplicates are removed)
- `help`: Show available commands
- `exit`: Exit the CLI

### API Endpoints

#### Basic Forecast

```
POST /api/forecast
```

Request body:
```json
{
  "query": "Will it rain tomorrow?"
}
```

Response:
```json
{
  "forecast": "Yes: 30%, No: 70%"
}
```

#### Forecast with News Search

```
POST /api/forecast/v2
```

Request body:
```json
{
  "query": "Will SpaceX launch a rocket this month?",
  "start_date": "2024-01-01", // Optional, defaults to 10 days ago
  "end_date": "2024-05-31"    // Optional, defaults to today
}
```

Response:
```json
{
  "forecast": "Yes: 80%, No: 20%",
  "search_result": {
    "results": [
      {
        "title": "SpaceX announces new launch date",
        "date": "2024-05-15T00:00:00.000Z",
        "content": "..."
      },
      ...
    ]
  }
}
```

#### Smart Forecast with News Ranking

```
POST /api/forecast/smart
```

Request body:
```json
{
  "query": "Will SpaceX launch a rocket this month?",
  "start_date": "2024-01-01", // Optional, defaults to 10 days ago
  "end_date": "2024-05-31"    // Optional, defaults to today
}
```

Response:
```json
{
  "forecast": "Yes: 80%, No: 20%",
  "search_query": "SpaceX rocket launch schedule",
  "search_result": {
    "results": [
      {
        "title": "SpaceX announces new launch date",
        "date": "2024-05-15T00:00:00.000Z",
        "content": "...",
        "relevance_score": 9.5
      },
      ...
    ]
  }
}
```

## Features

### News Ranker Tool

The news ranker tool ranks news articles based on their title's relevance to a given question using an LLM. It includes the following features:

- **LLM-based relevance scoring**: Uses an LLM to rate the relevance of article titles to a question on a scale of 0-10
- **Fallback to keyword matching**: If the LLM is unavailable, falls back to a simple keyword matching algorithm
- **Duplicate title detection and removal**: Detects and removes duplicate articles based on their titles (ignoring case and whitespace differences)
  - This feature can be disabled by setting `remove_duplicates: false` in the configuration
  - It can also be disabled via the CLI using the `--no-duplicates` flag
  - Or by setting the environment variable `NEWS_RANKER_REMOVE_DUPLICATES=false`

### Smart Forecast Agent

The smart forecast agent is an advanced version of the forecast agent that uses LLM-generated search queries and ranked news results to make more accurate forecasts. It includes the following features:

- **LLM-generated search queries**: Uses an LLM to generate effective search queries based on the forecasting question
- **News ranking**: Ranks news articles by relevance to the question
- **Duplicate removal**: Removes duplicate articles to ensure diverse results

## Extending the Server

### Adding a New LLM Provider

1. Create a new file in `server/llm/` that extends `BaseLLMProvider`
2. Implement the required methods
3. Register the provider in `server/llm/index.js`

### Adding a New Tool

1. Create a new file in `server/tools/` that extends `BaseTool`
2. Implement the required methods
3. Register the tool in `server/tools/index.js`

### Adding a New Agent

1. Create a new file in `server/agent/` that extends `BaseAgent`
2. Implement the required methods
3. Register the agent in `server/agent/index.js`
4. Create API endpoints in `server/api/`
5. Update the server and CLI to use the new agent
