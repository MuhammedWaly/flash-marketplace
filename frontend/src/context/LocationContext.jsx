import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { locationService } from '../services/locationService';
import { useAuth } from './AuthContext';

// القيمة الافتراضية المبدئية عند عدم وجود موقع محفوظ
const DEFAULT_LOCATION = {
  lat: 30.0444,
  lng: 31.2357,
  addressName: 'تحديد موقع التوصيل',
  city: '',
  isConfigured: false,
};

const STORAGE_KEY = 'foodmarketplace_user_location';

const LocationContext = createContext(null);

/**
 * LocationProvider
 * يغلف التطبيق ويوفر حالة الموقع الجغرافي المختار بالـ Pin
 * مربوط بـ GET & POST /api/locations/customer
 */
export function LocationProvider({ children }) {
  const { token, isAuthenticated, isCustomer } = useAuth();

  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_LOCATION;
    } catch (e) {
      console.error('فشل قراءة الموقع من localStorage:', e);
      return DEFAULT_LOCATION;
    }
  });

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isLocationLoading, setIsLocationLoading] = useState(false);

  // جلب موقع العميل من السيرفر فقط للعملاء (Customer) وليس لأصحاب المطاعم أو الأدمن
  const refreshCustomerLocation = useCallback(async () => {
    const currentToken = token || localStorage.getItem('foodmarketplace_auth_token');
    if (!currentToken || !isCustomer) return;

    setIsLocationLoading(true);
    try {
      const data = await locationService.getCustomerLocation();
      if (data && data.isConfigured) {
        // استخراج اسم المحافظة أو المدينة ديناميكياً من العنوان المحفوظ بدون تثبيت
        const titleParts = (data.addressTitle || '').split(/[،,-]/);
        const derivedCity = titleParts[0]?.trim() || 'موقعي المحدد';

        const configuredLoc = {
          lat: Number(data.latitude),
          lng: Number(data.longitude),
          addressName: data.addressTitle || 'موقعي المحدد',
          city: derivedCity,
          isConfigured: true,
        };
        setSelectedLocation(configuredLoc);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(configuredLoc));
      } else if (data && data.isConfigured === false) {
        // إذا كان الزائر قد حدد موقعه بالفعل كـ Guest قبل تسجيل الدخول، نرحله للسيرفر فوراً
        const saved = localStorage.getItem(STORAGE_KEY);
        let parsed = null;
        try {
          parsed = saved ? JSON.parse(saved) : null;
        } catch {
          parsed = null;
        }

        if (parsed && parsed.isConfigured && parsed.lat && parsed.lng) {
          try {
            await locationService.saveCustomerLocation({
              latitude: Number(parsed.lat),
              longitude: Number(parsed.lng),
              addressTitle: parsed.addressName || 'موقعي المحدد',
            });
          } catch (err) {
            console.warn('فشل ترحيل موقع الزائر للسيرفر:', err);
          }
        } else {
          // إذا لم يحدد موقعه بعد في قاعدة البيانات أو محلياً، نفتح نافذة الخريطة ليضع الدبوس
          setSelectedLocation((prev) => ({ ...prev, isConfigured: false }));
          setIsLocationModalOpen(true);
        }
      }
    } catch (e) {
      console.warn('تعذر جلب موقع العميل من السيرفر:', e);
    } finally {
      setIsLocationLoading(false);
    }
  }, [token, isCustomer]);

  useEffect(() => {
    if (!isAuthenticated || !isCustomer) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        refreshCustomerLocation();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isCustomer, refreshCustomerLocation]);

  // حفظ الموقع محلياً
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedLocation));
    } catch (e) {
      console.error('فشل حفظ الموقع في localStorage:', e);
    }
  }, [selectedLocation]);

  /**
   * دالة تحديث وحفظ الموقع بالدبوس على الخريطة
   * ترسل POST /api/locations/customer للباك إند
   */
  const updateLocation = async (coords, addressName, city) => {
    const cleanAddress = (addressName || 'موقع محدد').replace(/[\u{1F4CD}\u{1F3E2}\u{1F3E0}]/gu, '').trim();
    // استخراج اسم المحافظة ديناميكياً بناءً على ما رجعته الخريطة
    const derivedCity = city || cleanAddress.split(/[،,-]/)[0]?.trim() || 'موقع محدد';

    const newLoc = {
      lat: Number(coords.lat),
      lng: Number(coords.lng),
      addressName: cleanAddress,
      city: derivedCity,
      isConfigured: true,
    };

    setSelectedLocation(newLoc);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newLoc));

    // إرسال الإحداثيات للباك إند إذا كان المستخدم مسجلاً كعميل
    const currentToken = token || localStorage.getItem('foodmarketplace_auth_token');
    if (currentToken && isCustomer) {
      try {
        await locationService.saveCustomerLocation({
          latitude: Number(coords.lat),
          longitude: Number(coords.lng),
          addressTitle: cleanAddress,
        });
      } catch (e) {
        console.error('فشل حفظ الموقع في الباك إند:', e);
        throw e;
      }
    }
  };

  const openLocationModal = useCallback(() => setIsLocationModalOpen(true), []);
  const closeLocationModal = useCallback(() => setIsLocationModalOpen(false), []);

  const contextValue = useMemo(
    () => ({
      selectedLocation,
      isLocationModalOpen,
      isLocationLoading,
      updateLocation,
      openLocationModal,
      closeLocationModal,
      refreshCustomerLocation,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      selectedLocation,
      isLocationModalOpen,
      isLocationLoading,
      openLocationModal,
      closeLocationModal,
      refreshCustomerLocation,
    ]
  );

  return (
    <LocationContext.Provider value={contextValue}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationState() {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocationState must be used within a LocationProvider');
  }
  return context;
}
