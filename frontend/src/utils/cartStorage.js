export const CART_STORAGE_KEY = 'foodmarketplace_user_cart';
// مهلة صلاحية سلة الزائر في الـ localStorage (24 ساعة)
export const GUEST_CART_TTL_MS = 24 * 60 * 60 * 1000;

export const EMPTY_CART = { restaurant: null, items: [] };

export function readStoredCart() {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return EMPTY_CART;

    const parsed = JSON.parse(saved);
    if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
      localStorage.removeItem(CART_STORAGE_KEY);
      return EMPTY_CART;
    }

    return {
      restaurant: parsed.restaurant || null,
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch (e) {
    console.error('فشل قراءة السلة من localStorage:', e);
    return EMPTY_CART;
  }
}

export function writeStoredCart(cartState) {
  try {
    if (!cartState.items || cartState.items.length === 0) {
      localStorage.removeItem(CART_STORAGE_KEY);
      return;
    }

    const payload = {
      restaurant: cartState.restaurant,
      items: cartState.items,
      expiresAt: Date.now() + GUEST_CART_TTL_MS,
      updatedAt: Date.now(),
    };
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
  } catch (e) {
    console.error('فشل حفظ السلة في localStorage:', e);
  }
}

export function clearStoredCart() {
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
  } catch (e) {
    console.error('فشل مسح السلة من localStorage:', e);
  }
}

export function isStoredCartExpired() {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return false;
    const parsed = JSON.parse(saved);
    return Boolean(parsed.expiresAt && Date.now() > parsed.expiresAt);
  } catch {
    return false;
  }
}

export function normalizeServerCart(serverCart) {
  if (!serverCart || !serverCart.items) return EMPTY_CART;

  const restId = serverCart.resturantId || serverCart.restaurantId;
  const restName = serverCart.resturantName || serverCart.restaurantName || 'المطعم';

  return {
    restaurant: restId
      ? { id: restId, name: restName, deliveryFee: Number(serverCart.deliveryFee || 15) }
      : null,
    items: serverCart.items.map((it) => ({
      id: it.dishId || it.id,
      name: it.dishName || it.name || 'صنف',
      price: Number(it.unitPrice || it.price || 0),
      qty: it.quantity || it.qty || 1,
      imageUrl: it.imageUrl || '',
    })),
  };
}
