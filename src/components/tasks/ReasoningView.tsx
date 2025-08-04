import { useAppSelector } from '@/hooks/redux';

export function ReasoningView() {
  const { hoveredArticles, hoveredChartValues } = useAppSelector((state) => state.ui);

  if (!hoveredChartValues) {
    return (
      <div className="mt-12 p-4 border border-muted rounded-md bg-card text-muted-foreground">
        Hover over the chart to see supporting articles and data.
      </div>
    );
  }

  return (
    <div className="mt-12 p-4 border border-muted rounded-md bg-card">
      <div className="grid grid-cols-3 gap-2 text-sm mb-2">
        <div>
          <p className="text-muted-foreground">Date:</p>
          <p className="font-medium">{hoveredChartValues.date}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Agent Forecast:</p>
          <p className="font-medium">
            {hoveredChartValues.forecastValue !== undefined
              ? `$${hoveredChartValues.forecastValue.toFixed(2)}`
              : 'N/A'}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Historical Price:</p>
          <p className="font-medium">
            {hoveredChartValues.historicalPrice !== undefined
              ? `$${hoveredChartValues.historicalPrice.toFixed(2)}`
              : 'N/A'}
          </p>
        </div>
      </div>
      {hoveredArticles.length > 0 && (
        <>
        <h4 className="font-semibold mb-3 text-md text-card-foreground">
          Supporting Articles
        </h4>
        <ul className="space-y-2">
          {hoveredArticles.map((article, index) => (
            <li key={article.dataItemId || index} className="text-sm">
              <a
                href={article.dataItem?.url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline break-words"
              >
                {article.dataItem?.title || 'No Title Available'}
              </a>
              {(article.relevanceScore !== undefined && article.relevanceScore !== null) && (
                <span className="ml-2 text-xs text-muted-foreground">(Score: {article.relevanceScore.toFixed(2)})</span>
              )}
              {(article.dataItem?.source || article.dataItem?.url) && (
                <span className="ml-2 text-xs text-muted-foreground">[{article.dataItem.source || (typeof article.dataItem.url === 'string' && article.dataItem.url ? new URL(article.dataItem.url).hostname.replace('www.', '') : '')}]</span>
              )}
            </li>
          ))}
        </ul>
        </>
      )}
    </div>
  );
}
