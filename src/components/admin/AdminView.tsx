import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AgentsListPage from '../evaluation/AgentsList';
import AgentDetailPage from '../evaluation/AgentDetail';
import SummaryPage from '../evaluation/SummaryPage';
import MultiAgentComparisonPage from '../evaluation/MultiAgentComparison';
import EvaluationHeader from '../evaluation/EvaluationHeader';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import {
  setActivePage,
  setMetricType,
  setRange,
} from '@/store/features/admin/adminUiSlice';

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
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const { activePage, range: rangeISO, metricType } = useAppSelector(
    (state) => state.adminUi,
  );

  const range: [Date, Date] = [
    new Date(rangeISO[0]),
    new Date(rangeISO[1]),
  ];

  const handleAgentClick = (agentId: string) => {
    navigate(`/admin/agent/${agentId}`);
  };

  const handleTaskClick = (taskId: string) => {
    navigate(`/admin/task/${taskId}`);
  };

  const onRangeChange = (newRange: [Date, Date]) => {
    dispatch(setRange(newRange));
  };

  const onMetricChange = (newMetric: string) => {
    dispatch(setMetricType(newMetric));
  };

  const onPageChange = (newPage: string) => {
    dispatch(setActivePage(newPage));
  };

  const pageProps = {
    range,
    onRangeChange,
    metricType,
    onMetricChange,
    onAgentClick: handleAgentClick,
    onTaskClick: handleTaskClick,
  };

  const renderedPages = pages(pageProps);

  return (
    <div className="flex flex-col h-screen">
      <EvaluationHeader
        value={range}
        onChange={onRangeChange}
        metricType={metricType}
        onMetricChange={onMetricChange}
        page={activePage}
        onPageChange={onPageChange}
        availablePages={pageNames}
      />
      <div className="flex-1 overflow-auto">
        {renderedPages[activePage as keyof typeof renderedPages]}
      </div>
    </div>
  );
};
