<template>
  <div class="timeline-chart">
    <h2>{{ currentQueryText }} - Probability Trend</h2>
    <Line :data="chartData" :options="options" />
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue';
import { Line } from 'vue-chartjs';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler,  // Added Filler plugin for area between lines
} from 'chart.js';
import { useQueryStore } from '@/stores/queryStore';

// Register the components needed by Chart.js
ChartJS.register(
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler   // Register the Filler plugin
);

const queryStore = useQueryStore();
const chartKey = ref(0); // Add a key to force chart re-render

// Create a computed property for the current timeline
const currentTimeline = computed(() => {
  if (queryStore.queries.length > 0) {
    return queryStore.queries[queryStore.queries.length - 1].timeline;
  }
  return [];
});

const chartData = ref({
  labels: [],
  datasets: [
    {
      label: 'Average Probability',
      data: [],
      borderColor: '#42A5F5',
      backgroundColor: 'rgba(66, 165, 245, 0.8)',
      borderWidth: 2,
      pointRadius: 3,
      tension: 0.4,
      fill: false,
      order: 1,  // Ensure the line is drawn on top
    },
    {
      label: 'Upper Bound',
      data: [],
      borderColor: 'rgba(66, 165, 245, 0.3)',
      borderWidth: 1,
      pointRadius: 0,
      tension: 0.4,
      fill: '+2',  // Fill to the lower bound
      backgroundColor: 'rgba(66, 165, 245, 0.2)',
      order: 0,
    },
    {
      label: 'Lower Bound',
      data: [],
      borderColor: 'rgba(66, 165, 245, 0.3)',
      borderWidth: 1,
      pointRadius: 0,
      tension: 0.4,
      fill: false,
      order: 0,
    }
  ],
});

const options = {
  responsive: true,
  plugins: {
    legend: {
      display: true,
      labels: {
        filter: (legendItem) => {
          // Only show the average in the legend
          return legendItem.text === 'Average Probability';
        }
      }
    },
    tooltip: {
      callbacks: {
        label: function(context) {
          // Show all three values in the tooltip
          const dataIndex = context.dataIndex;
          const datasetIndex = context.datasetIndex;
          const labels = ['Average', 'Upper Bound', 'Lower Bound'];
          
          if (datasetIndex === 0) {
            const avg = chartData.value.datasets[0].data[dataIndex];
            const upper = chartData.value.datasets[1].data[dataIndex];
            const lower = chartData.value.datasets[2].data[dataIndex];
            
            return [
              `Average: ${avg.toFixed(1)}%`,
              `Upper Bound: ${upper.toFixed(1)}%`,
              `Lower Bound: ${lower.toFixed(1)}%`
            ];
          }
          return '';
        }
      }
    }
  },
  scales: {
    x: {
      title: {
        display: true,
        text: 'Days',
      },
    },
    y: {
      title: {
        display: true,
        text: 'Probability (%)',
      },
      min: 0,
      max: 100,
    },
  },
};

// Add this with your other computed properties
const currentQueryText = computed(() => {
  if (queryStore.queries.length > 0) {
    return queryStore.queries[queryStore.queries.length - 1].question || 'Question';
  }
  return 'Question'; // Default text when no query exists
});

// Simulate the data for the chart
function simulateData() {
  const simulatedData = [];
  const upperBound = [];
  const lowerBound = [];
  const labels = [];
  let probability = 50; // Start with an initial probability of 50%

  for (let i = 0; i < 10; i++) {
    const randomChange = Math.random() * 10 - 5; // Simulate random changes between -5% and +5%
    probability = Math.max(0, Math.min(100, probability + randomChange)); // Keep probability between 0% and 100%
    
    // Add standard error bands (random for simulation)
    const stderr = Math.random() * 10 + 5; // Random standard error between 5-15%
    
    simulatedData.push(probability);
    upperBound.push(Math.min(100, probability + stderr));
    lowerBound.push(Math.max(0, probability - stderr));
    
    labels.push(`Day ${i + 1}`);
  }

  chartData.value.labels = labels;
  chartData.value.datasets[0].data = simulatedData;
  chartData.value.datasets[1].data = upperBound;
  chartData.value.datasets[2].data = lowerBound;
  
  // Force re-render
  chartKey.value++;
}

function calculateStandardError(values) {
  if (!values || values.length <= 1) return 0;
  
  // Calculate mean
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  
  // Calculate sum of squared differences from mean
  const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
  const sumSquaredDiffs = squaredDiffs.reduce((sum, val) => sum + val, 0);
  
  // Calculate standard deviation
  const stdDev = Math.sqrt(sumSquaredDiffs / (values.length - 1));
  
  // Calculate standard error
  const stdError = stdDev / Math.sqrt(values.length);
  
  return stdError;
}

function plotTimeline(timeline) {
  if (!timeline || timeline.length === 0) {
    simulateData();
    return;
  }
  
  const means = [];
  const upperBounds = [];
  const lowerBounds = [];
  const labels = [];
  
  for (let i = 0; i < timeline.length; i++) {
    labels.push(timeline[i].date);
    
    // Handle the case where results might be empty
    if (timeline[i].results && timeline[i].results.length > 0) {
      const results = timeline[i].results;
      
      // Calculate mean
      const sum = results.reduce((acc, val) => acc + val, 0);
      const mean = sum / results.length;
      means.push(mean * 100); // Convert to percentage
      
      // Calculate standard error for this point
      const stdError = calculateStandardError(results) * 100; // Convert to percentage
      
      // Calculate upper and lower bounds (mean ± stderr)
      upperBounds.push(Math.min(100, mean * 100 + stdError));
      lowerBounds.push(Math.max(0, mean * 100 - stdError));
    } else {
      means.push(0);
      upperBounds.push(0);
      lowerBounds.push(0);
    }
  }
  
  // Create a completely new object for chartData to ensure reactivity
  chartData.value = {
    labels: labels,
    datasets: [
      {
        label: 'Average Probability',
        data: means,
        borderColor: '#42A5F5',
        backgroundColor: 'rgba(66, 165, 245, 0.8)',
        borderWidth: 2,
        pointRadius: 3,
        tension: 0.4,
        fill: false,
        order: 1,
      },
      {
        label: 'Upper Bound',
        data: upperBounds,
        borderColor: 'rgba(66, 165, 245, 0.3)',
        borderWidth: 1,
        pointRadius: 0,
        tension: 0.4,
        fill: '+2',
        backgroundColor: 'rgba(66, 165, 245, 0.2)',
        order: 0,
      },
      {
        label: 'Lower Bound',
        data: lowerBounds,
        borderColor: 'rgba(66, 165, 245, 0.3)',
        borderWidth: 1,
        pointRadius: 0,
        tension: 0.4,
        fill: false,
        order: 0,
      }
    ],
  };
  
  // Force re-render
  chartKey.value++;
}

// Watch for changes to the timeline
watch(
  currentTimeline,
  (newTimeline) => {
    plotTimeline(newTimeline);
  },
  { deep: true, immediate: true }
);

// Also watch the queries length to catch new queries
watch(
  () => queryStore.queries.length,
  () => {
    if (queryStore.queries.length > 0) {
      plotTimeline(queryStore.queries[queryStore.queries.length - 1].timeline);
    } else {
      simulateData();
    }
  }
);
</script>

<!-- <script setup>
import { ref, watch, computed } from 'vue';
import { Line } from 'vue-chartjs';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from 'chart.js';
import { useQueryStore } from '@/stores/queryStore';

// Register the components needed by Chart.js
ChartJS.register(
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement
);

const queryStore = useQueryStore();
const chartKey = ref(0); // Add a key to force chart re-render

// Create a computed property for the current timeline
const currentTimeline = computed(() => {
  if (queryStore.queries.length > 0) {
    return queryStore.queries[queryStore.queries.length - 1].timeline;
  }
  return [];
});

const chartData = ref({
  labels: [],
  datasets: [
    {
      label: 'Probability (%) Over Time',
      data: [],
      borderColor: '#42A5F5',
      backgroundColor: 'rgba(66, 165, 245, 0.5)',
      fill: true,
    },
  ],
});

const options = {
  responsive: true,
  plugins: {
    legend: {
      display: true,
    },
  },
  scales: {
    x: {
      title: {
        display: true,
        text: 'Days',
      },
    },
    y: {
      title: {
        display: true,
        text: 'Probability (%)',
      },
      min: 0,
      max: 100,
    },
  },
};

// Simulate the data for the chart
function simulateData() {
  const simulatedData = [];
  const labels = [];
  let probability = 50; // Start with an initial probability of 50%

  for (let i = 0; i < 10; i++) {
    const randomChange = Math.random() * 10 - 5; // Simulate random changes between -5% and +5%
    probability = Math.max(0, Math.min(100, probability + randomChange)); // Keep probability between 0% and 100%
    simulatedData.push(probability);
    labels.push(`Day ${i + 1}`);
  }

  chartData.value.labels = labels;
  chartData.value.datasets[0].data = simulatedData;
  
  // Force re-render
  chartKey.value++;
}

function plotTimeline(timeline) {
  if (!timeline || timeline.length === 0) {
    simulateData();
    return;
  }
  
  // TODO: show variance in the plot.
  const avg = [];
  const labels = [];
  
  for (let i = 0; i < timeline.length; i++) {
    labels.push(timeline[i].date);
    // Handle the case where results might be empty
    if (timeline[i].results && timeline[i].results.length > 0) {
      const sum = timeline[i].results.reduce((accumulator, currentValue) => accumulator + currentValue, 0);
      avg.push(sum / timeline[i].results.length * 100.0);
    } else {
      avg.push(0.0); // Default value if no results
    }
  }
  
  // Create a completely new object for chartData to ensure reactivity
  chartData.value = {
    labels: labels,
    datasets: [
      {
        label: 'Probability (%) Over Time',
        data: avg,
        borderColor: '#42A5F5',
        backgroundColor: 'rgba(66, 165, 245, 0.5)',
        fill: true,
      },
    ],
  };
  
  // Force re-render
  chartKey.value++;
}

// Watch for changes to the timeline
watch(
  currentTimeline,
  (newTimeline) => {
    plotTimeline(newTimeline);
  },
  { deep: true, immediate: true }
);

// Also watch the queries length to catch new queries
watch(
  () => queryStore.queries.length,
  () => {
    if (queryStore.queries.length > 0) {
      plotTimeline(queryStore.queries[queryStore.queries.length - 1].timeline);
    } else {
      simulateData();
    }
  }
);
</script> -->

<!-- <script setup>
import { ref, watch } from 'vue';
import { Line } from 'vue-chartjs';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from 'chart.js';
import { useQueryStore } from '@/stores/queryStore';

// Register the components needed by Chart.js
ChartJS.register(
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement
);

const queryStore = useQueryStore();
const chartData = ref({
  labels: [],
  datasets: [
    {
      label: 'Probability (%) Over Time',
      data: [],
      borderColor: '#42A5F5',
      backgroundColor: 'rgba(66, 165, 245, 0.5)',
      fill: true,
    },
  ],
});
const options = {
  responsive: true,
  plugins: {
    legend: {
      display: true,
    },
  },
  scales: {
    x: {
      title: {
        display: true,
        text: 'Days',
      },
    },
    y: {
      title: {
        display: true,
        text: 'Probability (%)',
      },
      min: 0,
      max: 100,
    },
  },
};

// Simulate the data for the chart
function simulateData() {
  const simulatedData = [];
  const labels = [];
  let probability = 50; // Start with an initial probability of 50%

  for (let i = 0; i < 10; i++) {
    const randomChange = Math.random() * 10 - 5; // Simulate random changes between -5% and +5%
    probability = Math.max(0, Math.min(100, probability + randomChange)); // Keep probability between 0% and 100%
    simulatedData.push(probability);
    labels.push(`Day ${i + 1}`);
  }

  chartData.value.labels = labels;
  chartData.value.datasets[0].data = simulatedData;

  console.log('Simulated Data:', simulatedData);
  console.log('Labels:', labels);
}

function plotTimeline(timeline) {
  // TODO: show variance in the plot.
  const avg = [];
  const labels = [];
  for (let i = 0; i < timeline.length; i++) {
    labels.push(timeline[i].date);
    const sum = timeline[i].results.reduce((accumulator, currentValue) => accumulator + currentValue, 0);
    avg.push(sum / timeline[i].results.length);
  }
  chartData.value.labels = labels;
  chartData.value.datasets[0].data = avg;
  console.log('Data:', avg);
  console.log('Labels:', labels);
}

// Update the chart when the queries change
watch(
  () => queryStore.queries,
  () => {
    if (queryStore.queries.length > 0){
      // Show the latest results.
      plotTimeline(queryStore.queries[queryStore.queries.length - 1].timeline);
    }
    else {
      // Show a synthetic timeline.
      simulateData();
    }
  },
  { deep: true, immediate: true }
);
</script>
 -->

<style scoped>
.timeline-chart {
  margin-top: 2rem;
  background: #fff;
  padding: 1rem;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}
</style>

