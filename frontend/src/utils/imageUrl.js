/**
 * Utility helper to resolve dish and restaurant image URLs.
 * Prefixes relative `/uploads/...` paths with the Backend host when `VITE_API_URL` is an absolute HTTP(S) URL (e.g. Vercel -> MonsterASP.NET),
 * or keeps them relative when served through a local Vite proxy / same-origin reverse proxy.
 */
const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const BACKEND_HOST = /^https?:\/\//i.test(RAW_API_URL)
  ? RAW_API_URL.replace(/\/api$/i, '')
  : '';

export function getFullImageUrl(url) {
  if (!url) return '';
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${BACKEND_HOST}${cleanPath}`;
}
