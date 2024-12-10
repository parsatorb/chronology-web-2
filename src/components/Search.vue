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

async function handleSearch() {
  if (query.value.trim()) {
    // Simulate fetching or calculating the answer
    const answer = await runCompletion(query.value, startDate.value,
    endDate.value);
    const percent = getPercentage(answer);
    // const answer = `The probability of "${query.value}" happening is % as of now.`;

    // Add the query and probability to the store
    queryStore.addQuery(query.value, answer, percent);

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

        async function searchForDay(x){
            const d = new Date(new Date(evalStartDate.value).getTime() + i * msPerDay);
            console.log('d', d);
            console.log('query', query.value);
			const newEndDate = d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate();
            const answer = await runCompletion(query.value, startDate.value, newEndDate);
            return getPercentage(answer);
        }
        async.concat(runs, searchForDay, function(err, results) {
           if (err) {
             console.log(err);
           } else {
             console.log(results);
             // Add new data points to the timeline.
           }});
    }

    // Clear the input fields
    query.value = '';
  }
}
</script>
