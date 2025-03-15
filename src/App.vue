<!-- <template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup>
// Empty setup since the layout is controlled by the router-view
</script>

<style>
#app {
  font-family: Arial, sans-serif;
  max-width: 800px;
  margin: auto;
  padding: 2rem;
}
</style> -->

<template>
  <div>
    <dashboard />
  </div>
</template>

<script>
import Dashboard from './components/Dashboard.vue';

export default {
  components: {
    Dashboard
  }
};
</script>
