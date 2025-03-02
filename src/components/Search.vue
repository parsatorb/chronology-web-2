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
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Date initialization with more readable approach
const defaultStartDate = new Date(today);
defaultStartDate.setMonth(9); // October (0-indexed)
defaultStartDate.setDate(12);

const defaultEndDate = new Date(today);
defaultEndDate.setMonth(10); // November (0-indexed)
defaultEndDate.setDate(12);

const defaultEvalStartDate = new Date(today);
defaultEvalStartDate.setMonth(10); // November (0-indexed)
defaultEvalStartDate.setDate(1);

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
    
    // Calculate timeline parameters
    const evalStartTime = new Date(evalStartDate.value).getTime();
    const evalEndTime = new Date(endDate.value).getTime();
    const msPerDay = 86400000;
    const intervalMs = dayInterval.value * msPerDay;
    const currentQueryIndex = queryStore.queries.length - 1;
    
    // Process each day in the evaluation period
    for (let currentTime = evalStartTime; currentTime <= evalEndTime; currentTime += intervalMs) {
      const currentDate = new Date(currentTime);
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
    }
    
    // Clear the input field after successful processing
    query.value = '';
    
  } catch (error) {
    console.error('Search operation failed:', error);
    // You might want to add user-facing error handling here
  }
}
</script>

<!-- <script setup>
import { ref } from 'vue';
import { useQueryStore } from '@/stores/queryStore';
import axios from 'axios';
import async from 'async';

const query = ref('');
const probability = ref(0);
const queryStore = useQueryStore();
const baseURL = import.meta.env.VITE_API_BASE_URL || 'api'

// Helper function to format date to YYYY-MM-DD
const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Default start date: one month prior to today
const today = new Date();
const defaultStartDate = new Date();
const defaultEvalStartDate = new Date();
const defaultEndDate = new Date();
defaultStartDate.setMonth(today.getMonth() - 1);
defaultStartDate.setMonth(9);
defaultStartDate.setDate(12);
defaultEndDate.setMonth(10);
defaultEndDate.setDate(12);
defaultEvalStartDate.setMonth(10);
defaultEvalStartDate.setDate(1);

// Reactive data for form fields
const startDate = ref(formatDate(defaultStartDate)); // Default to one month prior
const evalStartDate = ref(formatDate(defaultEvalStartDate)); // Default to one month prior
const endDate = ref(formatDate(defaultEndDate)); // Default to today
const dayInterval = ref(1); // Default day interval
const numRuns = ref(10); // Default day interval

async function runCompletion(question, start_date, end_date) {
  try {
    // Make a request to the proxy endpoint on your server
    console.log(start_date);
    console.log(end_date);
    const response = await axios.post(`${baseURL}/forecastv2`, {
      question: question,
      start_date: start_date,
      end_date: end_date
    });
    console.log('Server response:', response.data); // Log for debugging
    return response.data["forecast"];
  } catch (error) {
    console.error('Error fetching data:', error);
  }
}
// runCompletion("Will Biden become the 47th president of the USA?");

function getPercentage(answer) {
    const result = answer.match("Yes: ([0-9]+)%, No: ([0-9]+)%");
    console.log(result);
    if (result) {
        if (result.length > 1) { return parseInt(result[1]) / 100.0;}
    }
    return answer;
}

async function searchForDay(q, startDateStr, endDateStr){
  const answer = await runCompletion(query.value, startDateStr, endDateStr);
  return getPercentage(answer);
}

async function handleSearch() {
  if (query.value.trim()) {
    // Simulate fetching or calculating the answer
    const answer = await runCompletion(query.value, startDate.value,
    endDate.value);
    const percent = getPercentage(answer);

    // Add the query and probability to the store
    queryStore.addQuery(query.value, answer, percent, []);

    // Eval time period.
    const timespan = new Date(endDate.value).getTime() - new Date(evalStartDate.value).getTime();
    const msPerDay = 86400000;
    const numDays = timespan / dayInterval.value / msPerDay + 1;
    const runs = new Array(numRuns.value);
    console.log(endDate.value, evalStartDate.value)
    console.log('timespan', timespan, dayInterval, msPerDay);
    console.log('num days', numDays);
    for (var i = 0; i < numDays; i++) {
        console.log(i);
        // Launch multiple searches in parallel.
        // In the future we can make this loop parallel too.
        const curDate = new Date(new Date(evalStartDate.value).getTime() + i * msPerDay);
        console.log('curDate', curDate);
        console.log('query', query.value);
        const endDateStr = curDate.getUTCFullYear() + '-' + (curDate.getUTCMonth() + 1) + '-' + curDate.getUTCDate();
        const q = query.value;
        const startDateStr = startDate.value;
        async function _searchForDay(x){
          return searchForDay(q, startDateStr, endDateStr);
        }

        // Concatenate multiple runs together.
        async.concat(runs, _searchForDay, function(err, results) {
           if (err) {
             console.log(err);
           } else {
             console.log(results);
             console.log(queryStore);
             // Add new data points to the timeline.
             queryStore.queries[queryStore.length - 1].timeline.push({'date': curDate.value, 'results': results});
             console.log('new timeline:');
             console.log(queryStore.queries[queryStore.length - 1].timeline);
        }});
    }

    // Clear the input fields
    query.value = '';
  }
}
</script> -->
