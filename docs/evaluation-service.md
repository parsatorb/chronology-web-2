# Evaluation Service

The evaluation service is a core component of the application responsible for managing and analyzing the performance of forecasting agents. It encompasses three main functionalities: populating historical market data, generating forecasts, and evaluating these forecasts against real-world outcomes using various metrics.

## Key Components and Functionalities:

1.  **Historical Price Population (`server/services/evaluation/populate.ts`)**:
    *   The `populateHistoricalPrices` function fetches market data and historical price information from external sources (specifically Polymarket).
    *   It stores this data in the application's database, populating the `HistoricalMarket`, `MarketToken`, and `HistoricalPrice` tables.
    *   This ensures that the system has a robust dataset of ground truth prices against which forecasts can be evaluated.

2.  **Forecast Generation (`server/services/evaluation/index.ts`)**:
    *   The `generateForecastsForTask` function is responsible for creating new forecast entries for active tasks.
    *   It operates based on a task's `fidelity` parameter, which defines the time interval (in minutes) at which new forecasts should be generated.
    *   If the time elapsed since the last forecast exceeds the task's fidelity, new forecast entries are created. These forecasts initially have a placeholder prediction value (-1) and are expected to be updated by actual forecasting logic.
    *   This will only create new forecasts if there is existing forecasts. It will not kick-off a new set of

3.  **Forecast Evaluation (`server/services/evaluation/evaluate.ts` and `server/services/evaluation/align.ts`)**:
    *   The `evaluateTask` function takes a specific task and its associated forecasts, then compares them against the historical market prices.
    *   It uses the `alignData` function to synchronize forecasts with historical prices based on a specified granularity (currently 'daily').
    *   The aligned data is then passed to a set of predefined metrics (e.g., `AbsoluteDifference` from `server/services/evaluation/metrics/difference.ts`) to calculate a score.
    *   The calculated evaluation scores are stored in the `Eval` table, along with details like the metric type, start/end dates, and parameters.
    *   The service ensures that evaluations are not duplicated for existing task-metric-date range combinations.

4.  **Orchestration (`server/services/evaluation/index.ts`)**:
    *   The `runEvaluationService` function serves as the main entry point for the evaluation process.
    *   It fetches all active tasks that are linked to a historical market.
    *   For each task, it sequentially calls `generateForecastsForTask` to ensure forecasts are up-to-date and then `createEvaluationsForTask` to generate evaluations for any days with forecasts but no existing evaluations.

5.  **API Endpoints (`server/api/evaluation.ts`)**:
    *   The `evaluationRouter` defines tRPC procedures that allow the frontend to query and display evaluation results.
    *   **`getTaskEvaluations`**: Retrieves all evaluations for a specific task, optionally filtered by a date range.
    *   **`getAgentEvaluations`**: Provides aggregated evaluation data for a given agent, summarizing scores across its tasks.
    *   **`getAgentEvaluationHistory`**: Fetches a detailed history of evaluations for a specific agent, allowing for filtering by metric type and date range.
    *   **`getMultiAgentEvaluations`**: Calculates and returns aggregated statistics (average score, standard deviation, time series data) for multiple agents based on a selected metric type. This is crucial for comparing agent performance.
    *   **`getSummaryMetrics`**: Offers a high-level summary of agent performance, identifying the best and worst performing agents and the overall average score for a given metric.
    *   **`getAvailableMetricTypes`**: Lists all distinct metric types that have been recorded in the evaluations, enabling dynamic selection in the UI.

In summary, the evaluation service provides a comprehensive framework for managing historical market data, generating new forecasts, evaluating agent performance against real outcomes, and exposing this data through a robust API for analysis and visualization.
