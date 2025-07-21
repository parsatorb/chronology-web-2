import React, { useState } from 'react';
import AgentsListPage from '../evaluation/AgentsList';
import AgentDetailPage from '../evaluation/AgentDetail';
import SummaryPage from '../evaluation/SummaryPage';
import MultiAgentComparisonPage from '../evaluation/MultiAgentComparison';
import EvaluationHeader from '../evaluation/EvaluationHeader';

// Define pages and their corresponding components
const pages = (props: any) => ({
  'Multi-Agent Comparison': <MultiAgentComparisonPage {...props} />,
  'Agent Detail': <AgentDetailPage {...props} />,
  'Agents List': <AgentsListPage {...props} />,
  'Summary': <SummaryPage {...props} />,
});

export const pageNames = [
  'Multi-Agent Comparison',
  'Agent Detail',
  'Agents List',
  'Summary',
];

export const AdminView: React.FC = () => {
  const [activePage, setActivePage] = useState(pageNames[0]);
  const [range, setRange] = useState<[Date, Date]>([
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    new Date(),
  ]);
  const [metricType, setMetricType] = useState<string>("Brier Score");

  const pageProps = {
    range,
    onRangeChange: setRange,
    metricType,
    onMetricChange: setMetricType,
  };

  const renderedPages = pages(pageProps);

  return (
    <div className="flex flex-col h-screen">
      <EvaluationHeader
        value={range}
        onChange={setRange}
        metricType={metricType}
        onMetricChange={setMetricType}
        page={activePage}
        onPageChange={setActivePage}
        availablePages={pageNames}
      />
      <div className="flex-1 overflow-auto">
        {renderedPages[activePage as keyof typeof renderedPages]}
      </div>
    </div>
  );
};
