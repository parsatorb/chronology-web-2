// Base Widget class for common functionality
export class Widget {
  constructor(id, x, y, width, height, zIndex, question = '') {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.zIndex = zIndex;
    this.question = question;
    this.isEditing = false;
    this.isLoading = false;
    this.showSettings = false;
    this.isDraggable = true;
  }

  // Common methods that apply to all widgets
  toJSON() {
    return {
      id: this.id,
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      zIndex: this.zIndex,
      question: this.question,
      type: this.constructor.name
    };
  }
}