import { registerSW } from 'virtual:pwa-register';
import './ui/stijl.css';
import { startApp } from './ui/app';

// Service worker: maakt de app installeerbaar en bruikbaar zonder internet.
registerSW({ immediate: true });

startApp(document.querySelector<HTMLDivElement>('#app')!);
