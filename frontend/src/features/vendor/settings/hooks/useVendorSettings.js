import { useState, useEffect, useRef } from "react";
import { vendorService } from "../../../../services/vendorService";
import { useVendorMap } from "./useVendorMap";
import { useVendorStripe } from "./useVendorStripe";

export function useVendorSettings() {
  const [settings, setSettings] = useState({
    name: "",
    isOpen: true,
    minOrderValue: 50,
    deliveryRadiusKm: 10.0,
    latitude: 30.0382,
    longitude: 31.2117,
    addressTitle: "",
    logoUrl: "",
    coverImageUrl: "",
  });

  const [restaurantId, setRestaurantId] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [coverPreview, setCoverPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const logoObjectUrlRef = useRef(null);
  const coverObjectUrlRef = useRef(null);

  const {
    stripeStatus,
    loadingStripe,
    stripeError,
    fetchStripeStatus,
    handleStripeOnboard,
  } = useVendorStripe();

  const { isGeocoding, mapContainerRef, handleUseCurrentLocation } = useVendorMap({
    loading,
    settings,
    setSettings,
    onError: setErrorMsg,
  });

  // تنظيف روابط الـ ObjectURL عند مغادرة الصفحة
  useEffect(() => {
    return () => {
      if (logoObjectUrlRef.current) URL.revokeObjectURL(logoObjectUrlRef.current);
      if (coverObjectUrlRef.current) URL.revokeObjectURL(coverObjectUrlRef.current);
    };
  }, []);

  // جلب إعدادات المطعم وحالة Stripe عند الفتح
  useEffect(() => {
    let isMounted = true;
    async function loadSettings() {
      try {
        setLoading(true);
        setErrorMsg("");
        const data = await vendorService.getSettings();
        if (isMounted && data) {
          const restId = data.restaurantId || data.id;
          setRestaurantId(restId);

          let localMedia = {};
          try {
            const raw =
              localStorage.getItem(`vendor_media_${restId}`) ||
              localStorage.getItem("vendor_media_current");
            if (raw) localMedia = JSON.parse(raw);
          } catch {
            localMedia = {};
          }

          const currentLogo = data.logoUrl || localMedia.logoUrl || "";
          const currentCover = data.coverImageUrl || localMedia.coverImageUrl || "";
          const storeName =
            data.name ||
            data.storeName ||
            localStorage.getItem(`vendor_name_${restId}`) ||
            localStorage.getItem("vendor_store_name") ||
            "";

          setSettings({
            name: storeName,
            isOpen: data.isOpen !== undefined ? data.isOpen : true,
            minOrderValue: data.minOrderValue || 50,
            deliveryRadiusKm: data.deliveryRadiusKm || 10.0,
            latitude: data.latitude || 30.0382,
            longitude: data.longitude || 31.2117,
            addressTitle: data.addressTitle || "",
            logoUrl: currentLogo,
            coverImageUrl: currentCover,
          });

          setLogoPreview(currentLogo);
          setCoverPreview(currentCover);
          await fetchStripeStatus();
        }
      } catch (e) {
        if (isMounted) {
          console.error("فشل جلب إعدادات المطعم من السيرفر:", e);
          setErrorMsg("تعذر تحميل الإعدادات من الخادم.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadSettings();
    return () => {
      isMounted = false;
    };
  }, [fetchStripeStatus]);

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (logoObjectUrlRef.current) URL.revokeObjectURL(logoObjectUrlRef.current);
    setLogoFile(file);
    const objectUrl = URL.createObjectURL(file);
    logoObjectUrlRef.current = objectUrl;
    setLogoPreview(objectUrl);
    setSettings((prev) => ({ ...prev, logoUrl: objectUrl }));
  };

  const handleCoverFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (coverObjectUrlRef.current) URL.revokeObjectURL(coverObjectUrlRef.current);
    setCoverFile(file);
    const objectUrl = URL.createObjectURL(file);
    coverObjectUrlRef.current = objectUrl;
    setCoverPreview(objectUrl);
    setSettings((prev) => ({ ...prev, coverImageUrl: objectUrl }));
  };

  const handleSelectPreset = (url) => {
    setSettings((prev) => ({ ...prev, coverImageUrl: url }));
    setCoverPreview(url);
    setCoverFile(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setErrorMsg("");

      let uploadedLogoUrl = settings.logoUrl;
      let uploadedCoverUrl = settings.coverImageUrl;

      if (logoFile || coverFile) {
        const formData = new FormData();
        if (logoFile) formData.append("logo", logoFile);
        if (coverFile) formData.append("cover", coverFile);
        try {
          const mediaRes = await vendorService.uploadMedia(formData);
          if (mediaRes?.logoUrl) uploadedLogoUrl = mediaRes.logoUrl;
          if (mediaRes?.coverImageUrl) uploadedCoverUrl = mediaRes.coverImageUrl;
        } catch (mediaErr) {
          console.warn("تنبيه: تعذر رفع الميديا عبر /vendor/media:", mediaErr);
        }
      }

      await vendorService.updateSettings({
        name: settings.name?.trim() || undefined,
        isOpen: settings.isOpen,
        minOrderValue: Number(settings.minOrderValue),
        deliveryRadiusKm: Number(settings.deliveryRadiusKm),
        latitude: Number(settings.latitude),
        longitude: Number(settings.longitude),
        addressTitle: settings.addressTitle,
        logoUrl: uploadedLogoUrl,
        coverImageUrl: uploadedCoverUrl,
      });

      if (settings.name?.trim()) {
        localStorage.setItem("vendor_store_name", settings.name.trim());
        if (restaurantId) {
          localStorage.setItem(`vendor_name_${restaurantId}`, settings.name.trim());
        }
      }

      const mediaSnapshot = JSON.stringify({
        logoUrl: uploadedLogoUrl,
        coverImageUrl: uploadedCoverUrl,
      });
      if (restaurantId) localStorage.setItem(`vendor_media_${restaurantId}`, mediaSnapshot);
      localStorage.setItem("vendor_media_current", mediaSnapshot);

      window.dispatchEvent(
        new CustomEvent("vendor-settings-updated", {
          detail: {
            name: settings.name?.trim(),
            addressTitle: settings.addressTitle,
            isOpen: settings.isOpen,
            logoUrl: uploadedLogoUrl,
          },
        })
      );

      setSuccessMsg(true);
      setTimeout(() => setSuccessMsg(false), 4000);
    } catch (e) {
      console.error("فشل حفظ الإعدادات:", e);
      setErrorMsg("حدث خطأ أثناء حفظ الإعدادات بالسيرفر.");
    } finally {
      setSaving(false);
    }
  };

  return {
    settings,
    setSettings,
    logoPreview,
    coverPreview,
    loading,
    saving,
    isGeocoding,
    successMsg,
    errorMsg,
    stripeStatus,
    loadingStripe,
    stripeError,
    mapContainerRef,
    handleLogoFileChange,
    handleCoverFileChange,
    handleSelectPreset,
    handleUseCurrentLocation,
    handleStripeOnboard,
    handleSave,
  };
}
