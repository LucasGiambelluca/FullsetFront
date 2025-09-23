// src/config.js
export const API_BASE = import.meta.env.VITE_API_BASE || 'https://fullset.store/api';
export const API_HOST = API_BASE.replace(/\/api$/, '');
export const SITES = ['elpatron', 'touche', 'relojesjean', 'manual'];
