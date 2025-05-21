// A panel that shows a chart with data points and can click into articles.
import { Widget } from './Widget';

export class ChartWidget extends Widget {
  constructor(id, x, y, width, height, zIndex, query = '') {
    super(id, x, y, width, height, zIndex, query);
    this.chartData = null;
    this.articles = null;
    this.startDate = null;
    this.endDate = null;
    this.dayInterval = 1;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      chartData: this.chartData,
      articles: this.articles,
      startDate: this.startDate,
      endDate: this.endDate,
      dayInterval: this.dayInterval
    };
  }

  // Chart-specific methods can be added here
  generateChartData() {
    try {
      // Logic to generate chart data that was previously in Dashboard.vue
      // Generate dates and data points based on the interval
      const startDate = new Date(this.startDate);
      const endDate = new Date(this.endDate);
      const interval = parseInt(this.dayInterval, 10) || 1;
      const msPerDay = 86400000;

      // Calculate number of days between dates
      const daysDifference = Math.floor((endDate - startDate) / msPerDay) + 1;
      const totalPoints = Math.ceil(daysDifference / interval);

      const labels = [];
      const data = [];
      const articles = []; // Array to store article titles for each data point

      // Sample article titles based on the search query
      const articleTitles = [
        `New research on ${this.query} published`,
        `Understanding ${this.query}: A comprehensive guide`,
        `${this.query} - Historical perspective`,
        `Trends in ${this.query} analysis`,
        `${this.query}: Future predictions`,
        `How ${this.query} impacts modern science`,
        `Critical analysis of ${this.query}`,
        `${this.query} in context: A case study`,
        `Revolutionary approach to ${this.query}`,
        `${this.query} explained simply`
      ];

      // Generate data for each date point
      let currentDate = new Date(startDate);
      let value = Math.random() * 0.5; // Starting value

      for (let i = 0; i < totalPoints; i++) {
        // Format date for label
        const month = currentDate.toLocaleString('default', { month: 'short' });
        const day = currentDate.getDate();
        labels.push(`${month} ${day}`);

        // Generate data point
        value += (Math.random() - 0.5) * 0.1;
        value = Math.max(0, Math.min(1, value));
        data.push(value);

        // Generate random number of articles (1-5) for this data point
        const articleCount = Math.floor(Math.random() * 5) + 1;
        const dataPointArticles = [];

        // Select random article titles from the list
        for (let j = 0; j < articleCount; j++) {
          const randomIndex = Math.floor(Math.random() * articleTitles.length);
          dataPointArticles.push(articleTitles[randomIndex]);
        }

        articles.push(dataPointArticles);

        // Add days based on interval
        currentDate.setDate(currentDate.getDate() + interval);
      }

      // Create chart data object
      this.chartData = {
        labels: labels,
        datasets: [{
          label: this.query,
          data: data,
          backgroundColor: 'rgba(0, 0, 0, 0)',
          borderWidth: 1,
        }],
        articles: articles // Add articles directly to chartData for serialization
      };

    } catch (error) {
      console.error("Error creating chart data:", error);
      // Fallback data
      this.chartData = {
        labels: ['Jan 1', 'Jan 2', 'Jan 3', 'Jan 4', 'Jan 5'],
        datasets: [{
          label: this.query,
          data: [0.5, 0.6, 0.4, 0.7, 0.5],
          backgroundColor: 'rgba(0, 0, 0, 0)',
          borderWidth: 1
        }],
        articles: [
          [`Article about ${this.query} on Jan 1`],
          [`Article about ${this.query} on Jan 2`],
          [`Article about ${this.query} on Jan 3`],
          [`Article about ${this.query} on Jan 4`],
          [`Article about ${this.query} on Jan 5`]
        ]
      };
    }
  }
}
