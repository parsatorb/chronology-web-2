<template>
  <div class="dashboard-container" :class="{'dark-mode': darkMode}">
    <div class="toolbar">
      <div class="button-group">
        <button 
          @click="addWidget" 
          class="add-button"
          title="New Chart"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>

        <!-- Reset button with trash icon -->
        <button 
          @click="clearStorage" 
          class="reset-button"
          title="Reset Dashboard"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            <line x1="10" y1="11" x2="10" y2="17"></line>
            <line x1="14" y1="11" x2="14" y2="17"></line>
          </svg>
        </button>
      </div>

      <div class="theme-toggle">
        <!-- Sun icon SVG - clickable -->
        <svg 
          class="toggle-icon" 
          :class="{'active': !darkMode}"
          @click="darkMode = false"
          xmlns="http://www.w3.org/2000/svg" 
          width="20" 
          height="20" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          stroke-width="2" 
          stroke-linecap="square" 
          stroke-linejoin="miter"
        >
          <circle cx="12" cy="12" r="5"></circle>
          <line x1="12" y1="1" x2="12" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="23"></line>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
          <line x1="1" y1="12" x2="3" y2="12"></line>
          <line x1="21" y1="12" x2="23" y2="12"></line>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
        </svg>
        <label class="square-switch">
          <input type="checkbox" v-model="darkMode">
          <span class="square-slider"></span>
        </label>
        <!-- Moon icon SVG - clickable -->
        <svg 
          class="toggle-icon" 
          :class="{'active': darkMode}"
          @click="darkMode = true"
          xmlns="http://www.w3.org/2000/svg" 
          width="20" 
          height="20" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          stroke-width="2" 
          stroke-linecap="square" 
          stroke-linejoin="miter"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
        </svg>
      </div>
    </div>
    
    
    <div class="dashboard-area">
      <div 
        v-for="(widget, index) in widgets" 
        :key="widget.id"
        :style="{
          position: 'absolute',
          left: widget.x + 'px',
          top: widget.y + 'px',
          width: widget.width + 'px',
          height: widget.height + 'px',
          zIndex: widget.zIndex
        }"
        class="window-widget"
        @mousedown="bringToFront(index)"
      >
        <div 
          class="widget-header" 
          @mousedown="startDrag($event, index)"
        >
          <h3 class="widget-title">
            {{ widget.query ? widget.query : 'Chart ' + widget.id }}
          </h3>
          <button @click="removeWidget(index)" class="close-btn">×</button>
        </div>

        <div class="widget-content">
          <!-- Show input when editing or no chart data exists -->
          <div v-if="widget.isEditing || (!widget.chartData && !widget.isLoading)" class="search-container">
            <input
              v-model="widget.query"
              type="text"
              placeholder="Enter search query"
              class="search-input"
              @keyup.enter="submitQuery(index)"
              @blur="widget.isEditing = false"
            />
            <button
              @click="submitQuery(index)"
              class="enter-btn"
              title="Submit query"
            >
              <!-- Left-pointing enter arrow SVG -->
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">
                <path d="M9 10l-5 5 5 5"/>
                <path d="M20 4v7a4 4 0 0 1-4 4H4"/>
              </svg>
            </button>
          </div>
          
          <!-- Show query text when not editing -->
          <div 
            v-if="(widget.chartData || widget.isLoading) && !widget.isEditing" 
            class="query-display"
            @click="startEditing(index)"
          >
            <span class="query-text">{{ widget.query }}</span>
            <button class="edit-btn" title="Edit query">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">
                <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
              </svg>
            </button>
          </div>
          
          <!-- Loading indicator -->
          <div v-if="widget.isLoading" class="loading-container">
            <div class="loading-indicator">
              <div class="loading-dot"></div>
              <div class="loading-dot"></div>
              <div class="loading-dot"></div>
            </div>
          </div>
          
          <!-- Show chart if it exists and not loading -->
          <div v-if="widget.chartData && !widget.isLoading" class="chart-container">
            <p-chart :chart-data="widget.chartData" :dark-mode="darkMode" />
          </div>
        </div>
        
        <!-- Resize handle -->
        <div 
          class="resize-handle" 
          @mousedown="startResize($event, index)"
        ></div>
      </div>
    </div>
  </div>
</template>

<script>
import PChart from './PChart.vue';

export default {
  // Register with correct capitalization and name
  components: {
    // Register as PChart (capital P), but use as "p-chart" in template
    PChart
  },
  data() {
    return {
      darkMode: false,
      widgets: [],
      isDragging: false,
      isResizing: false,
      activeWidget: null,
      dragOffset: { x: 0, y: 0 },
      resizeInitial: { width: 0, height: 0, x: 0, y: 0 },
      nextWidgetId: 1,
      highestZIndex: 1,
      lastPosition: { x: 10, y: 10 }, // Track the last widget position
      positionOffset: 40, // Amount to offset each new widget
      maxPositionX: 300, // Maximum starting X position
      maxPositionY: 300  // Maximum starting Y position
    };
  },
  created() {
    // Load saved state when component is created
    this.loadFromLocalStorage();
  },
  watch: {
    // Save whenever widgets change
    widgets: {
      handler() {
        this.saveToLocalStorage();
      },
      deep: true
    },
    // Save dark mode preference
    darkMode() {
      localStorage.setItem('dashboardDarkMode', this.darkMode);
    }
  },
  mounted() {
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    
    // Save state when user leaves/refreshes the page
    window.addEventListener('beforeunload', this.saveToLocalStorage);
  },
  beforeUnmount() {
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('beforeunload', this.saveToLocalStorage);
  },
  methods: {
    // New methods for persistence
    saveToLocalStorage() {
      try {
        const storageData = {
          widgets: this.widgets.map(widget => ({
            id: widget.id,
            x: widget.x,
            y: widget.y,
            width: widget.width,
            height: widget.height,
            zIndex: widget.zIndex,
            query: widget.query,
            chartData: widget.chartData,
            isEditing: false, // Always save as not editing
            isLoading: false  // Always save as not loading
          })),
          nextWidgetId: this.nextWidgetId,
          highestZIndex: this.highestZIndex
        };
        
        localStorage.setItem('dashboardState', JSON.stringify(storageData));
        localStorage.setItem('dashboardDarkMode', this.darkMode);
        console.log('Dashboard state saved to local storage');
      } catch (error) {
        console.error('Error saving dashboard state:', error);
      }
    },
    loadFromLocalStorage() {
      try {
        // Load dark mode preference
        const savedDarkMode = localStorage.getItem('dashboardDarkMode');
        if (savedDarkMode !== null) {
          this.darkMode = savedDarkMode === 'true';
        }
        
        // Load dashboard state
        const savedState = localStorage.getItem('dashboardState');
        if (!savedState) return;
        
        const parsedState = JSON.parse(savedState);
        
        // Restore widgets
        if (parsedState.widgets && Array.isArray(parsedState.widgets)) {
          this.widgets = parsedState.widgets;
        }
        
        // Restore counters
        if (parsedState.nextWidgetId) {
          this.nextWidgetId = parsedState.nextWidgetId;
        }
        
        if (parsedState.highestZIndex) {
          this.highestZIndex = parsedState.highestZIndex;
        }

        // After loading widgets, update lastPosition to avoid overlap
        if (this.widgets.length > 0) {
          // Find the widget with the highest X and Y positions
          let maxX = 50;
          let maxY = 50;
          
          this.widgets.forEach(widget => {
            maxX = Math.max(maxX, widget.x);
            maxY = Math.max(maxY, widget.y);
          });
          
          // Set lastPosition to be the highest position plus offset
          this.lastPosition = {
            x: Math.min(maxX + this.positionOffset, this.maxPositionX),
            y: Math.min(maxY + this.positionOffset, this.maxPositionY)
          };
        }
        
        console.log('Dashboard state loaded from local storage');
      } catch (error) {
        console.error('Error loading dashboard state:', error);
        // If there's an error, start fresh
        this.widgets = [];
        this.nextWidgetId = 1;
        this.highestZIndex = 1;
      }
    },
    // Add a button to clear storage (for testing)
    clearStorage() {
      localStorage.removeItem('dashboardState');
      localStorage.removeItem('dashboardDarkMode');
      this.widgets = [];
      this.nextWidgetId = 1;
      this.highestZIndex = 1;
      this.lastPosition = { x: 10, y: 10 };
      console.log('Dashboard state cleared');
    },
    removeWidget(index) {
      this.widgets.splice(index, 1);
    },
    
    bringToFront(index) {
      this.highestZIndex++;
      this.widgets[index].zIndex = this.highestZIndex;
    },
    
    startDrag(event, index) {
      if (this.isResizing) return;
      
      this.isDragging = true;
      this.activeWidget = index;
      const widget = this.widgets[index];
      
      this.dragOffset = {
        x: event.clientX - widget.x,
        y: event.clientY - widget.y
      };
      
      this.bringToFront(index);
      event.preventDefault();
    },
    
    startResize(event, index) {
      this.isResizing = true;
      this.activeWidget = index;
      const widget = this.widgets[index];
      
      this.resizeInitial = {
        width: widget.width,
        height: widget.height,
        x: event.clientX,
        y: event.clientY
      };
      
      this.bringToFront(index);
      event.preventDefault();
      event.stopPropagation();
    },
    
    onMouseMove(event) {
      if (this.activeWidget === null) return;
      
      if (this.isDragging) {
        this.widgets[this.activeWidget].x = event.clientX - this.dragOffset.x;
        this.widgets[this.activeWidget].y = event.clientY - this.dragOffset.y;
      }
      
      if (this.isResizing) {
        const dx = event.clientX - this.resizeInitial.x;
        const dy = event.clientY - this.resizeInitial.y;
        
        this.widgets[this.activeWidget].width = Math.max(200, this.resizeInitial.width + dx);
        this.widgets[this.activeWidget].height = Math.max(150, this.resizeInitial.height + dy);
      }
    },
    
    onMouseUp() {
      this.isDragging = false;
      this.isResizing = false;
      this.activeWidget = null;
    },
    
    addWidget() {
      // Calculate next position with offset
      const newX = this.lastPosition.x + this.positionOffset;
      const newY = this.lastPosition.y + this.positionOffset;
      
      // Reset position if it exceeds maximum bounds
      this.lastPosition = {
        x: newX > this.maxPositionX ? 50 : newX,
        y: newY > this.maxPositionY ? 50 : newY
      };
      const newWidget = {
        id: this.nextWidgetId++,
        x: newX,
        y: newY,
        width: 400,
        height: 300,
        zIndex: this.highestZIndex++,
        query: '',
        chartData: null,
        isEditing: true,
        isLoading: false
      };

      this.lastPosition.x = newX;
      this.lastPosition.y = newY;
      
      this.widgets.push(newWidget);
      this.saveToLocalStorage(); // Save immediately after adding

      // Focus the input field after Vue updates the DOM
      this.$nextTick(() => {
        const index = this.widgets.length - 1;
        const inputs = document.querySelectorAll('.search-input');
        if (inputs[index]) {
          inputs[index].focus();
        }
      });
    },
    
    // Add a method to start editing
    startEditing(index) {
      this.widgets[index].isEditing = true;
      // Focus the input after Vue updates the DOM
      this.$nextTick(() => {
        const inputs = document.querySelectorAll('.search-input');
        if (inputs[index]) {
          inputs[index].focus();
        }
      });
    },
    
    submitQuery(index) {
      const widget = this.widgets[index];
      if (!widget || !widget.query.trim()) return;
      
      // Exit editing mode and set loading state immediately
      widget.isEditing = false;
      widget.isLoading = true;
      
      // Simulated API call with data for the chart
      setTimeout(() => {
        try {
          // Generate dates and data points
          const days = 30;
          const labels = [];
          const data = [];
          
          // Create sample data
          let value = Math.random() * 0.5;
          const today = new Date();
          
          for (let i = 0; i < days; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() - (days - i - 1));
            
            // Format date for label
            const month = date.toLocaleString('default', { month: 'short' });
            const day = date.getDate();
            labels.push(`${month} ${day}`);
            
            // Generate data point
            value += (Math.random() - 0.5) * 0.1;
            value = Math.max(0, Math.min(1, value));
            data.push(value);
          }
          
          // Create chart data object
          widget.chartData = {
            labels: labels,
            datasets: [{
              label: widget.query,
              data: data,
              backgroundColor: 'rgba(0, 0, 0, 0)',
              borderWidth: 1,
            }]
          };
          
        } catch (error) {
          console.error("Error creating chart data:", error);
          // Fallback data
          widget.chartData = {
            labels: ['Jan 1', 'Jan 2', 'Jan 3', 'Jan 4', 'Jan 5'],
            datasets: [{
              label: widget.query,
              data: [0.5, 0.6, 0.4, 0.7, 0.5],
              backgroundColor: 'rgba(0, 0, 0, 0)',
              borderWidth: 1
            }]
          };
        }
        
        // Turn off loading state
        widget.isLoading = false;
      }, 1000);
    },

    generateDateRange(startDate, days) {
      const dates = [];
      const currentDate = new Date(startDate);
      
      for (let i = 0; i < days; i++) {
        dates.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() - 1);
      }
      
      return dates.reverse();
    }
  }
};
</script>

<style>
/* Define CSS variables at the :root level for global access */
:root {
  /* Light mode colors */
  --primary-bg: #ffffff;
  --secondary-bg: #f0f0f0;
  --border-color: #000000;
  --text-color: #000000;
  --accent-color: #555555;
  --accent-hover: #333333;
  --grid-color: #cccccc;
  --line-color: #000000;
  
  /* Dark mode colors */
  --dark-primary-bg: #121212;
  --dark-secondary-bg: #1e1e1e;
  --dark-border-color: #ffffff;
  --dark-text-color: #ffffff;
  --dark-accent-color: #888888;
  --dark-accent-hover: #aaaaaa;
  --dark-grid-color: #444444;
  --dark-line-color: #ffffff;

  /* 80s Video Game Font */
  --retro-font: 'Pixelify Sans','Press Start 2P', 'VT323',   monospace;
  --mono-font: 'JetBrains Mono', 'Fira Code', 'IBM Plex Mono', 'Source Code Pro', 'Roboto Mono', monospace;
}
</style>
<style scoped>

/* Base container */
.dashboard-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: var(--primary-bg);
  color: var(--text-color);
  /* font-family: var(--retro-font); */
  font-family: var(--mono-font);
}

/* Apply the font to all elements */
.widget-header h3,
.submit-btn,
.add-button,
input[type="text"] {
  font-family: var(--mono-font);
}

/* Toolbar */
.toolbar {
  padding: 4px 8px;
  background-color: var(--primary-bg); /* Match the main background */
  border-bottom: 1px solid var(--border-color);
  z-index: 1000;
  width: 100%;
  display: flex;
  align-items: center;
  height: 40px;
}

/* Add button group styling */
.button-group {
  display: flex;
  align-items: center;
}

/* Main dashboard area */
.dashboard-area {
  flex: 1;
  position: relative;
  width: 100%;
  background-color: var(--primary-bg);
  overflow: auto;
}

/* Square Add Button - Wireframe style */
.add-button, .reset-button {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 20px; /* Reduced from 36px */
  height: 20px; /* Reduced from 36px */
  background-color: var(--primary-bg);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 0;
  cursor: pointer;
}

.add-button:hover, .reset-button:hover {
  background-color: var(--accent-color);
  color: var(--primary-bg);
}

/* Add margin to reset button to create spacing */
.reset-button {
  margin-left: 8px; /* Add space between buttons */
}

/* Theme toggle */
.theme-toggle {
  display: flex;
  align-items: center;
  margin-left: auto;
}

/* Enhanced toggle icons */
.toggle-icon {
  margin: 0 8px;
  color: var(--text-color);
  cursor: pointer;
  opacity: 0.5;
  transition: opacity 0.2s, transform 0.2s;
  width: 16px; /* Smaller icon size */
  height: 16px; /* Smaller icon size */
}

.toggle-icon:hover {
  opacity: 0.8;
  /* transform: scale(1.1); */
}

.toggle-icon.active {
  opacity: 1;
}

/* Square Switch - Wireframe style */
.square-switch {
  position: relative;
  display: inline-block;
  /* width: 36px;
  height: 20px; */
  width: 28px; /* Reduced from 36px */
  height: 16px; /* Reduced from 20px */
}

.square-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

/* Square Switch - improved contrast */
.square-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--primary-bg);
  border: 1px solid var(--border-color);
  border-radius: 0;
}

.square-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.square-slider:before {
  position: absolute;
  content: "";
  height: 10px; /* Reduced from 14px */
  width: 10px; /* Reduced from 14px */
  left: 2px;
  bottom: 2px;
  background-color: #000000; /* Black slider handle for better contrast */
  border-radius: 0;
  transition: none;
}

input:checked + .square-slider {
  background-color: var(--accent-color); /* Medium grey background when checked */
}

input:checked + .square-slider:before {
  transform: translateX(12px);
  background-color: #ffffff; /* White slider handle when checked */
}

/* Widget windows */
.window-widget {
  background: var(--primary-bg);
  border: 1px solid var(--border-color);
  border-radius: 0;
  box-shadow: none;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 200px;
  min-height: 170px;
}

/* Widget header - higher contrast */
.widget-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  background-color: #000000; /* Black background */
  color: #ffffff; /* White text */
  border-bottom: 1px solid var(--border-color);
  cursor: move;
  user-select: none;
  height: 28px;
}

.widget-header h3 {
  margin: 0;
  /* font-size: 14px; */
  font-weight: normal;
  color: #ffffff; /* Ensure text is white */
  font-size: 12px; /* Smaller for Press Start 2P */
  letter-spacing: -0.5px; /* Tighten spacing if needed */
}

.widget-content {
  position: relative;
  flex: 1;
  padding: 8px;
  overflow: auto;
  display: flex;
  flex-direction: column;
}

/* Search container and input styling */
.search-container {
  position: relative;
  display: flex;
  width: 100%;
  margin-bottom: 8px;
  min-height: 24px;
}

.chart-container {
  margin-top: 12px;
  width: 100%;
  flex: 1; /* Take up remaining space */
  /* height: calc(100% - 40px); Leave room for search input */
  position: relative;
  min-height: 100px; /* Minimum height to show something useful */
}

.search-input {
  width: 100%;
  padding: 4px 24px 4px 4px !important; /* Extra padding on right for button */
  border: 1px solid var(--border-color);
  border-radius: 0;
  background-color: var(--primary-bg);
  color: var(--text-color);
  font-family: var(--mono-font);
  resize: none; /* Prevent manual resizing */
  font-size: 12px;
  box-sizing: border-box; /* Ensure padding is included in width */
}

/* Enter button inside input */
.enter-btn {
  position: absolute;
  right: 0;
  top: 0;
  height: 100%;
  /* height: 24px; Fixed height for button */
  width: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  background: none;
  border: none;
  /* border-left: 1px solid var(--border-color); */
  color: var(--text-color);
  cursor: pointer;
  padding: 0;
}

/* Loading animation - centered in chart area */
.loading-container {
  margin-top: 4px;
  width: 100%;
  flex: 1; /* Take up remaining space */
  min-height: 100px; /* Minimum height */
  display: flex;
  justify-content: center;
  align-items: center;
}

.loading-indicator {
  display: flex;
  align-items: center;
  justify-content: center; /* Ensure dots are centered */
}

.loading-dot {
  width: 8px;
  height: 8px;
  margin: 0 4px;
  background-color: var(--text-color);
  border-radius: 0; /* Square dots for wireframe style */
  opacity: 0.7;
  animation: loading-animation 1.4s infinite ease-in-out both;
}

.loading-dot:nth-child(1) {
  animation-delay: -0.32s;
}

.loading-dot:nth-child(2) {
  animation-delay: -0.16s;
}

@keyframes loading-animation {
  0%, 80%, 100% { 
    transform: scale(0);
  }
  40% { 
    transform: scale(1.0);
  }
}

/* Close button in header - adjust for visibility against dark header */
.close-btn {
  background: none;
  /* border: 1px solid #ffffff; White border against dark background */
  color: #ffffff; /* White text */
  width: 20px;
  height: 20px;
  line-height: 16px;
  text-align: center;
  font-size: 20px;
  cursor: pointer;
  padding: 0;
}

/* .close-btn:hover {
  background-color: #ffffff;
  color: #000000;
} */

/* Submit button */
.submit-btn {
  margin-top: 4px;
  padding: 4px 8px;
  background-color: var(--primary-bg);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 0;
  cursor: pointer;
}

.submit-btn,
.add-button {
  font-size: 11px;
}

.submit-btn:hover {
  background-color: var(--accent-color);
  color: var(--primary-bg);
}

/* Input field */
input[type="text"] {
  padding: 4px;
  border: 1px solid var(--border-color);
  border-radius: 0;
  background-color: var(--primary-bg);
  color: var(--text-color);
  font-size: 12px;
}

/* Query display when not editing */
.query-display {
  display: flex;
  align-items: center;
  padding: 4px 6px;
  margin-bottom: 8px;
  border: 1px solid transparent;
  cursor: pointer;
  font-family: var(--mono-font);
  font-size: 12px;
}

.query-display:hover {
  background-color: var(--secondary-bg);
}

.query-text {
  flex: 1;
  word-break: break-word; /* Allow breaking long words */
  white-space: pre-wrap; /* Preserve line breaks */
}

.edit-btn {
  background: none;
  border: none;
  padding: 2px;
  margin-left: 4px;
  cursor: pointer;
  color: var(--text-color);
  opacity: 0.5;
}

.query-display:hover .edit-btn {
  opacity: 1;
}

/* Chart container */
.chart-container {
  /* height: calc(100% - 40px); Match the loading container height */
  margin-top: 4px;
  width: 100%;
  flex: 1; /* Take up remaining space */
  min-height: 100px; /* Minimum height */
  position: relative;
}

/* Resize handle */
.resize-handle {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 12px;
  height: 12px;
  cursor: nwse-resize;
  background: linear-gradient(135deg, transparent 50%, var(--border-color) 50%, var(--border-color) 100%);
  border-radius: 0;
}

/* Dark mode styles */
.dark-mode {
  background-color: var(--dark-primary-bg);
  color: var(--dark-text-color);
}

.dark-mode .toolbar {
  background-color: var(--dark-secondary-bg);
  border-bottom-color: var(--dark-border-color);
}

.dark-mode .dashboard-area {
  background-color: var(--dark-primary-bg);
}

.dark-mode .window-widget {
  background-color: var(--dark-primary-bg);
  border-color: var(--dark-border-color);
}

.dark-mode .widget-header {
  background-color: var(--dark-secondary-bg);
  border-color: var(--dark-border-color);
}

.dark-mode .add-button,
.dark-mode .reset-button {
  background-color: var(--dark-primary-bg);
  color: var(--dark-text-color);
  border-color: var(--dark-border-color);
}

.dark-mode .close-btn {
  /* background-color: var(--dark-primary-bg); */
  color: var(--dark-text-color);
}

.dark-mode .enter-btn {
  color: var(--dark-text-color);
}

.dark-mode .query-display:hover {
  background-color: var(--dark-secondary-bg);
}

.dark-mode .edit-btn {
  color: var(--dark-text-color);
}

/* .dark-mode .reset-button {
  background-color: var(--dark-primary-bg);
  color: var(--dark-text-color);
  border-color: var(--dark-border-color);
} */

.dark-mode .add-button:hover,
.dark-mode .reset-button:hover {
  background-color: var(--dark-accent-color);
  color: var(--dark-primary-bg);
}

.dark-mode .toggle-icon {
  color: var(--dark-text-color);
}

.dark-mode .square-slider {
  background-color: var(--dark-primary-bg);
  border-color: var(--dark-border-color);
}

.dark-mode .square-slider:before {
  background-color: var(--dark-accent-color);
}

.dark-mode input:checked + .square-slider:before {
  background-color: var(--dark-text-color);
}

.dark-mode input[type="text"] {
  background-color: var(--dark-primary-bg);
  color: var(--dark-text-color);
  border-color: var(--dark-border-color);
}

.dark-mode .loading-dot {
  background-color: var(--dark-text-color);
}

.dark-mode .resize-handle {
  background: linear-gradient(135deg, transparent 50%, var(--dark-border-color) 50%, var(--dark-border-color) 100%);
}

/* Specific rules for larger screens */
@media (min-width: 1024px) {
  .dashboard-container,
  .dashboard-area {
    width: 100%;
    min-width: 100%;
    max-width: 100% !important;
  }
  
  .dashboard-area {
    flex-basis: 0;
    flex-grow: 1;
  }
}
</style>