<template>
  <div class="mode-div" :class="{'dark-mode': darkMode}">
  <div class="body-container" :class="{'dark-mode': darkMode}">
  <div class="dashboard-container" :class="{'dark-mode': darkMode}">
    <div class="toolbar">
      <div class="button-group">
        <button 
          @click="addWidget" 
          class="add-button"
          title="New Chart"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter">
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
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter">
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

        <!-- @blur="widget.isEditing = false" -->
        <div class="widget-content">
          <!-- Show input when editing or no chart data exists -->
          <div v-if="widget.isEditing || (!widget.chartData && !widget.isLoading)" class="search-container">
            <input
              v-model="widget.query"
              type="text"
              placeholder="Enter search query"
              class="search-input"
              @keyup.enter="submitQuery(index)"
              @focus="showWidgetSettings(widget)"
              @blur="handleSearchBlur($event, widget)"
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

            <!-- Settings dropdown when input is in focus -->
            <div 
              v-if="widget.showSettings" 
              class="search-settings"
            >
              <!-- In your search-settings section, update the date inputs -->
              <div class="settings-row">
                <label :for="'start-date-' + widget.id">Start Date:</label>
                <input
                  type="text"
                  :id="'start-date-' + widget.id" 
                  v-model="widget.startDate"
                  class="date-input flatpickr-input"
                  data-input
                  @click="initializeDatepicker($event, widget, 'start')"
                  @input="validateDate($event, widget, 'start')"
                  placeholder="YYYY-MM-DD"
                />
              </div>
              
              <div class="settings-row">
                <label :for="'end-date-' + widget.id">End Date:</label>
                <input
                  type="text"
                  :id="'end-date-' + widget.id"
                  v-model="widget.endDate"
                  class="date-input flatpickr-input"
                  data-input
                  @click="initializeDatepicker($event, widget, 'end')"
                  @input="validateDate($event, widget, 'end')"
                  placeholder="YYYY-MM-DD"
                />
              </div>
              
              <div class="settings-row">
                <label :for="'day-interval-' + widget.id">Day Interval:</label>
                <input
                  type="number"
                  :id="'day-interval-' + widget.id"
                  v-model="widget.dayInterval"
                  min="1"
                  max="30"
                  class="number-input"
                />
              </div>
            </div>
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
  </div>
  </div>
</template>

<script>
import PChart from './PChart.vue';
import flatpickr from "flatpickr";
import "../assets/flatpickr.css"; // Custom theme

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
      startingPosition: 20,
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
    darkMode(newValue) {
      localStorage.setItem('dashboardDarkMode', newValue);
      
      // Update any open flatpickr calendars with dark mode class
      document.querySelectorAll('.flatpickr-calendar').forEach(cal => {
        if (newValue) {
          cal.classList.add('dark-mode');
        } else {
          cal.classList.remove('dark-mode');
        }
      });
    }
  },
  mounted() {
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    
    // Save state when user leaves/refreshes the page
    window.addEventListener('beforeunload', this.saveToLocalStorage);
    this.cleanupFlatpickr();
  },
  beforeUnmount() {
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('beforeunload', this.saveToLocalStorage);
    this.cleanupFlatpickr();
  },
  methods: {
    // Add a dedicated cleanup method
    cleanupFlatpickr() {
      // Remove any stray calendar elements
      document.querySelectorAll('.flatpickr-calendar').forEach(cal => {
        cal.remove();
      });
      
      // Destroy any flatpickr instances
      document.querySelectorAll('.flatpickr-input').forEach(input => {
        if (input._flatpickr) {
          input._flatpickr.destroy();
        }
      });
    },
  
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
            isLoading: false,  // Always save as not loading
            showSettings: false, // Always save with settings closed
            startDate: widget.startDate,
            endDate: widget.endDate,
            dayInterval: widget.dayInterval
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
          let maxX = this.startingPosition;
          let maxY = this.startingPosition;
          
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
        // Calculate potential new position
        const newX = event.clientX - this.dragOffset.x;
        const newY = event.clientY - this.dragOffset.y;
        
        // Get viewport dimensions
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Get widget dimensions
        const widget = this.widgets[this.activeWidget];
        const headerHeight = 30; // Adjust to match your header height
        const minVisibleWidth = 100; // Minimum width of header that must remain visible
        
        // Apply constraints
        // Top constraint - don't allow above viewport
        const constrainedY = Math.max(0, newY);
        
        // Left constraint - keep at least minVisibleWidth pixels visible
        const constrainedX = Math.max(-(widget.width - minVisibleWidth), newX);
        
        // Right constraint - keep at least minVisibleWidth pixels visible
        const maxX = viewportWidth - minVisibleWidth;
        const rightConstrained = Math.min(maxX, constrainedX);
        
        // Bottom constraint - keep at least the header visible
        const maxY = viewportHeight - headerHeight;
        const bottomConstrained = Math.min(maxY, constrainedY);
        
        // Apply the constrained position
        this.widgets[this.activeWidget].x = rightConstrained;
        this.widgets[this.activeWidget].y = bottomConstrained;
      }
      
      if (this.isResizing) {
        const dx = event.clientX - this.resizeInitial.x;
        const dy = event.clientY - this.resizeInitial.y;
        
        this.widgets[this.activeWidget].width = Math.max(200, this.resizeInitial.width + dx);
        this.widgets[this.activeWidget].height = Math.max(150, this.resizeInitial.height + dy);
      }
      // if (this.activeWidget === null) return;
      
      // if (this.isDragging) {
      //   this.widgets[this.activeWidget].x = event.clientX - this.dragOffset.x;
      //   this.widgets[this.activeWidget].y = event.clientY - this.dragOffset.y;
      // }
      
      // if (this.isResizing) {
      //   const dx = event.clientX - this.resizeInitial.x;
      //   const dy = event.clientY - this.resizeInitial.y;
        
      //   this.widgets[this.activeWidget].width = Math.max(200, this.resizeInitial.width + dx);
      //   this.widgets[this.activeWidget].height = Math.max(150, this.resizeInitial.height + dy);
      // }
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
        x: newX > this.maxPositionX ? this.startingPosition : newX,
        y: newY > this.maxPositionY ? this.startingPosition : newY
      };
      
      // Format today's date and a month from now for defaults
      const today = new Date();
      const tenDaysAgo = new Date(today);
      tenDaysAgo.setDate(today.getDate() - 10); // Changed to ten days ago.
      
      const formatDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const newWidget = {
        id: this.nextWidgetId++,
        x: newX,
        y: newY,
        width: 300,
        height: 300,
        zIndex: this.highestZIndex++,
        query: '',
        chartData: null,
        isEditing: true,
        isLoading: false,
        showSettings: true, // Show settings on creation
        startDate: formatDate(tenDaysAgo), // Changed to ten days ago
        endDate: formatDate(today),        // Default to today
        dayInterval: 1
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
    
    // Add a method to show settings and initialize date pickers
    showWidgetSettings(widget) {
      widget.showSettings = true;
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
          // Generate dates and data points based on the interval
          const startDate = new Date(widget.startDate);
          const endDate = new Date(widget.endDate);
          const interval = parseInt(widget.dayInterval, 10) || 1;
          const msPerDay = 86400000;

          // Calculate number of days between dates
          const daysDifference = Math.floor((endDate - startDate) / msPerDay) + 1;
          const totalPoints = Math.ceil(daysDifference / interval);
          
          const labels = [];
          const data = [];
          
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
            
            // Add days based on interval
            currentDate.setDate(currentDate.getDate() + interval);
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

    // Add this new method to handle the blur event
    handleSearchBlur(event, widget) {
      // Check if the related target (the element receiving focus) is within the settings panel
      const relatedTarget = event.relatedTarget;
      const isInSettings = relatedTarget && 
        (relatedTarget.closest('.search-settings') || 
         relatedTarget.classList.contains('search-settings'));
      
      // Only set isEditing to false if we're not clicking in the settings panel
      if (!isInSettings) {
        widget.isEditing = false;
      }
    },

    // Add this new method for date validation
    validateDate(event, widget, type) {
      const input = event.target;
      const value = input.value;
      
      // Simple regex for YYYY-MM-DD format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
          
      // Remove any previous error states
      input.classList.remove('invalid-date');
      input.title = "";
      
      if (!value) {
        // Empty values are allowed
        return;
      }
      
      // First check format
      if (!dateRegex.test(value)) {
        input.classList.add('invalid-date');
        input.title = "Invalid date format. Use YYYY-MM-DD.";
        return;
      }
      
      // Now validate date constraints
      try {
        const selectedDate = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time part for comparison
        
        if (type === 'end') {
          // End date validation: must not be after today
          if (selectedDate > today) {
            input.classList.add('invalid-date');
            input.title = "End date cannot be after today.";
            return;
          }
        } else {
          // Start date validation: must not be after end date
          const endDate = widget.endDate ? new Date(widget.endDate) : today;
          if (selectedDate > endDate) {
            input.classList.add('invalid-date');
            input.title = "Start date cannot be after end date.";
            return;
          }
        }
        
        // If we reach here, the date is valid
        if (type === 'start') {
          widget.startDate = value;
        } else {
          widget.endDate = value;
        }
      } catch (e) {
        // Date parsing error
        input.classList.add('invalid-date');
        input.title = "Invalid date.";
      }
    },

    // Add a new method for on-demand initialization
    initializeDatepicker(event, widget, type) {
      // First clean up any existing instances
      this.cleanupFlatpickr();
      // Get the input that was clicked
      const input = event.target;
          
      // Basic flatpickr options with enhanced controls
      const today = new Date();
      const endDate = widget.endDate ? new Date(widget.endDate) : today;
      const startDate = widget.startDate ? new Date(widget.startDate) : null;
            
      // Basic flatpickr options with enhanced controls
      const options = {
        dateFormat: "Y-m-d",
        disableMobile: true,
        static: false,
        appendTo: document.body,
        positionElement: null,
        position: "auto",
        showAlways: false, // Don't keep open always
        allowInput: true,
        clickOpens: true, // Only open on click
        closeOnSelect: true, // Close when date is selected

        // Date constraints based on type
        ...(type === 'start' 
          ? { 
              // For start date, max date is end date or today (whichever is earlier)
              maxDate: new Date(Math.min(
                endDate.getTime(),
                today.getTime()
              ))
            } 
          : { 
              // For end date, max date is today
              maxDate: today,
              defaultDate: today
            }
        ),
        // Ultra-minimalist arrow designs
        prevArrow: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="8" y1="2" x2="4" y2="6" stroke="currentColor" stroke-width="1"></line><line x1="4" y1="6" x2="8" y2="10" stroke="currentColor" stroke-width="1"></line></svg>',
        nextArrow: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="4" y1="2" x2="8" y2="6" stroke="currentColor" stroke-width="1"></line><line x1="8" y1="6" x2="4" y2="10" stroke="currentColor" stroke-width="1"></line></svg>',
        
        // // Custom arrow SVGs
        // prevArrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2"/></svg>',
        // nextArrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M9 18l6-6-6-6" stroke="currentColor" stroke-width="2"/></svg>',
        
        onChange: (selectedDates, dateStr, instance) => {
      if (type === 'start') {
            widget.startDate = dateStr;
            
            // Update end date picker max constraint if it's open
            const endDateInput = document.getElementById(`end-date-${widget.id}`);
            if (endDateInput && endDateInput._flatpickr) {
              endDateInput._flatpickr.set('minDate', dateStr);
            }
          } else {
            widget.endDate = dateStr;
            
            // Update start date picker max constraint if it's open
            const startDateInput = document.getElementById(`start-date-${widget.id}`);
            if (startDateInput && startDateInput._flatpickr) {
              startDateInput._flatpickr.set('maxDate', dateStr);
            }
          }
          
          // Force close the calendar after selection
          instance.close();
        },
        onOpen: (selectedDates, dateStr, instance) => {
          if (instance.calendarContainer) {
            if (this.darkMode) {
              instance.calendarContainer.classList.add('dark-mode');
            } else {
              instance.calendarContainer.classList.remove('dark-mode');
            }
            instance.calendarContainer.style.zIndex = "99999";
          }
        },
        onClose: () => {
          this.saveToLocalStorage();
          
          // Clean up after closing to prevent stray calendars
          this.$nextTick(() => {
            this.cleanupFlatpickr();
          });
        }
      };
      // Initialize flatpickr on this input
      flatpickr(input, options);
      
      // Open it immediately since it was clicked
      if (input._flatpickr) {
        input._flatpickr.open();
      }
    },
  }
};
</script>

<style>
/* Define CSS variables at the :root level for global access */
:root {
  /* Light mode colors */
  --primary-bg: #ffffff;
  --secondary-bg: #f0f0f0;
  --container-bg: #cccccc;
  --border-color: #000000;
  --text-color: #000000;
  --accent-color: #555555;
  --accent-hover: #333333;
  --grid-color: #cccccc;
  --line-color: #000000;
  
  /* Dark mode colors */
  --dark-primary-bg: #121212;
  --dark-secondary-bg: #1e1e1e;
  --dark-container-bg: #121212;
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

.body-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  margin: 0;
  overflow: hidden;
  /* padding: 4px; */
  padding-bottom: 8px;
  width: 100vw;
  height: 100vh;
  background-color: var(--container-bg);
}

/* Base container */
.dashboard-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  /* height: calc(100vh - 12px); */
  overflow: hidden;
  background-color: var(--primary-bg);
  color: var(--text-color);
  /* font-family: var(--retro-font); */
  font-family: var(--mono-font);
  /* padding: 6px; */
  border: 1px solid var(--border-color);
}

/* Add this to your existing styles */
.widget-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: calc(100% - 30px); /* Reserve space for the close button */
  margin-right: 5px; /* Add a small gap between title and close button */
  flex: 1; /* Take available space */
  font-size: 12px; /* Ensure consistent font size */
}

.widget-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px;
  /* other existing styles... */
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
  /* border: 1px solid var(--border-color); */
  /* border-bottom: 0px; */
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
  padding: 8px 8px 12px 8px;
  overflow: auto;
  display: flex;
  flex-direction: column;
  /* height: calc(100% - 30px); Account for header height */
}

/* Search container and input styling */
.search-container {
  position: relative;
  display: flex;
  width: 100%;
  min-height: 24px;
  margin-bottom: 0px;
  flex-shrink: 0; /* Prevent shrinking */
}

.search-settings {
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  background-color: var(--primary-bg);
  border: 1px solid var(--border-color);
  z-index: 10;
  padding: 4px;
  font-size: 12px;
  border-top: 0px;
}

/* Settings row spacing */
.settings-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 4px;
  margin-bottom: 4px;
  gap: 8px; /* Add consistent spacing between label and input */
  /* color: var(--text-color); */
}

/* Date input base styles */
.date-input {
  width: 84px;
  height: 22px;
  border: 1px solid var(--border-color);
  background-color: var(--primary-bg);
  color: var(--text-color);
  font-family: var(--mono-font);
  font-size: 12px;
  padding: 0 4px;
  /* Remove the focus highlight ring */
  outline: none;
}

.date-input.invalid-date {
  border-color: #ff0000;
  background-color: rgba(255, 0, 0, 0.05);
}

.dark-mode .date-input.invalid-date {
  border-color: #ff6666;
  background-color: rgba(255, 0, 0, 0.1);
}

/* Number input matching date input style */
.number-input {
  width: 60px;
  height: 22px;
  border: 1px solid var(--border-color);
  background-color: var(--primary-bg);
  color: var(--text-color);
  font-family: var(--mono-font);
  font-size: 12px;
  padding: 0 4px;
  outline: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
}

/* Remove number input arrows */
.number-input::-webkit-inner-spin-button,
.number-input::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.number-input {
  width: 60px;
}

.settings-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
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
  /* Remove the focus highlight ring */
  outline: none;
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
  /* margin-bottom: 2px; */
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
  margin-top: 2px;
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

.dark-mode .body-container {
  background-color: var(--dark-container-bg);
}

.dark-mode .dashboard-container {
  border-color: var(--dark-border-color);
}

.dark-mode .toolbar {
  background-color: var(--dark-secondary-bg);
  /* border-color: var(--dark-border-color); */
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

.dark-mode .search-settings {
  background-color: var(--dark-primary-bg);
  border-color: var(--dark-border-color);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  /* color: var(--dark-text-color); */
}

/* Dark mode styles */
.dark-mode .date-input,
.dark-mode .number-input {
  background-color: var(--dark-primary-bg);
  border-color: var(--dark-border-color);
  color: var(--dark-text-color);
}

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

/* Specific rules for larger screens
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
} */
</style>