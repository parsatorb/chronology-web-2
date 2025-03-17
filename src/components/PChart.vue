<template>
  <div class="chart-container" :class="{ 'dark-mode': darkMode }">
    <!-- Key binding forces re-rendering when dark mode changes -->
    <canvas ref="canvas" :key="`chart-${darkMode}`"></canvas>
  </div>
</template>

<script>
import { Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip } from 'chart.js';

// Register the required Chart.js components
Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip);

export default {
  props: {
    chartData: {
      type: Object,
      required: true
    },
    darkMode: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      chart: null,
      articles: null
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
    // getChartOptions() {

    //   const computedStyle = getComputedStyle(document.documentElement);
    //   const baseFontSize = parseFloat(computedStyle.getPropertyValue('--base-font-size'));
    //   try {
    //     return {
    //       responsive: true,
    //       maintainAspectRatio: false,
    //       animation: false,
    //       elements: {
    //         line: {
    //           tension: 0,
    //           borderWidth: 1
    //         },
    //         point: {
    //           radius: 2,
    //           hitRadius: 5
    //         }
    //       },
    //       scales: {
    //         y: {
    //           beginAtZero: true,
    //           grid: {
    //             color: this.chartColors.grid,
    //             borderDash: [2, 2]
    //           },
    //           ticks: {
    //             color: this.chartColors.text,
    //             font: {
    //               family: this.fontFamily,
    //               size: Math.round(.75 * baseFontSize * 16)
    //             }
    //           }
    //         },
    //         x: {
    //           grid: {
    //             color: this.chartColors.grid,
    //             borderDash: [2, 2]
    //           },
    //           ticks: {
    //             color: this.chartColors.text,
    //             font: {
    //               family: this.fontFamily,
    //               size: Math.round(.75 * baseFontSize * 16)
    //             },
    //           }
    //         }
    //       },
    //       plugins: {
    //         legend: {
    //           display: false
    //         },
    //         tooltip: {
    //           backgroundColor: this.chartColors.background,
    //           titleColor: this.chartColors.text,
    //           bodyColor: this.chartColors.text,
    //           borderColor: this.chartColors.grid,
    //           borderWidth: 1,
    //           cornerRadius: 0,
    //           titleFont: {
    //             family: this.fontFamily,
    //             size: Math.round(.75 * baseFontSize * 16)
    //           },
    //           bodyFont: {
    //             family: this.fontFamily,
    //             size: Math.round(.75 * baseFontSize * 16)
    //           },
    //         }

    //       }
    //     };
    //   } catch (err) {
    //     console.error('Error generating chart options:', err);
    //     return {
    //       responsive: true,
    //       maintainAspectRatio: false,
    //       plugins: { legend: { display: false } }
    //     };
    //   }
    // },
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

    // createArticles(){
    //   if (!this.chartData || !this.chartData.labels) return [];
      
    //   // var all_articles = [];
    //   // Create dummy articles for each data point
    //   const dummyArticleTitles = [
    //     "Understanding trends in historical context",
    //     "Analytical overview of monthly patterns",
    //     "Comparative study of data variations",
    //     "Deep dive into statistical anomalies",
    //     "Research findings on cyclical patterns",
    //     "Key insights from longitudinal analysis",
    //     "Exploring causality in data fluctuations",
    //     "Expert interpretation of significant shifts"
    //   ];
      
    //   // Create an array of article arrays (one array per data point)
    //   return this.chartData.labels.map(() => {
    //     const articleCount = Math.floor(Math.random() * 3) + 2; // 2-4 articles
    //     const articles = [];
        
    //     // Select random article titles for this data point
    //     for (let j = 0; j < articleCount; j++) {
    //       const randomIndex = Math.floor(Math.random() * dummyArticleTitles.length);
    //       articles.push(dummyArticleTitles[randomIndex]);
    //     }
        
    //     return articles;
    //   });
    // },
      
    createChart() {
      try {
        const canvas = this.$refs.canvas;
        if (!canvas) return;
        
        if (!this.chartData || !this.chartData.datasets) return;
        
        console.log("Creating chart with colors:", this.chartColors);
        
        // Make a deep copy of chart data
        const chartData = JSON.parse(JSON.stringify(this.chartData));
        
        // Create dummy articles 
        // let all_articles = chartData.articles;
        if (!chartData.articles){
          chartData.articles = this.chartData.labels.map(() => {[]});
          // Also ensure the prop is updated for parent components
          // Use Vue.set or this.$set to ensure reactivity
          this.$emit('update:chartData', {
            ...this.chartData,
            articles: chartData.articles
          });
        }
        
        // Attach articles to the dataset
        if (chartData.datasets && chartData.datasets.length > 0) {
          // const dataset = chartData.datasets[0];
          for(const dataset of chartData.datasets){
            // dataset.articles = all_articles;
            // Apply chart colors
            dataset.borderColor = this.chartColors.line;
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
            const articles = chartData.articles[dataIndex] || [];
                    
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
              articles,
              label: chartData.datasets[0].label,
              x: x,
              y: y
            });
          }
        };
        // Clean up any existing chart
        if (this.chart) {
          this.chart.destroy();
        }
    
        this.chart = new Chart(ctx, {
          type: 'line',
          data: chartData,
          options: options
        });
      } catch (err) {
        console.error('Error creating chart:', err);
      }
    },
    
    updateChart() {
      try {
        if (!this.chart) {
          this.createChart();
          return;
        }
        
        if (!this.chart.data || !this.chart.data.datasets) return;
        
        console.log("Updating chart colors for dark mode:", this.darkMode);
        console.log("Using colors:", this.chartColors);
        
        // Update datasets with correct colors
        for (const dataset of this.chart.data.datasets) {
          dataset.borderColor = this.chartColors.line;
          dataset.pointBackgroundColor = this.chartColors.line;
        }
        
        // Update chart options
        this.chart.options = this.getChartOptions();
        this.chart.update('none'); // Update without animation
      } catch (err) {
        console.error('Error updating chart:', err);
      }
    },
    
    // Complete chart recreation - use for theme changes
    recreateChart() {
      console.log("Recreating chart with new colors:", this.chartColors);
      
      if (this.chart) {
        this.chart.destroy();
        this.chart = null;
      }
      
      this.$nextTick(() => {
        this.createChart();
      });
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