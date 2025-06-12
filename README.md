# Chronology Web

[![Tests](../../actions/workflows/test.yml/badge.svg)](../../actions/workflows/test.yml)

A React application with an LLM agent server for forecasting and news analysis.

## Features

- **React Frontend**: Modern, responsive dashboard for visualizing forecasts and news
- **LLM Agent Server**: Backend server with modular architecture for LLM-powered agents
- **Multiple LLM Providers**: Support for OpenAI and Anthropic LLM providers
- **News Search and Ranking**: Search and rank news articles by relevance to a question
- **Duplicate Title Detection**: Automatically detect and remove duplicate news articles
- **Smart Forecasting**: Generate forecasts based on relevant news articles
- **CLI Interface**: Command-line interface for interacting with the agents

For more detailed information about the server, see the [Server README](server/README.md).

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/)

## Customize configuration

See [Vite Configuration Reference](https://vitejs.dev/config/).

## Project Setup

- Ensure you have node version `v22.14.0` installed. I recommend using `nvm`

```sh
npm install
cp .env.sample .env # then configure as required
`npx prisma format`
`npx prisma db push`
`npx prisma generate client`
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```

### Run Tests

```sh
npm test
```

This will run the Jest test suite and generate coverage reports.
