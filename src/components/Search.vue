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
  </div>
</template>


<script setup>
import { ref } from 'vue';
import { useQueryStore } from '@/stores/queryStore';
import axios from 'axios';

const query = ref('');
const probability = ref(0);
const queryStore = useQueryStore();
const baseURL = import.meta.env.VITE_API_BASE_URL || 'api'

async function runCompletion(question) {
  try {
    // Make a request to the proxy endpoint on your server
    const response = await axios.post(`${baseURL}/forecast`, {
      question: question
    });
    console.log('Server response:', response.data); // Log for debugging
    return response.data["choices"][0]["message"]["content"];
  } catch (error) {
    console.error('Error fetching data:', error);
  }
}
// runCompletion("Will Biden become the 47th president of the USA?");

async function handleSearch() {
  if (query.value.trim()) {
    // Simulate fetching or calculating the answer
    const answer = await runCompletion(query.value);
    // const answer = `The probability of "${query.value}" happening is % as of now.`;
    
    // Add the query and probability to the store
    queryStore.addQuery(query.value, answer);
    
    // Clear the input fields
    query.value = '';
  }
}
</script>