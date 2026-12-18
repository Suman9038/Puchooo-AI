/**
 * Blobatar — deterministic blob avatars from any string (email, user id, name).
 * CDN: https://blobatar.dev — zero backend, always consistent for same seed.
 * @param {string} seed - email or any unique string
 * @param {number} size - pixel size (default 120 for sharp high-DPI rendering)
 */
export const getBlobatar = (seed, size = 120) =>
  `https://blobatar.dev/avatar/${encodeURIComponent(seed || "default")}?s=${size}&gen=2`;
