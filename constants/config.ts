// Configuration constants
// Note: Using Firebase, API_BASE_URL is no longer needed
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || '';

// Firebase is now the backend
export const USE_FIREBASE = true;

// File upload limits
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'video/mp4'];

// Pagination
export const DEFAULT_PAGE_SIZE = 20;

