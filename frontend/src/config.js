// API Base URL configuration supporting custom backend hosts (Render / Railway / VPS / Netlify)
export const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export const getApiUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${cleanPath}`;
};
