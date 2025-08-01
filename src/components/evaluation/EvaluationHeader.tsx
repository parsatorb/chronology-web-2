import { FC, ChangeEvent, useState } from "react";
import { Link } from "react-router-dom";
import { Home } from "lucide-react";
import { useTRPC } from "@/utils/trpc";
import { useQuery } from "@tanstack/react-query";

interface EvaluationHeaderProps {
  value: [Date, Date];
  onChange: (range: [Date, Date]) => void;
  metricType?: string;
  onMetricChange?: (metric: string) => void;
  page?: string;
  onPageChange?: (page: string) => void;
  availablePages?: string[];
}

const EvaluationHeader: FC<EvaluationHeaderProps> = ({
  value,
  onChange,
  metricType,
  onMetricChange,
  page,
  onPageChange,
  availablePages,
}) => {
  const trpc = useTRPC();
  const { data: metrics } = useQuery(trpc.evaluation.getAvailableMetricTypes.queryOptions());

  const [start, end] = value;

  const handleStartChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newStart = new Date(e.target.value);
    onChange([newStart, end]);
  };

  const handleEndChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newEnd = new Date(e.target.value);
    onChange([start, newEnd]);
  };

  const handleMetricChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const m = e.target.value;
    onMetricChange?.(m);
  };

  const formatDate = (d: Date) => d.toISOString().split("T")[0];

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-background border-b">
      <div className="flex items-center space-x-4">
        <Link to="/" className="text-primary hover:underline pr-9">
          <Home className="h-5 w-5" />
        </Link>
        <div>
          <label htmlFor="start-date" className="sr-only">
            Start date
          </label>
          <input
            id="start-date"
            type="date"
            value={formatDate(start)}
            max={formatDate(end)}
            onChange={handleStartChange}
            className="border border-border rounded px-2 py-1 bg-input text-foreground"
          />
        </div>
        <div>
          <label htmlFor="end-date" className="sr-only">
            End date
          </label>
          <input
            id="end-date"
            type="date"
            value={formatDate(end)}
            min={formatDate(start)}
            onChange={handleEndChange}
            className="border border-border rounded px-2 py-1 bg-input text-foreground"
          />
        </div>
      </div>
      <div className="flex items-center space-x-4">
        {availablePages && (
          <div className="flex items-center space-x-2">
            <label htmlFor="page-select" className="text-sm font-medium text-muted-foreground">
              Page:
            </label>
            <select
              id="page-select"
              value={page}
              onChange={(e) => onPageChange?.(e.target.value)}
              className="border border-border rounded px-2 py-1 bg-muted text-muted-foreground"
            >
              {availablePages.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex items-center space-x-2">
          <label htmlFor="metric-select" className="text-sm font-medium text-muted-foreground">
            Metric:
          </label>
          <select
            id="metric-select"
            value={metricType}
            onChange={handleMetricChange}
            className="border border-border rounded px-2 py-1 bg-muted text-muted-foreground"
          >
            {metrics?.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
};

export default EvaluationHeader;
