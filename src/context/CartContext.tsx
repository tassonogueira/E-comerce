import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { CartItem, Product, Coupon } from '../types';

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  appliedCoupon: Coupon | null;
  discountAmount: number;
  subtotal: number;
  total: number;
  isFreeShipping: boolean;
  shippingCost: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  // Mock valid coupons
  const VALID_COUPONS: Coupon[] = [
    { code: 'BLACKTIE10', discountType: 'percentage', value: 10 },
    { code: 'WELCOME20', discountType: 'fixed', value: 20 },
    { code: 'LUXURY15', discountType: 'percentage', value: 15 },
  ];

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product: Product) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCartItems(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems(prev => prev.map(item => 
      item.id === productId ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => {
    setCartItems([]);
    setAppliedCoupon(null);
  };

  const applyCoupon = (code: string) => {
    const coupon = VALID_COUPONS.find(c => c.code.toUpperCase() === code.toUpperCase());
    if (coupon) {
      setAppliedCoupon(coupon);
      return { success: true, message: 'Cupom aplicado com sucesso!' };
    }
    return { success: false, message: 'Cupom inválido ou expirado.' };
  };

  const removeCoupon = () => setAppliedCoupon(null);

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  
  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      return (subtotal * appliedCoupon.value) / 100;
    }
    return Math.min(appliedCoupon.value, subtotal);
  }, [appliedCoupon, subtotal]);

  const totalAfterDiscount = Math.max(0, subtotal - discountAmount);

  const isFreeShipping = subtotal >= 300;
  
  // Dynamic shipping calculation based on CEP (simulated distance from SP: 01001-000)
  const shippingCost = useMemo(() => {
    if (isFreeShipping) return 0;
    
    const userProfile = localStorage.getItem('userProfile');
    if (!userProfile) return 0; // No profile, no shipping cost yet

    try {
      const { cep } = JSON.parse(userProfile);
      if (!cep) return 0;

      // Simulated logic: SP (starts with 0 or 1) is cheaper, others more expensive
      if (cep.startsWith('0') || cep.startsWith('1')) {
        return 15.00;
      } else if (cep.startsWith('2') || cep.startsWith('3')) {
        return 28.00;
      } else {
        return 35.00;
      }
    } catch (e) {
      return 0;
    }
  }, [isFreeShipping, cartItems]);

  return (
    <CartContext.Provider value={{ 
      cartItems, 
      addToCart, 
      removeFromCart, 
      updateQuantity, 
      clearCart, 
      applyCoupon,
      removeCoupon,
      appliedCoupon,
      discountAmount,
      subtotal,
      total: totalAfterDiscount + shippingCost,
      isFreeShipping,
      shippingCost
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
