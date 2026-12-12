import { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';
import {
  EMPTY_CART,
  readStoredCart,
  writeStoredCart,
  clearStoredCart,
  isStoredCartExpired,
  normalizeServerCart,
} from '../utils/cartStorage';

const CartContext = createContext(null);

/**
 * CartProvider
 * محرك السلة: دعم الزائر مع TTL، الترحيل التلقائي للـ HybridCache، عزل الحسابات، وكشف تضارب المطاعم.
 */
export function CartProvider({ children }) {
  const { token, isAuthenticated, isCustomer, sessionReady } = useAuth();

  const [cartState, setCartState] = useState(readStoredCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [conflictData, setConflictData] = useState(null);

  const prevTokenRef = useRef(token);
  const isMigratingRef = useRef(false);

  const applyServerCart = useCallback((serverCart) => {
    setCartState(normalizeServerCart(serverCart));
  }, []);

  // حفظ محلي في localStorage مع تجديد الـ TTL
  useEffect(() => {
    writeStoredCart(cartState);
  }, [cartState]);

  // فحص دوري لمسح سلة الزائر في حال انتهاء الـ TTL
  useEffect(() => {
    const checkExpiration = () => {
      if (isStoredCartExpired()) {
        clearStoredCart();
        setCartState(EMPTY_CART);
      }
    };

    checkExpiration();
    const interval = setInterval(checkExpiration, 60000);
    return () => clearInterval(interval);
  }, []);

  // إدارة تسجيل الدخول والترحيل / تسجيل الخروج وعزل الحسابات
  useEffect(() => {
    const prevToken = prevTokenRef.current;
    prevTokenRef.current = token;

    if (prevToken && !token) {
      setCartState(EMPTY_CART);
      clearStoredCart();
      return;
    }

    // 2. حالة تسجيل الدخول أو إنشاء حساب (Login / Register): ترحيل سلة الزائر إن وجدت
    if (!prevToken && token && isCustomer) {
      const migrateOrFetch = async () => {
        if (isMigratingRef.current) return;
        isMigratingRef.current = true;

        try {
          const localItems = cartState.items;
          const localRestaurant = cartState.restaurant;

          if (localItems && localItems.length > 0 && localRestaurant?.id) {
            // ترحيل أصناف الزائر إلى السيرفر
            // إرسال الصنف الأول مع overrideExisting: true لتهيئة السلة بالسيرفر
            await cartService.addItem({
              resturantId: localRestaurant.id,
              dishId: localItems[0].id,
              quantity: localItems[0].qty,
              overrideExisting: true,
            });

            // إرسال باقي الأصناف
            for (let i = 1; i < localItems.length; i++) {
              await cartService.addItem({
                resturantId: localRestaurant.id,
                dishId: localItems[i].id,
                quantity: localItems[i].qty,
                overrideExisting: false,
              });
            }

            // جلب السلة المحدثة من السيرفر
            const updated = await cartService.getCart();
            applyServerCart(updated);
          } else {
            // إذا لم يكن لدى الزائر سلة محلية، نجلب سلة حسابه السابقة إن وجدت على السيرفر
            const serverCart = await cartService.getCart();
            if (serverCart && serverCart.items && serverCart.items.length > 0) {
              applyServerCart(serverCart);
            }
          }
        } catch (err) {
          console.warn('Error during cart sync/migration:', err);
        } finally {
          isMigratingRef.current = false;
        }
      };

      migrateOrFetch();
    }
  }, [token, isCustomer, cartState.items, cartState.restaurant, applyServerCart]);

  // مزامنة أولية عند تحميل التطبيق بعد التأكد من صلاحية جلسة العميل
  const initialSyncedRef = useRef(false);
  useEffect(() => {
    if (!sessionReady || initialSyncedRef.current) return;
    initialSyncedRef.current = true;

    if (token && isCustomer && cartState.items.length === 0) {
      cartService
        .getCart()
        .then((serverCart) => {
          if (serverCart && serverCart.items && serverCart.items.length > 0) {
            applyServerCart(serverCart);
          }
        })
        .catch((err) => {
          console.warn('Initial server cart fetch warning:', err);
        });
    }
  }, [sessionReady, token, isCustomer, cartState.items.length, applyServerCart]);

  // ── الحسابات المالية (Getters) ──
  const itemsCount = cartState.items.reduce((sum, item) => sum + item.qty, 0);

  const subtotal = cartState.items.reduce(
    (sum, item) => sum + Number(item.price) * item.qty,
    0
  );

  const deliveryFee =
    cartState.items.length > 0 && cartState.restaurant
      ? Number(cartState.restaurant.deliveryFee || 15)
      : 0;

  const totalPrice = subtotal + deliveryFee;

  // ── إضافة صنف للسلة ──
  const addItem = async (dish, restaurant) => {
    const currentRestaurant = cartState.restaurant;
    const targetRestaurantId =
      restaurant?.id ||
      restaurant?.resturantId ||
      dish?.resturantId ||
      dish?.restaurantId ||
      currentRestaurant?.id;

    const targetRestaurantName =
      restaurant?.name ||
      restaurant?.restaurantName ||
      dish?.restaurantName ||
      currentRestaurant?.name ||
      'المطعم';

    // 🚨 فحص التضارب محلياً
    if (
      currentRestaurant &&
      currentRestaurant.id &&
      targetRestaurantId &&
      currentRestaurant.id !== targetRestaurantId &&
      cartState.items.length > 0
    ) {
      setConflictData({
        newItem: dish,
        newRestaurant: {
          id: targetRestaurantId,
          name: targetRestaurantName,
          deliveryFee: restaurant?.deliveryFee || 15,
        },
      });
      return;
    }

    const previousState = cartState;

    // 1. تحديث فوري وسريع (Optimistic UI)
    setCartState((prev) => {
      const existingIndex = prev.items.findIndex((item) => item.id === dish.id);
      const updatedItems =
        existingIndex > -1
          ? prev.items.map((item, index) =>
              index === existingIndex ? { ...item, qty: item.qty + 1 } : item
            )
          : [
              ...prev.items,
              {
                id: dish.id,
                name: dish.name || dish.dishName,
                price: Number(dish.price || dish.unitPrice || 0),
                qty: 1,
                imageUrl: dish.imageUrl || '',
              },
            ];

      return {
        restaurant: {
          id: targetRestaurantId,
          name: targetRestaurantName,
          deliveryFee: restaurant?.deliveryFee || 15,
        },
        items: updatedItems,
      };
    });

    setIsDrawerOpen(true);

    // 2. إذا كان المستخدم مسجلاً، نقوم بالمزامنة مع السيرفر في الخلفية
    if (isAuthenticated) {
      try {
        await cartService.addItem({
          resturantId: targetRestaurantId,
          dishId: dish.id,
          quantity: 1,
          overrideExisting: false,
        });
      } catch (err) {
        if (err.status === 409 || err.statusCode === 409) {
          setCartState(previousState);
          setConflictData({
            newItem: dish,
            newRestaurant: {
              id: targetRestaurantId,
              name: targetRestaurantName,
              deliveryFee: restaurant?.deliveryFee || 15,
            },
          });
        } else {
          console.warn('Cart sync warning:', err);
        }
      }
    }
  };

  /**
   * تأكيد استبدال السلة (overrideExisting: true)
   */
  const resolveConflictAndReplace = async () => {
    if (!conflictData) return;
    const { newItem, newRestaurant } = conflictData;

    if (isAuthenticated) {
      try {
        await cartService.addItem({
          resturantId: newRestaurant.id,
          dishId: newItem.id,
          quantity: 1,
          overrideExisting: true,
        });
      } catch (e) {
        console.warn('Server offline on replace:', e);
      }
    }

    setCartState({
      restaurant: {
        id: newRestaurant.id,
        name: newRestaurant.name,
        deliveryFee: newRestaurant.deliveryFee || 15,
      },
      items: [
        {
          id: newItem.id,
          name: newItem.name || newItem.dishName,
          price: Number(newItem.price || newItem.unitPrice || 0),
          qty: 1,
          imageUrl: newItem.imageUrl || '',
        },
      ],
    });

    setConflictData(null);
    setIsDrawerOpen(true);
  };

  const cancelConflict = () => {
    setConflictData(null);
  };

  const increaseQty = async (itemId) => {
    const target = cartState.items.find((item) => item.id === itemId);
    if (!target) return;

    const nextQty = target.qty + 1;
    const previousState = cartState;

    setCartState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, qty: nextQty } : item
      ),
    }));

    if (isAuthenticated && isCustomer) {
      try {
        await cartService.updateItem(itemId, nextQty);
      } catch (e) {
        console.warn('Cart sync failed on increaseQty:', e);
        setCartState(previousState);
      }
    }
  };

  const decreaseQty = async (itemId) => {
    const target = cartState.items.find((item) => item.id === itemId);
    if (!target) return;

    const previousState = cartState;
    const nextQty = target.qty - 1;

    setCartState((prev) => {
      const updatedItems =
        nextQty <= 0
          ? prev.items.filter((item) => item.id !== itemId)
          : prev.items.map((item) =>
              item.id === itemId ? { ...item, qty: nextQty } : item
            );

      return {
        restaurant: updatedItems.length === 0 ? null : prev.restaurant,
        items: updatedItems,
      };
    });

    if (isAuthenticated && isCustomer) {
      try {
        if (nextQty <= 0) {
          await cartService.removeItem(itemId);
        } else {
          await cartService.updateItem(itemId, nextQty);
        }
      } catch (e) {
        console.warn('Cart sync failed on decreaseQty:', e);
        setCartState(previousState);
      }
    }
  };

  const removeItem = async (itemId) => {
    if (isAuthenticated) {
      try {
        await cartService.removeItem(itemId);
      } catch (e) {
        console.warn('Server offline on removeItem:', e);
      }
    }

    setCartState((prev) => {
      const updatedItems = prev.items.filter((item) => item.id !== itemId);
      return {
        restaurant: updatedItems.length === 0 ? null : prev.restaurant,
        items: updatedItems,
      };
    });
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        await cartService.clearCart();
      } catch (e) {
        console.warn('Server offline on clearCart:', e);
      }
    }
    setCartState(EMPTY_CART);
    clearStoredCart();
  };

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const contextValue = useMemo(
    () => ({
      restaurant: cartState.restaurant,
      items: cartState.items,
      itemsCount,
      subtotal,
      deliveryFee,
      totalPrice,
      isDrawerOpen,
      conflictData,
      addItem,
      increaseQty,
      decreaseQty,
      removeItem,
      clearCart,
      openDrawer,
      closeDrawer,
      resolveConflictAndReplace,
      cancelConflict,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      cartState.restaurant,
      cartState.items,
      itemsCount,
      subtotal,
      deliveryFee,
      totalPrice,
      isDrawerOpen,
      conflictData,
      openDrawer,
      closeDrawer,
    ]
  );

  return (
    <CartContext.Provider value={contextValue}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
