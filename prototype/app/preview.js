import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { createHaoEmrRouter, router as applicationRouter } from '@web/vue/router';
import { brandConfig } from '@web/brand-config';
import logo from '/brand/haonan-medical-ai-logo.png?inline';
import '@web/styles.css';
import '@web/prototype.css';
import '@web/align-prototype.css';
import '@web/vue/vue-shell.css';
import Preview from './Preview.vue';
import './preview.css';

if (brandConfig.logoUrl === '/brand/haonan-medical-ai-logo.png') brandConfig.logoUrl = logo;
const router = location.protocol === 'file:' ? createHaoEmrRouter() : applicationRouter;
router.afterEach((route, from, failure) => {
  if (!failure) document.documentElement.dataset.routeId = route.meta.contractId ?? route.name;
});
const app = createApp(Preview);
if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
  app.provide('prototypeLogin', { username: 'linwei', password: 'HaoEMR-dev!' });
}
app.provide('evaOpenLatestHistory', true);
app.use(createPinia());
app.use(VueQueryPlugin);
app.use(router);
router.isReady().then(() => app.mount('#root'));
