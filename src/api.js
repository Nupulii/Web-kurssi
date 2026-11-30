// Talking to the course API. Lecture 7's helpers, now in a module of their own.
// Nothing here touches the page: that makes these easy to reuse and to test.

import { API, CUSTOMER, TEST } from './config.js';

/** …/items?customer=0&limit=6 — URL takes care of ä, ö, spaces and &. */
export function apiUrl(path, params = {}) {
  const url = new URL(API + path);
  url.searchParams.set('customer', CUSTOMER);
  if (TEST) url.searchParams.set('simulate', TEST);
  for (const [name, value] of Object.entries(params)) {
    if (value != null && value !== '') url.searchParams.set(name, value);
  }
  return url;
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** fetch + res.ok check + JSON. A bad answer becomes an Error with .status. */
export async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const error = new Error(body.error ?? `HTTP ${res.status}`);
    error.status = res.status;
    error.retryAfter = Number(res.headers.get('Retry-After')) || 3;
    throw error;
  }
  return res.json();
}

/** Like getJSON, but waits and tries again after a 429. onWait(seconds) lets the page say so. */
export async function getWithRetry(url, { tries = 3, onWait = () => {} } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await getJSON(url);
    } catch (error) {
      if (error.status !== 429 || attempt === tries) throw error;
      onWait(error.retryAfter);
      await wait(error.retryAfter * 1000);
    }
  }
}
