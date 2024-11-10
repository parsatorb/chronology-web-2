<template>
  <div class="timeline-chart">
    <h2>RAG Probability Trend</h2>
    <Line :data="chartData" :options="options" />
  </div>
</template>

<script setup>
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

// Update the chart when the queries change
watch(
  () => queryStore.queries,
  () => {
    simulateData(); // Simulate new data whenever a query is added
  },
  { deep: true, immediate: true }
);

// Update chart when queries change
// watch(
//   () => queryStore.queries,
//   (newQueries) => {
//     chartData.value.labels = newQueries.map(q => q.createdAt);
//     chartData.value.datasets[0].data = newQueries.map(q => q.probability || 0);
//   },
//   { deep: true }
// );
</script>


<style scoped>
.timeline-chart {
  margin-top: 2rem;
  background: #fff;
  padding: 1rem;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}
</style>

