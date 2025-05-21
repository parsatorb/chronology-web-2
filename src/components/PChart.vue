<template>
  <div class="chart-container" :class="{ 'dark-mode': darkMode }">
    <!-- Key binding forces re-rendering when dark mode changes -->
    <canvas ref="canvas" :key="`chart-${darkMode}`"></canvas>
  </div>
</template>

<script>
import { Chart, 
  LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip,
  Filler} from 'chart.js';

// Register the required Chart.js components
Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Filler);

export default {
  props: {
    chartData: {
      type: Object,
      required: true
    },
    articles: {
      type: Array,
      retuired: true
    },
    darkMode: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      chart: null,
      updateInProgress: false, // Flag to prevent multiple updates
      chartId: `chart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` // Unique ID for this chart instance
    };
  },
  computed: {
    // Get colors using proper getComputedStyle to read CSS variables
    chartColors() {
      const root = document.documentElement;
      const computedStyle = getComputedStyle(root);
      
      if (this.darkMode) {
        return {
          text: computedStyle.getPropertyValue('--dark-text-color').trim(),
          grid: computedStyle.getPropertyValue('--dark-grid-color').trim(),
          line: computedStyle.getPropertyValue('--dark-line-color').trim(),
          background: computedStyle.getPropertyValue('--dark-primary-bg').trim()
        };
      } else {
        return {
          text: computedStyle.getPropertyValue('--text-color').trim(),
          grid: computedStyle.getPropertyValue('--grid-color').trim(),
          line: computedStyle.getPropertyValue('--line-color').trim(),
          background: computedStyle.getPropertyValue('--primary-bg').trim()
        };
      }
    },
    fontFamily() {
      // Use CSS variable for font family
      const root = document.documentElement;
      const computedStyle = getComputedStyle(root);
      return computedStyle.getPropertyValue('--mono-font').trim() || 
        "'JetBrains Mono', 'IBM Plex Mono', monospace";
    }
  },
  mounted() {
    this.createChart();
  },
  watch: {
    chartData: {
      handler() {
        this.updateChart();
      },
      deep: true
    },
    // Explicitly watch darkMode changes with immediate effect
    darkMode: {
      handler(newVal) {
        console.log("Dark mode changed to:", newVal);
        // Force recreation of the chart when mode changes
        this.recreateChart();
      }
    }
  },
  beforeUnmount() {
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
  },
  methods: {

    // This is the safe method to update chart data
    safeUpdateChart() {
      // Store articles separately instead of on chart object
      // this.articles = this.chartData.articles ? 
      //   JSON.parse(JSON.stringify(this.chartData.articles)) : 
      //   null;
      
      // Destroy and recreate the chart instead of updating
      if (this.chart) {
        try {
          this.chart.destroy();
        } catch (err) {
          console.error('Error destroying chart:', err);
        }
        this.chart = null;
      }
      
      // Create fresh chart with new data after a short delay to ensure DOM is ready
      setTimeout(() => {
        this.$nextTick(() => {
          this.createChart();
        });
      }, 50); // Small delay to ensure proper cleanup
    },

    getChartOptions() {
      try {
        // Get base font size from CSS variable
        const baseFontSize = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--base-font-size')) || 1;

        return {
          responsive: true,
          maintainAspectRatio: false,
          animation: {
            duration: 0 // general animation time
          },
          hover: {
            mode: 'nearest',
            intersect: true
          },
          // Add this onHover function to change cursor style
          onHover: (event, elements) => {
            const canvas = this.$refs.canvas;
            if (!canvas) return;
            
            if (elements && elements.length > 0) {
              // Change cursor to pointer when hovering over elements
              canvas.style.cursor = 'pointer';
            } else {
              // Reset cursor to default when not hovering over elements
              canvas.style.cursor = 'default';
            }
          },
          scales: {
            x: {
              grid: {
                color: this.chartColors.grid,
                borderDash: [2, 2]
              },
              ticks: {
                color: this.chartColors.text,
                font: {
                  family: this.fontFamily,
                  size: Math.round(.75 * baseFontSize * 16)
                },
              }
            },
            y: {
              grid: {
                color: this.chartColors.grid,
                borderDash: [2, 2]
              },
              ticks: {
                color: this.chartColors.text,
                font: {
                  family: this.fontFamily,
                  size: Math.round(.75 * baseFontSize * 16)
                },
              }
            }
          },
          plugins: {
            legend: {
              display: true, // Show the legend
              labels: {
                color: this.chartColors.text,
                font: {
                  family: this.fontFamily,
                  size: Math.round(.75 * baseFontSize * 16)
                }
              }
            },

           tooltip: {
             enabled: false,
             backgroundColor: this.chartColors.background,
             titleColor: this.chartColors.text,
             bodyColor: this.chartColors.text,
             borderColor: this.chartColors.grid,
             borderWidth: 1,
             cornerRadius: 0,
             titleFont: {
               family: this.fontFamily,
               size: Math.round(.75 * baseFontSize * 16)
             },
             bodyFont: {
               family: this.fontFamily,
               size: Math.round(.75 * baseFontSize * 16)
             },
           }
          }
        };
      } catch (err) {
        console.error('Error generating chart options:', err);
        return {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: true } }
        };
      }
    },
      
    createChart() {
      try {
        const canvas = this.$refs.canvas;
        if (!canvas) {
          console.warn('Canvas element not found, aborting chart creation');
          return;
        }
        
        if (!this.chartData || !this.chartData.datasets) {
          console.warn('Chart data not available, aborting chart creation');
          return;
        }
        
        // Check if we already have a chart instance
        if (this.chart) {
          console.warn('Chart instance already exists, destroying old instance first');
          try {
            this.chart.destroy();
          } catch (err) {
            console.error('Error destroying existing chart:', err);
          }
          this.chart = null;
        }
        
        console.log(`Creating chart ${this.chartId} with colors:`, this.chartColors);
        
        // Make a deep copy of chart data
        const chartData = JSON.parse(JSON.stringify(this.chartData));
        let articles = this.articles;
        
        // Create dummy articles 
        // let all_articles = chartData.articles;
        if (!articles){
          articles = this.chartData.labels.map(() => {[]});
        }
        
        // Attach articles to the dataset
        if (chartData.datasets && chartData.datasets.length > 0) {
          // const dataset = chartData.datasets[0];
          for(const dataset of chartData.datasets){
            // dataset.articles = all_articles;
            // Apply chart colors
            if (dataset.label === 'mean') {
              dataset.borderColor = this.chartColors.line;
            } else {
              dataset.borderColor = this.chartColors.line + '48';
            }
            dataset.backgroundColor = this.chartColors.line+'18';
            // dataset.fill = true;
            dataset.pointBackgroundColor = this.chartColors.line;
            dataset.pointHoverBackgroundColor = this.chartColors.text;
            dataset.pointHoverBorderColor = this.chartColors.line;
            dataset.pointHoverRadius = 5;
            dataset.borderWidth = 1;
          }
        }

        const ctx = canvas.getContext('2d');
        // Add click handler options
        const options = this.getChartOptions();
        options.onClick = (event, elements) => {
          if (elements && elements.length > 0) {
            const dataIndex = elements[0].index;
            const dataPoint = chartData.labels[dataIndex];
            const value = chartData.datasets[0].data[dataIndex];
            const local_articles = articles[dataIndex] || [];
                    
            // Get click position coordinates
            // const rect = event.chart.canvas.getBoundingClientRect();
            // const x = event.native.clientX + rect.left;
            // const y = event.native.clientY + rect.top;
            const x = event.native.clientX;
            const y = event.native.clientY;
            // Emit event with all relevant data
            this.$emit('data-point-click', {
              dataIndex,
              dataPoint,
              value,
              articles: local_articles,
              label: chartData.datasets[0].label,
              x: x,
              y: y
            });
          }
        };
        // Clean up any existing chart instances on this canvas
        Chart.getChart(canvas)?.destroy();
    
        // Create new chart with unique ID
        this.chart = new Chart(ctx, {
          type: 'line',
          data: chartData,
          options: options
        });
      } catch (err) {
        console.error('Error creating chart:', err);
      }
    },
    
    // Replace your updateChart method with this one
    updateChart() {
      if (this.updateInProgress) {
        console.warn(`Update already in progress for chart ${this.chartId}, skipping`);
        return;
      }
      
      try {
        this.updateInProgress = true;
        console.log(`Updating chart ${this.chartId}`);
        // Use safeUpdateChart instead of recreateChart for better cleanup
        this.safeUpdateChart();
      } catch (err) {
        console.error(`Error in chart update for ${this.chartId}:`, err);
      } finally {
        // Set a timeout to reset the flag to prevent rapid consecutive updates
        setTimeout(() => {
          this.updateInProgress = false;
        }, 100);
      }
    },
    
    // Complete chart recreation - use for theme changes
    recreateChart() {
      console.log(`Recreating chart ${this.chartId} with new colors:`, this.chartColors);
      
      // First, ensure any existing chart is properly destroyed
      if (this.chart) {
        try {
          this.chart.destroy();
        } catch (err) {
          console.error(`Error destroying chart ${this.chartId}:`, err);
        }
        this.chart = null;
      }
      
      // Also check for any orphaned chart instances on this canvas
      const canvas = this.$refs.canvas;
      if (canvas) {
        Chart.getChart(canvas)?.destroy();
      }
      
      // Create a new chart after a short delay to ensure DOM is updated
      setTimeout(() => {
        this.$nextTick(() => {
          this.createChart();
        });
      }, 50);
    },
  }
};
</script>

<style scoped>

.chart-container {
  height: 100%;
  width: 100%;
  position: relative;
  font-family: var(--mono-font);
}

#chartjs-tooltip {
  background-color: var(--primary-bg, white);
  border: 1px solid var(--border-color, #ddd);
  padding: 10px;
  border-radius: 0;
  font-family: var(--mono-font);
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.1s;
  pointer-events: auto; /* Make tooltip interactive */
  z-index: 10000;
  max-width: 250px;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.15);
}

.dark-mode #chartjs-tooltip {
  background-color: var(--dark-secondary-bg, #1e1e1e);
  border-color: var(--dark-border-color, #444);
  color: var(--dark-text-color, white);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.4);
}

/* Add a class that can be used for styling based on dark mode */
.chart-container.dark-mode {
  filter: none; /* Remove any filters that might interfere */
}
</style>
