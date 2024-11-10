<template>
  <div class="timeline">
    <h2>Saved Queries</h2>
    <ul>
      <li v-for="query in queryStore.queries" :key="query.id">
        <div>
          <strong>{{ query.text }}</strong> ({{ query.createdAt }})
          <p>Answer: {{ query.answer }}</p>
        </div>
        <button @click="queryStore.removeQuery(query.id)">Remove</button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { useQueryStore } from '@/stores/queryStore';

const queryStore = useQueryStore();
</script>

<style scoped>
.timeline {
  border: 1px solid #ccc;
  padding: 1rem;
}
.timeline ul {
  list-style: none;
  padding: 0;
}
.timeline li {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}
</style>

