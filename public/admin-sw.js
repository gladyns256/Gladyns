/* eslint-disable no-restricted-globals */
/**
 * Gladyns Admin — Dedicated Admin PWA Service Worker (scope: /admin)
 * Separate from the customer storefront SW (/sw.js) so Android, iOS, and Desktop
 * install "Gladyns Admin" as a completely independent standalone app alongside
 * "Gladyns Marketplace" without ever colliding or saying "Already installed".
 */
importScripts('/sw.js');
