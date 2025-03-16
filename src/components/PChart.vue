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
      chart: null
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
    getChartOptions() {

      const computedStyle = getComputedStyle(document.documentElement);
      const baseFontSize = parseFloat(computedStyle.getPropertyValue('--base-font-size'));
      try {
        return {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          elements: {
            line: {
              tension: 0,
              borderWidth: 1
            },
            point: {
              radius: 2,
              hitRadius: 5
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: {
                color: this.chartColors.grid,
                borderDash: [2, 2]
              },
              ticks: {
                color: this.chartColors.text,
                font: {
                  family: this.fontFamily,
                  size: Math.round(.75 * baseFontSize * 16)
                }
              }
            },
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
            }
          },
          plugins: {
            legend: {
              display: false
            },
            tooltip: {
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
          plugins: { legend: { display: false } }
        };
      }
    },
    
    createChart() {
      try {
        const canvas = this.$refs.canvas;
        if (!canvas) return;
        
        if (!this.chartData || !this.chartData.datasets) return;
        
        console.log("Creating chart with colors:", this.chartColors);
        
        // Make a deep copy of chart data
        const chartData = JSON.parse(JSON.stringify(this.chartData));
        
        // Set colors on the datasets
        for (const dataset of chartData.datasets) {
          dataset.borderColor = this.chartColors.line;
          dataset.pointBackgroundColor = this.chartColors.line;
        }
        
        const ctx = canvas.getContext('2d');
        this.chart = new Chart(ctx, {
          type: 'line',
          data: chartData,
          options: this.getChartOptions()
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
}

/* Add a class that can be used for styling based on dark mode */
.chart-container.dark-mode {
  filter: none; /* Remove any filters that might interfere */
}
</style>