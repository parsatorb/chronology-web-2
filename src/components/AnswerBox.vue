<template>
  <div class="answer-box">
    <h2>Current Answer</h2>
    <p v-if="latestAnswer">{{ latestAnswer }}</p>
    <p v-else>No answer available yet. Try a search!</p>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useQueryStore } from '@/stores/queryStore';

const queryStore = useQueryStore();
const latestAnswer = computed(() => queryStore.latestAnswer);
</script>

<style scoped>
.answer-box {
  margin-top: 1rem;
  padding: 1rem;
  border: 1px solid #ccc;
  background: #f9f9f9;
  border-radius: 4px;
}
</style>

