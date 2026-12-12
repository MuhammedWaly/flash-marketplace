import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authService } from '../services/authService';

const TOKEN_KEY = 'foodmarketplace_auth_token';
const REFRESH_TOKEN_KEY = 'foodmarketplace_refresh_token';
const USER_KEY = 'foodmarketplace_user_data';

const AuthContext = createContext(null);

/**
 * دالة مساعدة لفك تشفير الـ Payload من الـ JWT لاستخراج الدور (Role) والبيانات
 */
function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function isTokenExpired(token) {
  const payload = parseJwt(token);
  if (!payload?.exp) return false;
  // نعتبر التوكن منتهياً قبل موعده بـ 10 ثوانٍ كهامش أمان
  return Date.now() >= payload.exp * 1000 - 10000;
}

/**
 * AuthProvider
 * يدير حالة تسجيل الدخول، توكن الجلسة (JWT)، وبيانات المستخدم الحقيقية من السيرفر
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) return null;

      // إذا كان الـ Access Token منتهياً ولا يوجد Refresh Token ننظف الجلسة فوراً
      const savedRefresh = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (isTokenExpired(savedToken) && !savedRefresh) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem('vendor_store_name');
        return null;
      }

      return savedToken;
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState(() => {
    try {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) return null;
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [sessionReady, setSessionReady] = useState(() => {
    try {
      return !localStorage.getItem(TOKEN_KEY);
    } catch {
      return true;
    }
  });

  const clearLocalSession = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem('vendor_store_name');
    } catch (e) {
      console.error('فشل إزالة الجلسة:', e);
    }
  }, []);

  // حفظ التوكن وبيانات المستخدم في localStorage
  const saveSession = useCallback((authToken, refreshToken, userData) => {
    setToken(authToken);
    setUser(userData);
    setSessionReady(true);
    try {
      localStorage.setItem(TOKEN_KEY, authToken);
      if (refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      }
      localStorage.setItem(USER_KEY, JSON.stringify(userData));
    } catch (e) {
      console.error('فشل حفظ الجلسة:', e);
    }
  }, []);

  // التحقق من صلاحية الجلسة المحفوظة عند بدء تشغيل التطبيق قبل فتح اتصالات SignalR
  useEffect(() => {
    let cancelled = false;

    const verifyStoredSession = async () => {
      let storedToken;
      let storedRefresh;

      try {
        storedToken = localStorage.getItem(TOKEN_KEY);
        storedRefresh = localStorage.getItem(REFRESH_TOKEN_KEY);
      } catch {
        if (!cancelled) setSessionReady(true);
        return;
      }

      if (!storedToken) {
        if (!cancelled) setSessionReady(true);
        return;
      }

      try {
        // 1. إذا كان الـ Access Token منتهي الصلاحية محلياً ولدينا Refresh Token نجدده أولاً بدون طلب فاشل
        if (isTokenExpired(storedToken)) {
          if (!storedRefresh) {
            if (!cancelled) clearLocalSession();
            return;
          }

          const refreshRes = await authService.refreshToken(storedRefresh);
          const newAccessToken = refreshRes?.accessToken || refreshRes?.token;
          const newRefreshToken = refreshRes?.refreshToken || storedRefresh;

          if (!newAccessToken) {
            if (!cancelled) clearLocalSession();
            return;
          }

          localStorage.setItem(TOKEN_KEY, newAccessToken);
          if (newRefreshToken) {
            localStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);
          }
          if (!cancelled) {
            setToken(newAccessToken);
          }
        }

        // 2. التحقق الفعلي من التوقيع ووجود المستخدم على السيرفر الحالي (GET /api/Auth/me)
        await authService.getCurrentUser();
      } catch (err) {
        const status = err?.status;
        if (status === 401 || status === 403 || status === 404 || !localStorage.getItem(TOKEN_KEY)) {
          if (!cancelled) clearLocalSession();
        }
      } finally {
        if (!cancelled) setSessionReady(true);
      }
    };

    verifyStoredSession();

    return () => {
      cancelled = true;
    };
  }, [clearLocalSession]);

  // تسجيل الخروج
  const logout = useCallback(() => {
    const currentAccessToken = localStorage.getItem(TOKEN_KEY);
    const currentRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    const validAccessToken =
      currentAccessToken && !isTokenExpired(currentAccessToken) ? currentAccessToken : null;

    clearLocalSession();

    if (currentRefreshToken || validAccessToken) {
      authService.logout(currentRefreshToken, validAccessToken).catch(() => {});
    }
  }, [clearLocalSession]);

  // الاستماع لأحداث انتهاء الجلسة أو تجديد التوكن من Axios Interceptor
  useEffect(() => {
    const handleSessionExpired = () => {
      setToken(null);
      setUser(null);
    };

    const handleTokenRefreshed = (e) => {
      if (e.detail?.token) {
        setToken(e.detail.token);
      }
    };

    window.addEventListener('auth-session-expired', handleSessionExpired);
    window.addEventListener('auth-token-refreshed', handleTokenRefreshed);
    return () => {
      window.removeEventListener('auth-session-expired', handleSessionExpired);
      window.removeEventListener('auth-token-refreshed', handleTokenRefreshed);
    };
  }, []);

  /**
   * استخراج بيانات المستخدم من الرد والـ JWT
   */
  const processAuthResponse = (res, fallbackEmail = '') => {
    const authToken = res?.accessToken || res?.token;
    if (!authToken) {
      throw new Error('لم يرجع السيرفر رمز الدخول (accessToken).');
    }

    const jwtPayload = parseJwt(authToken);
    const rawRole =
      jwtPayload?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      jwtPayload?.role ||
      res?.role ||
      '';

    const roleStr = String(rawRole).toLowerCase();
    let role = 'customer';
    if (roleStr.includes('admin')) {
      role = 'admin';
    } else if (
      roleStr.includes('vendor') ||
      roleStr.includes('owner') ||
      roleStr.includes('restaurant')
    ) {
      role = 'vendor';
    }

    const userData = {
      id: res.id || jwtPayload?.sub || 'user',
      email: res.email || jwtPayload?.email || fallbackEmail,
      name: res.userName || res.name || (res.email || fallbackEmail).split('@')[0],
      role,
    };

    saveSession(authToken, res.refreshToken, userData);
    return userData;
  };

  /**
   * دالة تسجيل الدخول
   */
  const login = async ({ email, password }) => {
    setLoading(true);
    try {
      const res = await authService.login({ email, password });
      return processAuthResponse(res, email);
    } finally {
      setLoading(false);
    }
  };

  /**
   * تسجيل زبون جديد
   */
  const registerCustomer = async (formData) => {
    setLoading(true);
    try {
      const res = await authService.registerCustomer({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        phoneNumber: formData.phoneNumber || formData.PhoneNumber || formData.phone,
      });
      return processAuthResponse(res, formData.email);
    } finally {
      setLoading(false);
    }
  };

  /**
   * تسجيل شريك مطعم جديد
   */
  const registerVendor = async (formData) => {
    setLoading(true);
    try {
      const res = await authService.registerVendor({
        ownerName: formData.ownerName,
        storeName: formData.storeName,
        cuisine: formData.cuisine,
        description: formData.description,
        email: formData.email,
        password: formData.password,
        phoneNumber: formData.phoneNumber || formData.phone,
      });
      return processAuthResponse(res, formData.email);
    } finally {
      setLoading(false);
    }
  };

  const contextValue = useMemo(
    () => ({
      token,
      user,
      sessionReady,
      isAuthenticated: !!token,
      isAdmin: user?.role === 'admin',
      isVendor: user?.role === 'vendor',
      isCustomer: user?.role === 'customer' || (!user?.role && !!token),
      loading,
      login,
      registerCustomer,
      registerVendor,
      logout,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token, user, sessionReady, loading, logout]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
