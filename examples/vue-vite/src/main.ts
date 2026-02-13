import { createApp } from 'vue';
import { stateloomPlugin } from '@stateloom/vue';
import App from './App.vue';

const app = createApp(App);
app.use(stateloomPlugin);
app.mount('#app');
