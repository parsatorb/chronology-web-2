# Evaluation Service Documentation

## Overview

The evaluation service provides comprehensive performance metrics for forecasting agents, running multiple times daily to track prediction accuracy and profitability.

## Architecture

### Core Components

1. **Evaluation Service** (`server/services/evaluation/`)
   - `index.ts`: Main service with `evaluateTask()` and `evaluateAgent()` functions
   - `runner.ts`: CLI script for cron execution
   - `metrics/`: Individual metric implementations

2. **Metrics Implemented**
   - **Brier Score**: Mean squared difference between predictions and outcomes (lower is better)
   - **ECE Score**: Expected Calibration Error measuring prediction confidence vs accuracy (lower is better)
   - **Betting Profit**: Simulated trading profit based on prediction confidence vs market prices (higher is better)
   - **Accuracy**: Simple percentage of correct predictions above threshold (higher is better)

3. **API Endpoints** (`server/api/evaluation.ts`)
   - `getTaskEvaluations`: Compute fresh evaluations for a task
   - `getAgentEvaluations`: Aggregate daily metrics for an agent
   - `getTaskEvaluationHistory`: Historical evaluations from database
   - `getAgentEvaluationHistory`: All evaluations for an agent across tasks

4. **UI Components** (`src/components/evaluation/`)
   - `AgentEvaluationView`: Charts and metrics for agent performance
   - `TaskEvaluationView`: Individual task evaluation display

## Usage

### Running Evaluations

#### Manual Execution
```bash
npm run eval:run
```

#### Cron Setup
Add to your system crontab:
```bash
# Run evaluations 3 times daily
0 4 * * * cd /path/to/chronology-web && npm run eval:run
0 12 * * * cd /path/to/chronology-web && npm run eval:run  
0 20 * * * cd /path/to/chronology-web && npm run eval:run
```

### API Usage

#### Get Agent Performance
```typescript
const evaluations = await trpc.evaluation.getAgentEvaluations.query({
  agentId: "agent-uuid",
  dateRange: {
    from: "2024-01-01T00:00:00Z",
    to: "2024-12-31T23:59:59Z"
  }
});
```

#### Get Task Evaluations
```typescript
const evaluations = await trpc.evaluation.getTaskEvaluations.query({
  taskId: "task-uuid",
  dateRange: {
    from: "2024-01-01T00:00:00Z", 
    to: "2024-12-31T23:59:59Z"
  }
});
```

## Metrics Details

### Brier Score
- **Formula**: `mean((prediction - outcome)^2)`
- **Range**: 0 to 1 (0 = perfect, 0.25 = random guessing, 1 = worst possible)
- **Use Case**: Overall prediction accuracy measurement

### ECE Score (Expected Calibration Error)
- **Formula**: `Σ (b_i * |p_i - c_i|)` where:
  - `b_i` = fraction of samples in confidence bin i
  - `p_i` = average predicted probability in bin i  
  - `c_i` = average accuracy in bin i
- **Range**: 0 to 1 (0 = perfectly calibrated)
- **Use Case**: Measures how well prediction confidence matches actual accuracy

### Betting Profit
- **Strategy**: Bet when prediction exceeds market price by threshold (default 5%)
- **Parameters**: 
  - `threshold`: 0.05 (5% confidence above market)
  - `budget`: 1000 (total budget)
  - `betSize`: 10 (fixed bet size)
- **Use Case**: Simulates real trading performance

### Accuracy
- **Formula**: `correct_predictions / total_predictions` (above confidence threshold)
- **Parameters**: `threshold`: 0.5 (minimum confidence to count prediction)
- **Use Case**: Simple percentage of correct binary predictions

## Data Flow

1. **Cron Trigger**: OS crontab runs `npm run eval:run`
2. **Task Processing**: Runner fetches all tasks and processes each one
3. **Metric Calculation**: For each task:
   - Fetch forecasts and historical market prices
   - Calculate all 4 metrics using respective algorithms
   - Store results in `Eval` table
4. **Agent Aggregation**: UI queries aggregate task-level metrics by agent and date
5. **Display**: Charts and tables show performance over time

## Database Schema

### Eval Table (existing)
```prisma
model Eval {
  id         String @id @default(uuid())
  metricType String  // "brier", "ece", "betting", "accuracy"
  score      Float   // computed metric value
  filters    Json?   // date ranges, parameters used
  taskId     String? // links to specific task
  task       Task?   @relation(fields: [taskId], references: [id])
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
}
```

## Configuration

### Betting Parameters
Modify in `server/services/evaluation/index.ts`:
```typescript
const bettingResult = bettingProfit(forecasts, prices, {
  threshold: 0.05, // 5% threshold above market
  budget: 1000,    // total budget
  betSize: 10,     // size per bet
});
```

### ECE Bins
Modify in `server/services/evaluation/metrics/ece.ts`:
```typescript
export function eceScore(
  forecasts: Forecast[],
  prices: HistoricalPrice[],
  numBins: number = 10  // adjust number of calibration bins
)
```

## Troubleshooting

### Common Issues

1. **No evaluations generated**: Check that tasks have both forecasts and historical market data
2. **TypeScript errors**: Ensure all metric modules export correctly
3. **Cron not running**: Verify crontab syntax and file permissions
4. **Database errors**: Check Prisma client connection and schema

### Debugging

Enable detailed logging in runner:
```typescript
// In runner.ts
console.log(`Processing task ${id} with ${forecasts.length} forecasts`);
```

Check evaluation results:
```bash
# View recent evaluations
npx prisma studio
# Navigate to Eval table
```

## Future Enhancements

1. **Additional Metrics**: Implement ranking-based metrics, profit curves
2. **Real-time Updates**: WebSocket integration for live metric updates  
3. **Comparative Analysis**: Multi-agent performance comparisons
4. **Alert System**: Notifications for performance degradation
5. **Export Features**: CSV/PDF reports for stakeholders
