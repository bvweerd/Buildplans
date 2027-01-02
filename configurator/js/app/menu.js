// The menu ☰ in the head: what is not needed every time (the language, the currency, install as an app).
import { t } from './markup.js';
import { menu } from './common/shell.js';
import { offerInstall } from './common/install.js';

/** @param {string} s @returns {any} */ const $ = (s) => document.querySelector(s);

export function coupleMenu() {
  for (const id of ['#currency', '#rate']) $(id).addEventListener('change', (e) => e.stopPropagation()); // the rate comes up under it
  menu($('#menu'));
  offerInstall($('#install'), t('On an iPhone or iPad the app on the home screen starts empty. Save your projects as a file first, under Projects, and open that file in the app.'));
}
