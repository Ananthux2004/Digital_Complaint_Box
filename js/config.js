/* =========================================================
   DIGITAL COMPLAINT BOX - CONFIGURATION & CONSTANTS
   Centralized storage keys, demo credentials, statuses,
   and image compression limits.
   ========================================================= */

window.DCB = window.DCB || {};

window.DCB.config = Object.freeze({
  STORAGE_KEY: "digitalComplaintBox_complaints",
  NOTIFICATIONS_KEY: "digitalComplaintBox_notifications",
  ADMIN_SESSION_KEY: "digitalComplaintBox_adminLoggedIn",

  DEMO_ADMIN_USER: "admin",
  DEMO_ADMIN_PASS: "admin123",

  COMPLAINT_STATUSES: ["Pending", "In Progress", "Resolved"],
  MAX_NOTIFICATIONS: 50,

  IMAGE_UPLOAD: {
    ALLOWED_TYPES: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    MAX_RAW_BYTES: 5 * 1024 * 1024, // 5 MB raw upload limit
    MAX_DIMENSION: 800, // Max width or height in px after compression
    JPEG_QUALITY: 0.72, // Primary compression quality for LocalStorage
    FALLBACK_JPEG_QUALITY: 0.5, // Secondary pass quality if still above limit
    MAX_BASE64_LENGTH: 350000, // ~260 KB safety limit per stored image
  },
});
