import { createApp } from 'vue';
import { stateloomPlugin } from '@stateloom/vue';
import { router } from './router';
import App from './App.vue';

const app = createApp(App);
app.use(stateloomPlugin);
app.use(router);
app.mount('#app');
