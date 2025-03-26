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

      <div class="toggle-group">
        <div class="toggle-container">
          <span class="toggle-label" :class="{ active: useDummyData }">Test</span>
          <label class="square-switch">
            <input type="checkbox"
            :checked="!useDummyData" 
            @change="toggleDataSource"
            >
            <span class="square-slider"></span>
          </label>
          <span class="toggle-label" :class="{ active: !useDummyData }">API</span>
        </div>

        <div class="toggle-container">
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
            stroke-width="1.5" 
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
            stroke-width="1.5"
            stroke-linecap="square" 
            stroke-linejoin="miter"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>
        </div>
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
        :class="[
          'window-widget', 
          { 'widget-focused': widget.id === focusedWidgetId,
            'article-widget': isArticleWidget(widget),
            'article-summary-widget': isArticleSummaryWidget(widget),
            'non-draggable': isArticleWidget(widget)
          }
        ]"
        class="window-widget"
        @mousedown="bringToFront(index)"
      >
        <div 
          class="widget-header" 
          @mousedown="startDrag($event, index)"
          :class="{'no-drag': isArticleWidget(widget)}"
        >
          <h3 class="widget-title">
            <template v-if="isArticleWidget(widget)">
              {{ widget.sourceDataPoint }} ({{ widget.sourceValue.toFixed(2) }})
            </template>
            <template v-else-if="isArticleSummaryWidget(widget)">
              {{ widget.article.title }}
            </template>
            <template v-else>
              {{ widget.query ? widget.query : 'Chart ' + widget.id }}
            </template>
            <!-- {{ widget.query ? widget.query : 'Chart ' + widget.id }} -->
          </h3>
          <button @click="removeWidget(index)" class="close-btn">×</button>
        </div>

        <!-- @blur="widget.isEditing = false" -->
        <div class="widget-content">
          <!-- Show input when editing or no chart data exists -->
          <div v-if="isChartWidgetEditing(widget)" class="search-container">
            <input
              v-model="widget.query"
              :id="'search-input-' + widget.id"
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
            v-if="isChartWidgetNotEditing(widget)"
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
          <div v-if="isChartWidgetWithData(widget)" class="chart-container">
            <p-chart 
            :chart-data="widget.chartData" 
            :articles="widget.articles" 
            :dark-mode="darkMode" 
            @data-point-click="showArticlesWidget($event, widget)"
            />
          </div>

          <div v-if="isArticleWidget(widget)" class="articles-container">
          <div class="article-list">
            <div v-if="widget.articles && widget.articles.length > 0" class="article-items">
              <div 
                v-for="(article, i) in widget.articles" 
                :key="i" 
                class="article-item"
                :class="{'article-selected': isArticleSelected(article, widget)}"
                @click="showArticleSummary(article, widget)"
              >
                <div class="article-date">{{ article.date }}</div>
                <div class="article-title">{{ article.title }}</div>
              </div>
            </div>
            <div v-else class="no-articles">
              No articles found for this data point.
            </div>  
          </div>
          </div>

          <div v-if="isArticleSummaryWidget(widget)" class="article-summary-container">
            <div class="article-summary-content">
              <h3 class="summary-title">
                <a :href="widget.article.url" 
                target="_blank" >
                {{ widget.article.title }}
              </a>
              </h3>
              <div class="summary-meta">
                <span class="summary-date">{{ widget.article.date }}</span>
                <span class="summary-source" v-if="widget.article.source_domain">
                  | {{ widget.article.source_domain }}
                </span>
              </div>
              <p class="summary-text">{{ widget.article.text }}</p>
              <div class="summary-actions">
                <a 
                  :href="widget.article.url" 
                  target="_blank" 
                  class="learn-more-link"
                >
                  Learn More
                </a>
              </div>
            </div>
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
import "../assets/flatpickr.css";
import { Widget } from '../models/Widget';
import { ChartWidget } from '../models/ChartWidget';
import { ArticleWidget } from '../models/ArticleWidget';
import { ArticleSummaryWidget } from '../models/ArticleSummaryWidget';
import { WidgetFactory } from '../models/WidgetFactory';
import axios from 'axios';
// const baseURL = "https://chronology.azurewebsites.net/api";
const baseURL = import.meta.env.VITE_API_BASE_URL || 'api';
// console.log
import { Chart } from 'chart.js';
import { defineAsyncComponent } from 'vue';

export default {
  // Register with correct capitalization and name
  components: {
    // Register as PChart (capital P), but use as "p-chart" in template
    PChart
  },
  data() {
    return {
      darkMode: false,
      useDummyData: true, // Default to dummy data
      widgets: [],
      isDragging: false,
      isResizing: false,
      activeWidget: null,
      focusedWidgetId: null, // Track which widget is focused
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

    // Add toggle method
    toggleDataSource() {
      this.useDummyData = !this.useDummyData;
      this.saveToLocalStorage();
    },
    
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

    // Helper methods for safe type checking during transition
    isChartWidget(widget) {
      try {
        return (widget instanceof ChartWidget);
      } catch (e) {
        // Fallback to property-based check if instanceof fails
        return !widget.sourceDataPoint;
      }
    },

    // Helper methods for safe type checking during transition
    isChartWidgetNotEditing(widget) {
      try {
        return (widget instanceof ChartWidget && !widget.isEditing);
      } catch (e) {
        // Fallback to property-based check if instanceof fails
        return !widget.sourceDataPoint && !widget.isEditing;
      }
    },

    // Helper methods for safe type checking during transition
    isChartWidgetEditing(widget) {
      try {
        return (widget instanceof ChartWidget && widget.isEditing);
      } catch (e) {
        // Fallback to property-based check if instanceof fails
        return !widget.sourceDataPoint && widget.isEditing;
      }
    },

    isChartWidgetWithData(widget) {
      try {
        return widget instanceof ChartWidget && !widget.isEditing && widget.chartData && !widget.isLoading;
      } catch (e) {
        // Fallback to property-based check if instanceof fails
        return !widget.sourceDataPoint && !widget.isEditing &&  widget.chartData && !widget.isLoading;
      }
    },
    
    isArticleWidget(widget) {
      try {
        return widget instanceof ArticleWidget;
      } catch (e) {
        // Fallback to property-based check if instanceof fails
        return !!widget.sourceDataPoint || !!widget.articles;
      }
    },

    // Add a method to convert legacy widgets to class instances
    migrateWidgetsToClasses() {
      this.widgets = this.widgets.map(widget => {
        // Skip if already a class instance
        if (widget instanceof Widget) return widget;
        
        // Convert to proper class based on properties
        if (widget.sourceDataPoint || widget.isArticleWidget) {
          return new ArticleWidget(
            widget.id, widget.x, widget.y, widget.width, widget.height, widget.zIndex,
            widget.query, widget.sourceDataPoint, widget.sourceValue, widget.articles
          );
        } else {
          const chartWidget = new ChartWidget(
            widget.id, widget.x, widget.y, widget.width, widget.height, widget.zIndex, widget.query
          );
          chartWidget.chartData = widget.chartData;
          chartWidget.startDate = widget.startDate;
          chartWidget.endDate = widget.endDate;
          chartWidget.dayInterval = widget.dayInterval || 1;
          chartWidget.isEditing = widget.isEditing;
          chartWidget.isLoading = widget.isLoading;
          chartWidget.showSettings = widget.showSettings;
          return chartWidget;
        }
      });
    },

    // Update local storage methods
    saveToLocalStorage() {
      try {
        const storageData = {
          widgets: this.widgets.map(widget => widget.toJSON()),
          nextWidgetId: this.nextWidgetId,
          highestZIndex: this.highestZIndex
        };
        
        localStorage.setItem('dashboardState', JSON.stringify(storageData));
        localStorage.setItem('dashboardDarkMode', this.darkMode);
        localStorage.setItem('dashboardUseDummyData', this.useDummyData);
      } catch (error) {
        console.error('Error saving dashboard state:', error);
      }
    },

    loadFromLocalStorage() {
      try {
        // Load dark mode as before
        // Load dark mode preference
        const savedDarkMode = localStorage.getItem('dashboardDarkMode');
        if (savedDarkMode !== null) {
          this.darkMode = savedDarkMode === 'true';
        } else {
          this.darkMode = true;
        }
        
        const savedUseDummyData = localStorage.getItem('dashboardUseDummyData');
        if (savedUseDummyData !== null) {
          this.useDummyData = savedUseDummyData === 'true';
        }
        
        // Load dashboard state
        const savedState = localStorage.getItem('dashboardState');
        let hasLoadedWidgets = false;

        if (!savedState) return;
        
        const parsedState = JSON.parse(savedState);
        
        // Restore widgets using the factory
        if (parsedState.widgets && Array.isArray(parsedState.widgets)) {
          this.widgets = parsedState.widgets.map(widgetData => 
            WidgetFactory.fromJSON(widgetData)
          );
          hasLoadedWidgets = this.widgets.length > 0;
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
        // Add default widget if no widgets were loaded
        if (!hasLoadedWidgets) {
          this.$nextTick(() => {
            this.addDefaultWidget();
          });
        }
        // After loading widgets, convert them to class instances
        this.$nextTick(() => {
          this.migrateWidgetsToClasses();
        });
        
        console.log('Dashboard state loaded from local storage');
        
        // Rest of method remains the same
      } catch (error) {
        console.error('Error loading dashboard state:', error);
        this.widgets = [];
        this.nextWidgetId = 1;
        this.highestZIndex = 1;
      }
    },

    // Add new method to create default widget
    addDefaultWidget() {
      const computedStyle = getComputedStyle(document.documentElement);
      const baseUnit = parseFloat(computedStyle.getPropertyValue('--base-unit'));
      
      // Format today's date and a week ago for defaults
      const today = new Date();
      const tenDaysAgo = new Date(today);
      tenDaysAgo.setDate(today.getDate() - 10);
      
      // const formatDate = (date) => {
      //   const year = date.getFullYear();
      //   const month = String(date.getMonth() + 1).padStart(2, '0');
      //   const day = String(date.getDate()).padStart(2, '0');
      //   return `${year}-${month}-${day}`;
      // };

      // Create a new ChartWidget instead of a generic object
      const defaultWidget = new ChartWidget(
        this.nextWidgetId++,
        this.startingPosition,
        this.startingPosition,
        Math.round(100 * baseUnit * 16),
        Math.round(100 * baseUnit * 16),
        this.highestZIndex++,
        "will there be tomorrow?"
      );
      defaultWidget.startDate = this.formatDate(tenDaysAgo);
      defaultWidget.endDate = this.formatDate(today);      
      this.widgets.push(defaultWidget);
      
      // Auto-execute search query
      this.$nextTick(() => {
        this.submitQuery(0);
      });
    },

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
      const widget = this.widgets[index];
      const widgetId = widget.id;
      if (this.isChartWidget(widget)) {
        this.removeAssociatedArticleWidgets(widgetId);
        // this.removeAssociatedArticleWidgets(index);
      }
      // If this was an article widget, remove all associated summary widgets
      if (this.isArticleWidget(widget)) {
        this.removeAssociatedSummaryWidgets(widgetId);
      }
      this.widgets.splice(index, 1);
    },
    
    bringToFront(index) {
      this.highestZIndex++;
      this.widgets[index].zIndex = this.highestZIndex;
      this.focusedWidgetId = this.widgets[index].id; // Set the focused widget
      // If this is a search widget, ensure article widgets stay on top
      if (!this.widgets[index].isArticleWidget) {
        this.$nextTick(() => {
          this.ensureArticleWidgetsOnTop();
        });
      }
    },
    
    startDrag(event, index) {
      if (this.isResizing) return;
      
      const widget = this.widgets[index];
      if (!widget.isDraggable) {
        return;
      }

      this.isDragging = true;
      this.activeWidget = index;
      this.focusedWidgetId = this.widgets[index].id; // Set the focused widget
      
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
      this.focusedWidgetId = this.widgets[index].id; // Set the focused widget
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
        
        // Calculate actual movement after constraints
        const actualDeltaX = rightConstrained - widget.x;
        const actualDeltaY = bottomConstrained - widget.y;

        // Apply the constrained position
        this.widgets[this.activeWidget].x = rightConstrained;
        this.widgets[this.activeWidget].y = bottomConstrained;
        
        // Now move any article widgets that have this widget as their parent
        if (actualDeltaX !== 0 || actualDeltaY !== 0) {
          this.widgets.forEach(childWidget => {
            if (this.isArticleWidget(childWidget) && childWidget.parentId === widget.id) {
              // Move the child widget by the same amount
              childWidget.x += actualDeltaX;
              childWidget.y += actualDeltaY;

              // Now also move any summary widgets related to this article widget
              this.widgets.forEach((summaryWidget) => {
                if (this.isArticleSummaryWidget(summaryWidget) && summaryWidget.parentId === childWidget.id) {
                  summaryWidget.x += actualDeltaX;
                  summaryWidget.y += actualDeltaY;
                }
              });
            }
          });
        }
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

    formatDate(date) {
      const year = date.getUTCFullYear();
      const month = String(date.getUTCMonth() + 1).padStart(2, '0');
      const day = String(date.getUTCDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
      // const year = date.getFullYear();
      // const month = String(date.getMonth() + 1).padStart(2, '0');
      // const day = String(date.getDate()).padStart(2, '0');
      // return `${year}-${month}-${day}`;
    },

// Update widget creation
    addWidget() {
      const newX = this.lastPosition.x + this.positionOffset;
      const newY = this.lastPosition.y + this.positionOffset;
      
      // Reset position if it exceeds maximum bounds
      this.lastPosition = {
        x: newX > this.maxPositionX ? this.startingPosition : newX,
        y: newY > this.maxPositionY ? this.startingPosition : newY
      };
      
      const computedStyle = getComputedStyle(document.documentElement);
      const baseUnit = parseFloat(computedStyle.getPropertyValue('--base-unit'));
      
      // Format today's date and a week ago for defaults
      const today = new Date();
      const tenDaysAgo = new Date(today);
      tenDaysAgo.setDate(today.getDate() - 10);
      
      // const formatDate = (date) => {
      //   const year = date.getFullYear();
      //   const month = String(date.getMonth() + 1).padStart(2, '0');
      //   const day = String(date.getDate()).padStart(2, '0');
      //   return `${year}-${month}-${day}`;
      // };

      // Create a new ChartWidget instead of a generic object
      const widget = new ChartWidget(
        this.nextWidgetId++,
        newX,
        newY,
        Math.round(100 * baseUnit * 16),
        Math.round(100 * baseUnit * 16),
        this.highestZIndex++,
        ''
      );
      
      // Set additional properties
      widget.isEditing = true;
      widget.showSettings = true;
      widget.startDate = this.formatDate(tenDaysAgo);
      widget.endDate = this.formatDate(today);
      
      this.lastPosition.x = newX;
      this.lastPosition.y = newY;
      
      this.widgets.push(widget);
      this.saveToLocalStorage();
      
      // Focus input as before
      this.$nextTick(() => {
        const index = this.widgets.length - 1;
        const inputs = document.querySelectorAll('.search-input');
        if (inputs[index]) {
          inputs[index].focus();
        }
      });
    },

    // Improved startEditing method with reliable input focusing
    startEditing(index) {
      const widget = this.widgets[index];
      widget.isEditing = true;
      this.activeWidget = index;
      this.focusedWidgetId = widget.id; // Set the focused widget
      
      // Focus the input after Vue updates the DOM
      this.$nextTick(() => {
        // Use the specific widget ID to find the exact input
        const inputId = `search-input-${widget.id}`;
        const input = document.getElementById(inputId);
        
        if (input) {
          input.focus();
          input.select(); // Select all text in the input field
        } else {
          console.warn(`Could not find input element with ID: ${inputId}`);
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


      // Remove any existing article widgets associated with this chart widget
      this.removeAssociatedArticleWidgets(widget.id);
      
      if (this.useDummyData) {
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
            const max = [];
            const min = [];
            const articles = []; // Array to store article titles for each data point
            
            // Sample article titles based on the search query
            const articleTitles = [
              `New research on ${widget.query} published`,
              `Understanding ${widget.query}: A comprehensive guide`,
              `${widget.query} - Historical perspective`,
              `Trends in ${widget.query} analysis`,
              `${widget.query}: Future predictions`,
              `How ${widget.query} impacts modern science`,
              `Critical analysis of ${widget.query}`,
              `${widget.query} in context: A case study`,
              `Revolutionary approach to ${widget.query}`,
              `${widget.query} explained simply`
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
              max.push(value + Math.abs(Math.random() * 0.05));
              min.push(value - Math.abs(Math.random() * 0.05));

              // Generate random number of articles (1-5) for this data point
              const articleCount = Math.floor(Math.random() * 5) + 1;
              const dataPointArticles = [];
              
              // Select random article titles from the list
              for (let j = 0; j < articleCount; j++) {
                const randomIndex = Math.floor(Math.random() * articleTitles.length);
                const title = articleTitles[randomIndex];
                
                // Create random publish date around current date (±2 days)
                const pubDate = new Date(currentDate);
                pubDate.setDate(pubDate.getDate() + Math.floor(Math.random() * 5) - 2);
                
                // Format the date as YYYY-MM-DD
                const pubDateFormatted = pubDate.toISOString().split('T')[0];
                
                dataPointArticles.push({
                  title: title,
                  date: pubDateFormatted,
                  url: `https://example.com/article/${i}-${j}`,
                  id: `NEWS-${i}${j}-${Math.floor(Math.random() * 10000)}`,
                  text: `This is a summary of the article about ${widget.query}. It discusses important points related to the topic and provides valuable insights.`
                });
              }
              
              articles.push(dataPointArticles);
              
              // Add days based on interval
              currentDate.setDate(currentDate.getDate() + interval);
            }
            
            // Create chart data object
            widget.chartData = {
              labels: labels,
              datasets: [{
                label: "mean",
                data: data,
                borderWidth: 1,
                fill: false,
                tension: 0.4,
                order: 1,
              },
              {
                label: "max",
                data: max,
                borderWidth: 1,
                pointRadius: 0,
                tension: 0.4,
                fill: '+1',
                order: 0,
              },
              {
                label: "min",
                data: min,
                borderWidth: 1,
                pointRadius: 0,
                tension: 0.4,
                fill: false,
                order: 0,
              }
            ]
            };
            widget.articles = articles;
            
          } catch (error) {
            console.error("Error creating chart data:", error); 
            // Update fallback data to use the new article format
            widget.chartData = {
              labels: ['Jan 1', 'Jan 2', 'Jan 3', 'Jan 4', 'Jan 5'],
              datasets: [{
                label: "mean",
                data: [0.5, 0.6, 0.4, 0.7, 0.5],
                backgroundColor: 'rgba(0, 0, 0, 0)',
                borderWidth: 1
              }]
            };
            widget.articles = [
                [
                  {
                    title: `Article about ${widget.query} on Jan 1`,
                    date: "2023-01-01",
                    url: "https://example.com/article/1",
                    id: "NEWS-001",
                    text: `Summary about ${widget.query} from Jan 1.`
                  }
                ],
                [
                  {
                    title: `Article about ${widget.query} on Jan 2`,
                    date: "2023-01-02", 
                    url: "https://example.com/article/2",
                    id: "NEWS-002",
                    text: `Summary about ${widget.query} from Jan 2.`
                  }
                ],
                [
                  {
                    title: `Article about ${widget.query} on Jan 3`,
                    date: "2023-01-03",
                    url: "https://example.com/article/3",
                    id: "NEWS-003",
                    text: `Summary about ${widget.query} from Jan 3.`
                  }
                ],
                [
                  {
                    title: `Article about ${widget.query} on Jan 4`,
                    date: "2023-01-04",
                    url: "https://example.com/article/4",
                    id: "NEWS-004",
                    text: `Summary about ${widget.query} from Jan 4.`
                  }
                ],
                [
                  {
                    title: `Article about ${widget.query} on Jan 5`,
                    date: "2023-01-05",
                    url: "https://example.com/article/5",
                    id: "NEWS-005",
                    text: `Summary about ${widget.query} from Jan 5.`
                  }
                ]
              ];
          }
          
          // Turn off loading state
          widget.isLoading = false;
          this.saveToLocalStorage(); // Save to localStorage once data is ready
        }, 1000);
      } else {
        // Use real API
        this.fetchForecast(widget)
          .then(() => {
            widget.isLoading = false;
            this.saveToLocalStorage();
          })
          .catch((error) => {
            console.error('Error fetching real data:', error);
            widget.isLoading = false;
            // Show error state in widget
            widget.errorMessage = "API request failed. Try again or switch to test data.";
            this.saveToLocalStorage();
          });
      }
    },

    async _fetchForecastApi(query, startDate, endDate) {

      try {
        const response = await axios.post(`${baseURL}/forecastv2`, {
          query: query,
          start_date: startDate,
          end_date: endDate
        });
        
        console.log('Server response:', response.data);
        return response.data;
        // return response.data.forecast;
      } catch (error) {
        console.error('Error fetching forecast data:', error);
        throw error; // Rethrow to allow proper error handling by caller
      }
      // return self.extractPercentage(answer);
    },

    extractPercentage(answer) {
      const result = answer.match(/Yes: ([0-9]+)%, No: ([0-9]+)%/);
      if (result && result.length > 1) {
        return parseInt(result[1], 10) / 100.0;
      }
      return answer; // Return original if no match
    },

    computeChartData(timeline) {
      const labels = [];
      const means = [];
      const upper_bounds = [];
      const lower_bounds = [];
      for (let i = 0; i < timeline.length; i++) {
        labels.push(timeline[i].date);
      }
      for (let i = 0; i < timeline.length; i++) {
        // Handle the case where results might be empty
        if (timeline[i].results && timeline[i].results.length > 0) {
          const results = timeline[i].results;
          
          // Calculate mean
          const sum = results.reduce((acc, val) => acc + val, 0);
          const mean = sum / results.length;
          const max = results.reduce((acc, val) => Math.max(acc, val), 0.0);
          const min = results.reduce((acc, val) => Math.min(acc, val), 1.0);
          means.push(mean);
          upper_bounds.push(max);
          lower_bounds.push(min);
        } else {
          means.push(0);
          upper_bounds.push(0);
          lower_bounds.push(0);
        }
      }
      // Format the data for the chart (format depends on API response)
      const chartData = {
        labels: labels,
        datasets: [{
          label: "mean",
          data: means,
          borderWidth: 1,
          tension: 0.4,
          fill: false,
          order: 1
        },
        {
          label: "max",
          data: upper_bounds,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          borderWidth: 1,
          pointRadius: 0,
          fill: '+1',
          tension: 0.4,
          order: 0
        },
        {
          label: "min",
          data: lower_bounds,
          backgroundColor: 'rgba(0, 0, 0, 0)',
          borderWidth: 1,
          pointRadius: 0,
          fill: false,
          tension: 0.4,
          order: 0
        }],
      };
      return chartData;
    },

    // Add method for real API calls
    async fetchForecast(widget) {      
      try {
        // Calculate the number of intervals
        const query = widget.query;
        const startDate = widget.startDate;
        const endDate = widget.endDate;
        const _startDate = new Date(startDate);
        const _endDate = new Date(endDate);
        var queryStartDate = new Date(startDate);
        queryStartDate.setDate(queryStartDate.getDate() - 10);
        const interval = widget.dayInterval;
        const msPerDay = 86400000;
        const numRuns = 3;

        // Calculate number of days between dates (inclusive)
        const daysDifference = Math.floor((_endDate - _startDate) / msPerDay) + 1;
        const intervals = Math.ceil(daysDifference / interval);
        // const currentQueryIndex = queryStore.queries.length - 1;
        var currentDate = new Date(_startDate);
        const timeline = [];
        const articles = [];
        widget.articles = articles;

        // Loop through each interval
        for (let i = 0; i < intervals; i++) {
          // const currentDate = new Date(startDate);
          const fmtCurrentDate = this.formatDate(currentDate);
          const fmtStartDate = this.formatDate(queryStartDate);
          
          // Create array of promises for parallel execution
          const runPromises = Array(numRuns).fill()
            .map(() => this._fetchForecastApi(query, fmtStartDate, fmtCurrentDate));
          
          try {
            // Wait for all promises to resolve
            const results = await Promise.all(runPromises);
            
            // Update store with new timeline data
            timeline.push({
              date: fmtCurrentDate,
              results: results.map((r) => this.extractPercentage(r.forecast))
            });
            console.log('search_results:', results[0].search_result.results);
            articles.push(results[0].search_result.results);
            widget.chartData = this.computeChartData(timeline, results.search_results);
            console.log(`Timeline updated for ${fmtCurrentDate}:`, results);
            if (widget.isLoading){
              widget.isLoading = false;
            }
          } catch (err) {
            console.error(`Error processing date ${fmtCurrentDate}:`, err);
          }
          // Increment day
          currentDate.setDate(currentDate.getDate() + interval);
          queryStartDate.setDate(queryStartDate.getDate() + interval);
        }
        this.saveToLocalStorage();

        // return data;
      } catch (error) {
        console.error('Error fetching data from API:', error);
        throw error;
      }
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
      // const startDate = widget.startDate ? new Date(widget.startDate) : null;
            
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

    // Update methods that check widget type
    ensureArticleWidgetsOnTop() {
      // First, separate widgets by type
      const articleWidgets = this.widgets.filter(w => w instanceof ArticleWidget);
      const chartWidgets = this.widgets.filter(w => w instanceof ChartWidget);
      
      // Rest of method remains similar, but using instanceof instead of flag
      // Get highest z-index among search widgets
      if (chartWidgets.length === 0 || articleWidgets.length === 0) {
        return; // Nothing to do if we only have one type
      }
      
      const highestSearchZIndex = Math.max(...chartWidgets.map(w => w.zIndex));
      
      // Check if any article widget has lower z-index than highest search widget
      const needsUpdate = articleWidgets.some(w => w.zIndex <= highestSearchZIndex);
      
      if (needsUpdate) {
        // Start assigning z-indices above the highest search widget
        let nextZIndex = highestSearchZIndex + 1;
        
        // Update article widgets with ascending z-indices
        articleWidgets.forEach(widget => {
          widget.zIndex = nextZIndex++;
        });
        
        // Update our highest z-index tracker
        this.highestZIndex = nextZIndex;
        
        // Save changes
        this.saveToLocalStorage();
      }
    },

    // Add this new method to remove associated article widgets
    removeAssociatedArticleWidgets(parentId) {
      // Find all article widgets with this parent ID
      const articleWidgetsToRemove = this.widgets.filter(widget => 
        this.isArticleWidget(widget) && widget.parentId === parentId
      );
      
      if (articleWidgetsToRemove.length === 0) return;
      
      // Remove each widget from the array
      articleWidgetsToRemove.forEach(widget => {
        const index = this.widgets.findIndex(w => w.id === widget.id);
        this.removeAssociatedSummaryWidgets(widget.id);
        if (index !== -1) {
          this.widgets.splice(index, 1);
        }
      });
      
      // Save state after removal
      this.saveToLocalStorage();
    },


    // Add method to remove summary widgets
    removeAssociatedSummaryWidgets(parentId) {
      const summaryWidgetsToRemove = this.widgets.filter(widget => 
        this.isArticleSummaryWidget(widget) && widget.parentId === parentId
      );
      
      if (summaryWidgetsToRemove.length === 0) return;
      
      summaryWidgetsToRemove.forEach(widget => {
        const index = this.widgets.findIndex(w => w.id === widget.id);
        if (index !== -1) {
          this.widgets.splice(index, 1);
        }
      });
      this.saveToLocalStorage();
    },

    showArticlesWidget(data, sourceWidget) {      
      // Get viewport dimensions for constraint checking
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      // Calculate position for new widget (offset from source widget)
      const offsetX = 0.5; // Offset to the right
      const offsetY = 1; // Offset downward

      // Get dashboard container position
      const dashboardContainer = document.querySelector('.dashboard-area');
      const containerRect = dashboardContainer.getBoundingClientRect();
      
      // Calculate new position, adjusting for the dashboard container's offset
      let newX = data.x - containerRect.left + offsetX;
      let newY = data.y - containerRect.top + offsetY;
      
      // Create the new widget with default dimensions
      const widgetWidth = 250;
      const widgetHeight = 350;

      // Ensure the widget stays within viewport bounds
      // Right edge constraint
      if (newX + widgetWidth > viewportWidth) {
        newX = viewportWidth - widgetWidth - 10;
      }
      
      // Bottom edge constraint
      if (newY + widgetHeight > viewportHeight) {
        newY = viewportHeight - widgetHeight - 10;
      }
      
      // Find the highest z-index among all widgets and add a large value to ensure it's on top
      // Use a base z-index that's higher than regular widgets
      const articleBaseZIndex = 10000; // Base z-index for article widgets
      const highestExistingZIndex = Math.max(...this.widgets.map(w => w.zIndex));
      const newZIndex = Math.max(highestExistingZIndex + 100, articleBaseZIndex);
      
      // Create an ArticleWidget instead of a generic object with a flag
      const articlesWidget = new ArticleWidget(
        this.nextWidgetId++,
        newX,
        newY,
        widgetWidth,
        widgetHeight,
        newZIndex,
        sourceWidget.query,
        data.dataPoint,
        data.value,
        data.articles,
        sourceWidget.id
      );
      
      this.widgets.push(articlesWidget);
      this.focusedWidgetId = articlesWidget.id;
    },
    
    // Add to methods section
    showArticleSummary(article, articleWidget) {
      // Calculate position to the right of the article widget
      const margin = -1;
      const newX = articleWidget.x + articleWidget.width + margin;
      const newY = articleWidget.y;
      
      // Default dimensions
      const summaryWidth = 300;
      const summaryHeight = articleWidget.height;
      
      // Check if there's already a summary widget for this article widget
      let summaryWidget = this.widgets.find(w => 
        this.isArticleSummaryWidget(w) && w.parentId === articleWidget.id
      );
      
      if (summaryWidget) {
        // Update existing widget
        summaryWidget.article = article;
        summaryWidget.x = newX;
        summaryWidget.y = newY;
        this.bringToFront(this.widgets.findIndex(w => w.id === summaryWidget.id));
      } else {
        // Create new summary widget
        summaryWidget = new ArticleSummaryWidget(
          this.nextWidgetId++,
          newX,
          newY,
          summaryWidth,
          summaryHeight,
          this.highestZIndex++,
          articleWidget.query,
          article,
          articleWidget.id
        );
        
        this.widgets.push(summaryWidget);
      }
      
      this.saveToLocalStorage();
    },

    // Add helper method for type checking
    isArticleSummaryWidget(widget) {
      try {
        return widget instanceof ArticleSummaryWidget;
      } catch (e) {
        // Fallback to property-based check
        return !!widget.article && !!widget.parentId;
      }
    },

    isArticleSelected(article, articleWidget) {
      // Check if there's a summary widget showing this article
      return this.widgets.some(w => 
        this.isArticleSummaryWidget(w) && 
        w.parentId === articleWidget.id && 
        w.article.newsId === article.newsId
      );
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
  --container-bg: #cccccc;
  --border-color: #000000;
  --text-color: #000000;
  --accent-color: #555555;
  --accent-hover: #333333;
  --grid-color: #cccccc;
  --line-color: #000000;
  /* --focus-color: #000000; */
  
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

  /* Responsive base sizes - adjust these to scale your entire UI */
  --base-font-size: 1rem;
  --base-unit: 0.25rem;
  --widget-min-width: 15rem;
  --widget-min-height: 10rem;
}

/* Responsive font size scaling based on viewport width */
@media (min-width: 2560px) {
  :root {
    --base-font-size: 1.2rem; /* Larger text on 4K screens */
    --base-unit: 0.3rem;
  }
}

@media (max-width: 1440px) {
  :root {
    --base-font-size: 0.9rem; /* Smaller text on smaller screens */
    --base-unit: 0.225rem;
  }
}

html {
  font-size: 16px; /* Base reference for rem units */
}

body {
  font-size: var(--base-font-size);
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
  padding-bottom: calc(2 * var(--base-unit));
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
  overflow: hidden;
  background-color: var(--primary-bg);
  color: var(--text-color);
  font-family: var(--mono-font);
  border: 1px solid var(--border-color);
}

/* Add to your existing styles */
.non-draggable .widget-header {
  pointer-events: auto; /* Allow clicks but not dragging */
  cursor: default; /* Change cursor to indicate it's not draggable */
}

/* Add this to your existing styles */
.widget-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: calc(100% - 2.5rem); /* Reserve space for the close button */
  margin-right: calc(1.25 * var(--base-unit));
  flex: 1; /* Take available space */
}

.widget-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 calc(2 * var(--base-unit));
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
  padding: calc(var(--base-unit)) calc(2 * var(--base-unit));
  background-color: var(--primary-bg); /* Match the main background */
  border-bottom: 1px solid var(--border-color);
  z-index: 1000;
  width: 100%;
  display: flex;
  align-items: center;
  height: calc(12 * var(--base-unit));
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
  width: calc(7 * var(--base-unit));
  height: calc(7 * var(--base-unit));
  background-color: var(--primary-bg);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 0;
  cursor: pointer;
}

.add-button:hover, .reset-button:hover {
  /* background-color: var(--accent-color); */
  background-color: var(--secondary-bg);
  /* color: var(--primary-bg); */
}

/* Add margin to reset button to create spacing */
.reset-button {
  margin-left: 8px; /* Add space between buttons */
}

/* Theme toggle */
.toggle-group {
  display: flex;
  align-items: center;
  margin-left: auto;
}

.toggle-container {
  display: flex;
  align-items: center;
  margin-left: auto;
}

.toggle-label {
  margin: 0 8px;
}

/* Enhanced toggle icons */
.toggle-icon {
  margin: 0 8px;
  color: var(--text-color);
  cursor: pointer;
  opacity: 0.5;
  transition: opacity 0.2s, transform 0.2s;
  width: calc(5 * var(--base-unit));
  height: calc(5 * var(--base-unit));
}

.toggle-icon:hover {
  opacity: 0.8;
}

.toggle-icon.active {
  opacity: 1;
}

/* Square Switch - Wireframe style */
.square-switch {
  position: relative;
  display: inline-block;
  width: calc(8 * var(--base-unit));
  height: calc(5 * var(--base-unit));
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
  width: calc(3 * var(--base-unit));
  height: calc(3 * var(--base-unit));
  /* height: 10px; /* Reduced from 14px */
  /* width: 10px; Reduced from 14px */
  left: calc(0.75 * var(--base-unit));
  bottom: calc(0.75 * var(--base-unit));
  background-color: #000000; /* Black slider handle for better contrast */
  border-radius: 0;
  transition: none;
}

/* Medium grey background when checked */
/* .dark-mode .square-slider {
  background-color: var(--accent-color); 
} */

input:checked + .square-slider:before {
  transform: translateX(calc(3 * var(--base-unit)));
  /* background-color: #ffffff; White slider handle when checked */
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

.widget-focused .widget-header{
  background-color: #000000; /* Black background */

}

/* Widget header - higher contrast */
.widget-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  background-color: var(--accent-color); /* Black background */
  color: #ffffff; /* White text */
  border-bottom: 1px solid var(--border-color);
  cursor: move;
  user-select: none;
  height: calc(8 * var(--base-unit));
}

.widget-header h3 {
  margin: 0;
  font-weight: normal;
  color: #ffffff; /* Ensure text is white */
  font-size: calc(var(--base-font-size));
  letter-spacing: -0.5px; /* Tighten spacing if needed */
}

.widget-content {
  position: relative;
  flex: 1;
  padding: calc(2 * var(--base-unit)) calc(2 * var(--base-unit)) calc(3 * var(--base-unit));
  /* padding: 8px 8px 12px 8px; */
  overflow: auto;
  display: flex;
  flex-direction: column;
}

/* Search container and input styling */
.search-container {
  position: relative;
  display: flex;
  width: 100%;
  /* min-height: 24px;*/
  min-height: calc(6 * var(--base-unit));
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
  padding: calc(var(--base-unit));
  font-size: calc(var(--base-font-size));
  border-top: 0px;
}

/* Settings row spacing */
.settings-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: calc(var(--base-unit));
  margin-bottom: calc(var(--base-unit));
  gap: calc(2 * var(--base-unit));
  font-size: calc(0.75 * var(--base-font-size));
}

/* Date input base styles */
.date-input {
  width: calc(21 * var(--base-unit));
  height: calc(5.5 * var(--base-unit));
  border: 1px solid var(--border-color);
  background-color: var(--primary-bg);
  color: var(--text-color);
  font-family: var(--mono-font);
  font-size: calc(0.75 * var(--base-font-size));
  padding: 0 calc(var(--base-unit));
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
  width: calc(15 * var(--base-unit));
  height: calc(5.5 * var(--base-unit));
  border: 1px solid var(--border-color);
  background-color: var(--primary-bg);
  color: var(--text-color);
  font-family: var(--mono-font);
  font-size: calc(0.75 * var(--base-font-size));
  padding: 0 calc(var(--base-unit));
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
  /* padding: 4px 24px 4px 4px !important; Extra padding on right for button */
  padding: calc(var(--base-unit)) calc(6 * var(--base-unit)) calc(var(--base-unit)) calc(var(--base-unit)) !important;
  border: 1px solid var(--border-color);
  border-radius: 0;
  background-color: var(--primary-bg);
  color: var(--text-color);
  font-family: var(--mono-font);
  resize: none; /* Prevent manual resizing */
  font-size: calc(var(--base-font-size));
  box-sizing: border-box; /* Ensure padding is included in width */
}

/* Enter button inside input */
.enter-btn {
  position: absolute;
  right: 0;
  top: 0;
  height: 100%;
  /* height: 24px; Fixed height for button */
  /* width: 24px; */
  width: calc(6 * var(--base-unit));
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
  margin-top: calc(var(--base-unit));
  width: 100%;
  flex: 1; /* Take up remaining space */
  min-height: calc(25 * var(--base-unit));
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
  width: calc(2 * var(--base-unit));
  height: calc(2 * var(--base-unit));
  margin: 0 calc(var(--base-unit));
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
  width: calc(5 * var(--base-unit));
  height: calc(5 * var(--base-unit));
  line-height: calc(4 * var(--base-unit));
  text-align: center;
  font-size: calc(1.5 * var(--base-font-size));
  cursor: pointer;
  padding: 0;
}

/* Submit button */
.submit-btn {
  margin-top: calc(var(--base-unit));
  padding: calc(var(--base-unit)) calc(2 * var(--base-unit));
  background-color: var(--primary-bg);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 0;
  cursor: pointer;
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
  outline: none;
}

input[type="number"] {
  border-radius: 0;
}

/* Query display when not editing */
.query-display {
  display: flex;
  align-items: center;
  padding: calc(var(--base-unit)) calc(1.5 * var(--base-unit));
  border: 1px solid transparent;
  cursor: pointer;
  font-family: var(--mono-font);
  font-size: calc(var(--base-font-size));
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
  margin-top: calc(0.5 * var(--base-unit));
  width: 100%;
  flex: 1; /* Take up remaining space */
  min-height: calc(25 * var(--base-unit));
  position: relative;
}

/* Resize handle */
.resize-handle {
  position: absolute;
  bottom: 0;
  right: 0;
  width: calc(3 * var(--base-unit));
  height: calc(3 * var(--base-unit));
  cursor: nwse-resize;
  /* background: var(--accent-color); */
  background: linear-gradient(135deg, transparent 50%, var(--accent-color) 50%, var(--accent-color) 100%);
  border-radius: 0;
}

.widget-focused .resize-handle {
  background: linear-gradient(135deg, transparent 50%, var(--border-color) 50%, var(--border-color) 100%);
}

/* Article widget styles */

.articles-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
  /* position: absolute; */
}

/* Make article widget header more prominent since it now contains the key info */
.article-widget .widget-header h3 {
  /* background-color: var(--accent-color); */
  font-size: calc(0.8 * var(--base-font-size));
}

/* .dark-mode .article-widget .widget-header {
  background-color: var(--dark-accent-color);
} */

/* .article-header {
  padding: calc(var(--base-unit)) calc(2 * var(--base-unit));
  border-bottom: 1px solid var(--border-color);
  margin-bottom: calc(2 * var(--base-unit));
}

.article-header h4 {
  margin: 0;
  font-size: calc(0.85 * var(--base-font-size));
  font-weight: normal;
} */

.article-list {
  flex: 1;
  overflow-y: auto;
  padding: 0 calc(0 * var(--base-unit));
}

.article-item {
  padding: calc(1 * var(--base-unit));
  margin-bottom: calc(1 * var(--base-unit));
  font-size: calc(0.8 * var(--base-font-size));
  cursor: pointer;
  transition: background-color 0.1s, border-left-color 0.2s;
  overflow-wrap: break-word; 
}

.article-item:hover {
  background-color: var(--secondary-bg);
}

.article-selected {
  border-left-color: var(--accent-color);
  background-color: var(--secondary-bg);
}

.dark-mode .article-item:hover {
  background-color: var(--dark-secondary-bg);
}

.dark-mode .article-selected {
  border-left-color: var(--dark-accent-color);
  background-color: var(--dark-secondary-bg);
}

.no-articles {
  text-align: center;
  padding: calc(4 * var(--base-unit));
  color: var(--accent-color);
  font-style: italic;
}


/* Article Summary Widget styles */
.article-summary-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow-y: auto;
  padding: calc(3 * var(--base-unit));
}

/* Make article widget header more prominent since it now contains the key info */
.article-summary-widget .widget-header h3 {
  /* background-color: var(--accent-color); */
  font-size: calc(0.8 * var(--base-font-size));
}

.article-summary-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.summary-title {
  font-size: calc(1.1 * var(--base-font-size));
  margin-top: 0;
  margin-bottom: calc(2 * var(--base-unit));
  line-height: 1.4;
}

.summary-meta {
  font-size: calc(0.75 * var(--base-font-size));
  color: var(--accent-color);
  margin-bottom: calc(3 * var(--base-unit));
}

.summary-text {
  flex: 1;
  line-height: 1.5;
  margin: 0;
  font-size: calc(0.75 * var(--base-font-size));
}

.summary-actions {
  margin-top: calc(4 * var(--base-unit));
  text-align: right;
}

.learn-more-link {
  display: inline-block;
  color: var(--text-color);
  text-decoration: none;
  padding: calc(1 * var(--base-unit)) calc(1.5 * var(--base-unit));
  border: 1px solid var(--border-color);
  transition: background-color 0.2s;
  font-size: calc(0.75 * var(--base-font-size));
}

.learn-more-link:hover {
  background-color: var(--secondary-bg);
}

.dark-mode .learn-more-link {
  color: var(--dark-text-color);
  border: 1px solid var(--dark-border-color);
}

.dark-mode .learn-more-link:hover {
  background-color: var(--dark-secondary-bg);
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
  /* background-color: var(--dark-secondary-bg); */
  /* background-color: var(--dark-accent-color); */
  background-color: var(--dark-secondary-bg);
  border-color: var(--dark-border-color);
}

.dark-mode .widget-focused .widget-header {
  background-color: var(--dark-accent-color);
  /* background-color: var(--dark-secondary-bg); */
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
  /* background-color: var(--dark-secondary-bg); */
  color: var(--dark-text-color);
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

/* .dark-mode input:checked + .square-slider:before {
  background-color: var(--dark-text-color);
} */

.dark-mode input[type="text"] {
  background-color: var(--dark-primary-bg);
  color: var(--dark-text-color);
  border-color: var(--dark-border-color);
}

.dark-mode .loading-dot {
  background-color: var(--dark-text-color);
}

.dark-mode .resize-handle {
  background: linear-gradient(135deg, transparent 50%, var(--dark-grid-color) 50%, var(--dark-grid-color) 100%);
}

.dark-mode .widget-focused .resize-handle {
  background: linear-gradient(135deg, transparent 50%, var(--dark-accent-color) 50%, var(--dark-accent-color) 100%);
}
</style>