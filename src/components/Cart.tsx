import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { products } from '../data/products';
import { Product } from '../types';

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

export const Cart: React.FC<CartProps> = ({ isOpen, onClose, onCheckout }) => {
  const { 
    cartItems, 
    removeFromCart, 
    updateQuantity, 
    subtotal, 
    total, 
    applyCoupon, 
    removeCoupon, 
    appliedCoupon, 
    discountAmount,
    isFreeShipping,
    shippingCost,
    addToCart
  } = useCart();
  const { profile } = useAuth();
  const [couponCode, setCouponCode] = React.useState('');
  const [couponMessage, setCouponMessage] = React.useState<{ text: string; isError: boolean } | null>(null);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const result = applyCoupon(couponCode);
    setCouponMessage({ text: result.message, isError: !result.success });
    if (result.success) setCouponCode('');
    setTimeout(() => setCouponMessage(null), 3000);
  };

  // Suggestions logic: find products that could help reach R$ 300
  const suggestions = React.useMemo(() => {
    if (isFreeShipping || cartItems.length === 0) return [];
    const needed = 300 - subtotal;
    return products
      .filter(p => p.price >= needed * 0.5 && p.price <= needed * 1.5)
      .slice(0, 3);
  }, [isFreeShipping, subtotal, cartItems.length]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-zinc-950 border-l border-white/10 z-[70] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button 
                  onClick={onClose}
                  className="mr-2 p-2 -ml-2 text-white/40 hover:text-white transition-colors flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold"
                >
                  <ArrowRight className="h-4 w-4 rotate-180" />
                  Voltar
                </button>
                <ShoppingBag className="h-5 w-5 text-white/60" />
                <h2 className="text-xl font-light tracking-wider text-white">SACOLA</h2>
                <span className="text-xs bg-white/10 text-white/60 px-2 py-0.5 rounded-full">
                  {cartItems.length}
                </span>
              </div>
              <button onClick={onClose} className="p-2 text-white/60 hover:text-white transition-colors">
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {cartItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                  <div className="p-6 bg-white/5 rounded-full">
                    <ShoppingBag className="h-12 w-12 text-white/20" />
                  </div>
                  <div>
                    <p className="text-white/60 font-light">Sua sacola está vazia</p>
                    <button 
                      onClick={onClose}
                      className="mt-4 text-sm text-white underline underline-offset-4 hover:text-white/80 transition-colors"
                    >
                      Continuar comprando
                    </button>
                  </div>
                </div>
              ) : (
                cartItems.map((item) => (
                  <div key={item.id} className="flex gap-4 group">
                    <div className="w-24 h-24 bg-white/5 rounded-xl overflow-hidden flex-shrink-0">
                      <img 
                        src={item.image || undefined} 
                        alt={item.name} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-between py-1">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="text-sm font-medium text-white/90 line-clamp-1">{item.name}</h3>
                          <button 
                            onClick={() => removeFromCart(item.id)}
                            className="p-1 text-white/20 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-[10px] uppercase tracking-widest text-white/40 mt-1">{item.brand}</p>
                      </div>
                      
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-white/10 rounded-lg bg-white/5">
                          <button 
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="p-1.5 text-white/60 hover:text-white transition-colors"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center text-xs text-white">{item.quantity}</span>
                          <button 
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="p-1.5 text-white/60 hover:text-white transition-colors"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="text-sm font-medium text-white">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {/* Upsell Suggestions */}
              {suggestions.length > 0 && (
                <div className="mt-12 pt-8 border-t border-white/5">
                  <h4 className="text-[10px] uppercase tracking-[0.2em] text-accent mb-4 font-bold">Sugestões para Frete Grátis</h4>
                  <div className="space-y-4">
                    {suggestions.map(product => (
                      <div key={product.id} className="flex items-center gap-4 bg-white/5 p-3 rounded-2xl border border-white/5">
                        <img src={product.image || undefined} alt={product.name} className="w-12 h-12 object-cover rounded-lg" />
                        <div className="flex-1">
                          <p className="text-[10px] font-medium text-white line-clamp-1">{product.name}</p>
                          <p className="text-[10px] text-white/40">R$ {product.price.toFixed(2)}</p>
                        </div>
                        <button 
                          onClick={() => addToCart(product)}
                          className="p-2 text-accent hover:bg-accent/10 rounded-full transition-colors"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {cartItems.length > 0 && (
              <div className="p-6 border-t border-white/10 bg-black/40 backdrop-blur-xl space-y-6">
                {/* Free Shipping Progress */}
                <div className="bg-white/5 border border-white/10 p-4 rounded-2xl mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] uppercase tracking-widest text-white/40">Frete Grátis (Acima de R$ 300)</span>
                    <span className="text-[10px] font-bold text-accent">
                      {isFreeShipping ? 'CONQUISTADO' : `Faltam R$ ${(300 - subtotal).toFixed(2)}`}
                    </span>
                  </div>
                  <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((subtotal / 300) * 100, 100)}%` }}
                      className="h-full bg-accent"
                    />
                  </div>
                </div>

                {/* Coupon Section */}
                {!appliedCoupon ? (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="Código de desconto"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-accent transition-colors"
                    />
                    <button 
                      type="submit"
                      className="bg-white/10 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-white/20 transition-colors"
                    >
                      Aplicar
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between bg-accent/10 border border-accent/20 rounded-lg px-4 py-2">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-widest text-accent/60">Cupom Aplicado</span>
                      <span className="text-sm font-bold text-accent">{appliedCoupon.code}</span>
                    </div>
                    <button 
                      onClick={removeCoupon}
                      className="text-accent/60 hover:text-accent transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {couponMessage && (
                  <p className={`text-[10px] uppercase tracking-widest text-center ${couponMessage.isError ? 'text-red-400' : 'text-accent'}`}>
                    {couponMessage.text}
                  </p>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-white/60 font-light">Subtotal</span>
                    <span className="text-white">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(subtotal)}
                    </span>
                  </div>
                  
                  {discountAmount > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-accent font-light">Desconto</span>
                      <span className="text-accent">
                        -{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(discountAmount)}
                      </span>
                    </div>
                  )}

                  {profile ? (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60 font-light">Frete</span>
                      <span className={isFreeShipping ? 'text-green-400' : 'text-white'}>
                        {isFreeShipping ? 'Grátis' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(shippingCost)}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60 font-light italic">Frete</span>
                      <button 
                        onClick={() => { window.dispatchEvent(new CustomEvent('openAuth')); }}
                        className="text-[10px] text-accent underline underline-offset-2 uppercase tracking-widest"
                      >
                        Identifique-se para calcular
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-white font-medium">Total</span>
                    <span className="text-xl font-bold text-accent">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(profile ? total : subtotal - discountAmount)}
                    </span>
                  </div>
                </div>

                <button 
                  onClick={onCheckout}
                  className="w-full bg-accent text-black py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-accent/90 transition-all group shadow-[0_0_20px_rgba(212,175,55,0.2)]"
                >
                  Finalizar Pedido
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <p className="text-[10px] text-center text-white/40 uppercase tracking-[0.2em]">
                  Frete calculado na próxima etapa
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
