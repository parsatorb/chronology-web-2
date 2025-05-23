// General widget factory for different typpes of widgets.
import { ChartWidget } from './ChartWidget';
import { ArticleWidget } from './ArticleWidget';
import { ArticleSummaryWidget } from './ArticleSummaryWidget';

export class WidgetFactory {
  static fromJSON(data) {
    if (!data) return null;

    switch (data.type) {
      case 'ChartWidget':
        // eslint-disable-next-line no-case-declarations
        const chartWidget = new ChartWidget(
          data.id, data.x, data.y, data.width, data.height, data.zIndex, data.question
        );
        chartWidget.articles = data.articles;
        chartWidget.chartData = data.chartData;
        chartWidget.startDate = data.startDate;
        chartWidget.endDate = data.endDate;
        chartWidget.dayInterval = data.dayInterval || 1;
        return chartWidget;

      case 'ArticleWidget':
        return new ArticleWidget(
          data.id, data.x, data.y, data.width, data.height, data.zIndex,
          data.question, data.sourceDataPoint, data.sourceValue, data.articles, data.parentId
        );

      case 'ArticleSummaryWidget':
        return new ArticleSummaryWidget(
          data.id, data.x, data.y, data.width, data.height, data.zIndex,
          data.question, data.article, data.parentId
        );

      // TODO: delete the legacy format.
      default:
        // For backward compatibility with old widget format
        if (data.isArticleWidget) {
          return new ArticleWidget(
            data.id, data.x, data.y, data.width, data.height, data.zIndex,
            data.question, data.sourceDataPoint, data.sourceValue, data.articles, data.parentId
          );
        } else {
          const legacyWidget = new ChartWidget(
            data.id, data.x, data.y, data.width, data.height, data.zIndex, data.question
          );
          legacyWidget.chartData = data.chartData;
          legacyWidget.startDate = data.startDate;
          legacyWidget.endDate = data.endDate;
          legacyWidget.dayInterval = data.dayInterval || 1;
          return legacyWidget;
        }
    }
  }
}