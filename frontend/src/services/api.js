import axios from 'axios';

const normalizeApiBaseUrl = (rawUrl) => {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (/^https?:\/\//i.test(trimmed) && !/\/api$/i.test(trimmed)) {
    return `${trimmed}/api`;
  }
  return trimmed;
};

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);
const TOKEN_KEY = 'foodmarketplace_auth_token';
const REFRESH_TOKEN_KEY = 'foodmarketplace_refresh_token';
const USER_KEY = 'foodmarketplace_user_data';

/**
 * Base Axios Client
 * مهيأ للربط مع الـ ASP.NET Core Backend مع دعم تجديد الـ JWT تلقائياً
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 10000,
});

// إدارة طابور الطلبات المتزامنة أثناء تجديد الـ Access Token
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, newToken = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(newToken);
    }
  });
  failedQueue = [];
};

const clearStoredSession = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('vendor_store_name');
  } catch (e) {
    console.error('فشل مسح بيانات الجلسة:', e);
  }
  window.dispatchEvent(new CustomEvent('auth-session-expired'));
};

// 1. Request Interceptor: إرفاق التوكن في الـ Headers تلقائياً
api.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.error('فشل قراءة التوكن:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Response Interceptor: استخراج البيانات + تجديد الـ Token عند 401 + معالجة رسائل Validation
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response ? error.response.status : null;
    const requestUrl = originalRequest?.url || '';

    const isAuthEndpoint =
      requestUrl.includes('/Auth/login') ||
      requestUrl.includes('/Auth/logout') ||
      requestUrl.includes('/Auth/refresh') ||
      requestUrl.includes('/Auth/register');

    // محاولة تجديد الـ Access Token تلقائياً عند 401
    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

      if (!storedRefreshToken) {
        clearStoredSession();
      } else {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((newToken) => {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              return api(originalRequest);
            })
            .catch((queueErr) => Promise.reject(queueErr));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const refreshRes = await axios.post(
            `${API_BASE_URL}/Auth/refresh`,
            { refreshToken: storedRefreshToken },
            {
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              timeout: 10000,
            }
          );

          const data = refreshRes.data;
          const newAccessToken = data?.accessToken || data?.token;
          const newRefreshToken = data?.refreshToken || storedRefreshToken;

          if (!newAccessToken) {
            throw new Error('لم يتم استلام accessToken جديد.');
          }

          localStorage.setItem(TOKEN_KEY, newAccessToken);
          if (newRefreshToken) {
            localStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);
          }

          window.dispatchEvent(
            new CustomEvent('auth-token-refreshed', {
              detail: { token: newAccessToken, refreshToken: newRefreshToken },
            })
          );

          processQueue(null, newAccessToken);
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          clearStoredSession();
        } finally {
          isRefreshing = false;
        }
      }
    }

    let message = 'حدث خطأ في الاتصال بالخادم';

    // فحص رسائل الـ Model Validation من ASP.NET Core { errors: { field: ["msg"] } }
    if (error.response?.data?.errors) {
      const errObj = error.response.data.errors;
      const errorList = Object.values(errObj).flat();
      if (errorList.length > 0) {
        message = errorList.join(' · ');
      }
    } else if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.response?.data?.title) {
      message = error.response.data.title;
    } else if (error.message) {
      message = error.message;
    }

    const customErr = new Error(message);
    customErr.status = status;
    customErr.data = error.response?.data;
    return Promise.reject(customErr);
  }
);

// 3. In-flight GET Request Deduplication: منع إرسال نفس طلب الـ GET مرتين في نفس اللحظة
const inFlightGets = new Map();
const originalGet = api.get.bind(api);

api.get = (url, config = {}) => {
  if (config?.skipDedup || config?.signal) {
    return originalGet(url, config);
  }

  let paramsKey = '';
  if (config?.params && typeof config.params === 'object') {
    const entries = Object.entries(config.params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .sort(([a], [b]) => a.localeCompare(b));
    paramsKey = JSON.stringify(entries);
  }

  const dedupKey = `${url}?${paramsKey}`;
  if (inFlightGets.has(dedupKey)) {
    return inFlightGets.get(dedupKey);
  }

  const requestPromise = originalGet(url, config).finally(() => {
    inFlightGets.delete(dedupKey);
  });

  inFlightGets.set(dedupKey, requestPromise);
  return requestPromise;
};

export default api;
