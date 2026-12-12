import { useState, useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import { createRestaurantPinIcon } from "../constants";

export function useVendorMap({ loading, settings, setSettings, onError }) {
  const [isGeocoding, setIsGeocoding] = useState(false);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);

  const reverseGeocode = useCallback(
    async (lat, lng) => {
      setIsGeocoding(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`,
          { headers: { "Accept-Language": "ar" } }
        );
        if (!res.ok) throw new Error("Geocoding service unavailable");
        const data = await res.json();
        if (data && data.address) {
          const addr = data.address;
          const state = (addr.state || addr.governorate || "")
            .replace(/^محافظة\s+/, "")
            .trim();
          const road =
            addr.road || addr.street || addr.neighbourhood || addr.suburb || "";
          const formatted =
            state && road
              ? `${state}، ${road}`
              : data.display_name.split("،").slice(0, 2).join("،");
          setSettings((prev) => ({ ...prev, addressTitle: formatted }));
        }
      } catch {
        // تجاهل الخطأ والاحتفاظ بالعنوان السابق
      } finally {
        setIsGeocoding(false);
      }
    },
    [setSettings]
  );

  // تهيئة وتحديث خريطة Leaflet
  useEffect(() => {
    if (loading || !mapContainerRef.current) return;

    const lat = settings.latitude || 30.0382;
    const lng = settings.longitude || 31.2117;
    const radiusMeters = (settings.deliveryRadiusKm || 10.0) * 1000;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap contributors",
      }).addTo(map);

      const marker = L.marker([lat, lng], {
        icon: createRestaurantPinIcon(),
        draggable: true,
      }).addTo(map);

      const circle = L.circle([lat, lng], {
        radius: radiusMeters,
        color: "#C44D26",
        fillColor: "#C44D26",
        fillOpacity: 0.12,
        weight: 2,
        dashArray: "4, 8",
      }).addTo(map);

      marker.on("dragend", (e) => {
        const newPos = e.target.getLatLng();
        const fixedLat = Number(newPos.lat.toFixed(5));
        const fixedLng = Number(newPos.lng.toFixed(5));
        setSettings((prev) => ({
          ...prev,
          latitude: fixedLat,
          longitude: fixedLng,
        }));
        circle.setLatLng(newPos);
        reverseGeocode(fixedLat, fixedLng);
      });

      map.on("click", (e) => {
        const fixedLat = Number(e.latlng.lat.toFixed(5));
        const fixedLng = Number(e.latlng.lng.toFixed(5));
        marker.setLatLng(e.latlng);
        circle.setLatLng(e.latlng);
        setSettings((prev) => ({
          ...prev,
          latitude: fixedLat,
          longitude: fixedLng,
        }));
        reverseGeocode(fixedLat, fixedLng);
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;
      circleRef.current = circle;

      setTimeout(() => {
        map.invalidateSize();
      }, 150);
    } else {
      mapInstanceRef.current.setView([lat, lng], mapInstanceRef.current.getZoom());
      if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
      if (circleRef.current) {
        circleRef.current.setLatLng([lat, lng]);
        circleRef.current.setRadius(radiusMeters);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, settings.deliveryRadiusKm]);

  // تنظيف مثيل خريطة Leaflet عند مغادرة الصفحة لمنع تسريب الذاكرة
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
        circleRef.current = null;
      }
    };
  }, []);

  const handleUseCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      onError?.("متصفحك لا يدعم تحديد الموقع المباشر (GPS).");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const fixedLat = Number(latitude.toFixed(5));
        const fixedLng = Number(longitude.toFixed(5));
        setSettings((prev) => ({
          ...prev,
          latitude: fixedLat,
          longitude: fixedLng,
        }));
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([fixedLat, fixedLng], 15);
          if (markerRef.current) markerRef.current.setLatLng([fixedLat, fixedLng]);
          if (circleRef.current) circleRef.current.setLatLng([fixedLat, fixedLng]);
        }
        reverseGeocode(fixedLat, fixedLng);
      },
      () => {
        onError?.("تعذر الوصول لموقعك الحالي. يرجى تحريك الدبوس يدوياً على الخريطة.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [onError, reverseGeocode, setSettings]);

  return {
    isGeocoding,
    mapContainerRef,
    handleUseCurrentLocation,
  };
}
