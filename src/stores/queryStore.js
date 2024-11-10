import { defineStore } from 'pinia';

export const useQueryStore = defineStore('queryStore', {
  state: () => ({
    queries: [],
    latestAnswer: '',
  }),
  actions: {
    addQuery(query, answer) {
      this.queries.push({
        id: Date.now(),
        text: query,
        answer: answer,
        createdAt: new Date().toLocaleString()
      });
      this.latestAnswer = answer; // Store the latest answer
    },
    removeQuery(id) {
      this.queries = this.queries.filter(q => q.id !== id);
      if (this.queries.length > 0) {
        this.latestAnswer = this.queries[this.queries.length - 1].answer;
      } else {
        this.latestAnswer = '';
      }
    }
  }
});

