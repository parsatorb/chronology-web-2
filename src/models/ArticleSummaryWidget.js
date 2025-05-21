// A panel that shows article summary details.

import { Widget } from './Widget';

export class ArticleSummaryWidget extends Widget {
  constructor(id, x, y, width, height, zIndex, query = '', article, parentId) {
    super(id, x, y, width, height, zIndex, query);
    this.article = article;
    this.parentId = parentId; // Store the parent article widget ID
    this.isDraggable = false; // Prevent direct dragging
  }

  toJSON() {
    return {
      ...super.toJSON(),
      article: this.article,
      parentId: this.parentId,
      isDraggable: this.isDraggable
    };
  }
}