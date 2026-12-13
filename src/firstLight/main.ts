import { mount, unmount } from 'svelte';
import App from './App.svelte';

const target = document.querySelector('#app');
if (!target) throw new Error('Missing First Light mount point');
const app = mount(App, { target });
if (import.meta.hot) import.meta.hot.dispose(() => unmount(app));
