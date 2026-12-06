import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';

/** Web App release entry point (CON-13, SYS-34, SYS-37): mounts the app into the page. */
export function startBrowserApp(): void {
  const appElement = document.getElementById('app');
  if (appElement === null) {
    throw new Error('The page has no #app element to start the browser app in');
  }
  mount(App, { target: appElement });
}
