// A panel that shows a list of articles.

import { Widget } from './Widget';

export class ArticleWidget extends Widget {
  constructor(id, x, y, width, height, zIndex, question = '', sourceDataPoint, sourceValue, articles, parentId) {
    super(id, x, y, width, height, zIndex, question);
    this.sourceDataPoint = sourceDataPoint;
    this.sourceValue = sourceValue;
    this.articles = articles || [];
    this.parentId = parentId; // Store the parent chart widget ID
    this.isDraggable = false; // Prevent direct dragging
  }

  toJSON() {
    return {
      ...super.toJSON(),
      sourceDataPoint: this.sourceDataPoint,
      sourceValue: this.sourceValue,
      articles: this.articles,
      parentId: this.parentId,
      isDraggable: this.isDraggable
    };
  }
}