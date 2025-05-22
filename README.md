# Chronology Web

[![Tests](https://github.com/username/chronology-web/actions/workflows/test.yml/badge.svg)](https://github.com/username/chronology-web/actions/workflows/test.yml)
[![codecov](https://codecov.io/gh/username/chronology-web/branch/main/graph/badge.svg)](https://codecov.io/gh/username/chronology-web)

A Vue 3 application with an LLM agent server for forecasting and news analysis.

## Features

- **Vue 3 Frontend**: Modern, responsive dashboard for visualizing forecasts and news
- **LLM Agent Server**: Backend server with modular architecture for LLM-powered agents
- **Multiple LLM Providers**: Support for OpenAI and Anthropic LLM providers
- **News Search and Ranking**: Search and rank news articles by relevance to a question
- **Duplicate Title Detection**: Automatically detect and remove duplicate news articles
- **Smart Forecasting**: Generate forecasts based on relevant news articles
- **CLI Interface**: Command-line interface for interacting with the agents

For more detailed information about the server, see the [Server README](server/README.md).

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Customize configuration

See [Vite Configuration Reference](https://vitejs.dev/config/).

## Project Setup

```sh
npm install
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
