<template>
  <div class="tw-flex tw-justify-center tw-items-center tw-bg-gray-100">
    <div class="tw-w-full tw-max-w-2xl tw-flex tw-space-x-4 tw-bg-white tw-shadow-lg tw-p-4">
      <input
        v-model="query"
        type="text"
        placeholder="Enter your search query"
        class="tw-flex-grow tw-py-4 tw-px-6 tw-text-xl tw-border-none tw-focus:outline-none"
      />
      <button
        @click="handleSearch"
        class="tw-py-4 tw-px-8 tw-bg-blue-500 tw-text-white tw-text-xl tw-font-semibold tw-rounded-full tw-hover:bg-blue-600 tw-focus:ring-4 tw-focus:ring-blue-300"
      >
        Search
      </button>
    </div>
    <div>
      <div class="form-group">
        <label for="start-date">News Start Date:</label>
        <input
          type="date"
          id="start-date"
          v-model="startDate"
          required
        />
      </div>

      <div class="form-group">
        <label for="start-date">Eval Start Date:</label>
        <input
          type="date"
          id="eval-start-date"
          v-model="evalStartDate"
          required
        />
      </div>

      <div class="form-group">
        <label for="end-date">End Date:</label>
        <input
          type="date"
          id="end-date"
          v-model="endDate"
          required
        />
      </div>

      <div class="form-group">
        <label for="day-interval">Eval Day Interval:</label>
        <input
          type="number"
          id="day-interval"
          v-model="dayInterval"
          min="1"
          placeholder="Enter day interval"
          required
        />
      </div>

      <div class="form-group">
        <label for="day-interval">Num Runs:</label>
        <input
          type="number"
          id="num-runs"
          v-model="numRuns"
          min="1"
          placeholder="Enter number of runs"
          required
        />
      </div>
    </div>
  </div>
</template>


<script setup>
import { ref } from 'vue';
import { useQueryStore } from '@/stores/queryStore';
import axios from 'axios';

// Store and environment setup
const queryStore = useQueryStore();
const baseURL = import.meta.env.VITE_API_BASE_URL || 'api';

// Reactive form data
const query = ref('');
const today = new Date();

// Helper function to format date to YYYY-MM-DD
const formatDate = (date) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Date initialization with more readable approach
const defaultStartDate = new Date(today);
defaultStartDate.setUTCMonth(9); // October (0-indexed)
defaultStartDate.setUTCDate(12);
defaultStartDate.setUTCFullYear(2024);

const defaultEndDate = new Date(today);
defaultEndDate.setUTCMonth(10); // November (0-indexed)
defaultEndDate.setUTCDate(12);
defaultEndDate.setUTCFullYear(2024);

const defaultEvalStartDate = new Date(today);
defaultEvalStartDate.setUTCMonth(10); // November (0-indexed)
defaultEvalStartDate.setUTCDate(1);
defaultEvalStartDate.setUTCFullYear(2024);

// Reactive refs for form fields
const startDate = ref(formatDate(defaultStartDate));
const evalStartDate = ref(formatDate(defaultEvalStartDate));
const endDate = ref(formatDate(defaultEndDate));
const dayInterval = ref(1);
const numRuns = ref(10);

// API interaction functions
async function fetchForecast(question, startDate, endDate) {
  try {
    const response = await axios.post(`${baseURL}/forecastv2`, {
      question,
      start_date: startDate,
      end_date: endDate
    });
    
    console.log('Server response:', response.data);
    return response.data.forecast;
  } catch (error) {
    console.error('Error fetching forecast data:', error);
    throw error; // Rethrow to allow proper error handling by caller
  }
}

function extractPercentage(answer) {
  const result = answer.match(/Yes: ([0-9]+)%, No: ([0-9]+)%/);
  if (result && result.length > 1) {
    return parseInt(result[1], 10) / 100.0;
  }
  return answer; // Return original if no match
}

async function fetchDayForecast(questionText, startDateStr, endDateStr) {
  const answer = await fetchForecast(questionText, startDateStr, endDateStr);
  return extractPercentage(answer);
}

// Main search function
async function handleSearch() {
  if (!query.value.trim()) return;
  
  try {
    // Get initial forecast
    const answer = await fetchForecast(query.value, startDate.value, endDate.value);
    const percent = extractPercentage(answer);
    
    // Add the query and probability to the store
    queryStore.addQuery(query.value, answer, percent, []);
    
    // Calculate the number of intervals
    const _startDate = new Date(evalStartDate.value);
    const _endDate = new Date(endDate.value);
    const interval = dayInterval.value;
    const msPerDay = 86400000;

    // Calculate number of days between dates (inclusive)
    const daysDifference = Math.floor((_endDate - _startDate) / msPerDay) + 1;
    const intervals = Math.ceil(daysDifference / interval);
    const currentQueryIndex = queryStore.queries.length - 1;
    var currentDate = new Date(_startDate);

    // Loop through each interval
    for (let i = 0; i < intervals; i++) {
      // const currentDate = new Date(startDate);
      const formattedDate = formatDate(currentDate);
      
      // Create array of promises for parallel execution
      const runPromises = Array(numRuns.value).fill()
        .map(() => fetchDayForecast(query.value, startDate.value, formattedDate));
      
      try {
        // Wait for all promises to resolve
        const results = await Promise.all(runPromises);
        
        // Update store with new timeline data
        queryStore.queries[currentQueryIndex].timeline.push({
          date: formattedDate,
          results: results
        });
        console.log(`Timeline updated for ${formattedDate}:`, results);
      } catch (err) {
        console.error(`Error processing date ${formattedDate}:`, err);
      }
      // Increment day
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // Clear the input field after successful processing
    query.value = '';
    
  } catch (error) {
    console.error('Search operation failed:', error);
    // You might want to add user-facing error handling here
  }
}
</script>