import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Heart, ShoppingCart, Trash2, ArrowLeft } from 'lucide-react';
import { useFavorites } from '../context/FavoritesContext';
import { useCart } from '../context/CartContext';

interface FavoritesProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Favorites: React.FC<FavoritesProps> = ({ isOpen, onClose }) => {
  const { favorites, toggleFavorite } = useFavorites();
  const { addToCart } = useCart();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-zinc-950 border-l border-white/10 z-[70] flex flex-col shadow-2xl"
          >
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button 
                  onClick={onClose}
                  className="mr-2 p-2 -ml-2 text-white/40 hover:text-white transition-colors flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Voltar
                </button>
                <Heart className="h-5 w-5 text-white/60" />
                <h2 className="text-xl font-light tracking-wider text-white uppercase">Lista de Desejos</h2>
                <span className="text-xs bg-white/10 text-white/60 px-2 py-0.5 rounded-full">
                  {favorites.length}
                </span>
              </div>
              <button onClick={onClose} className="p-2 text-white/60 hover:text-white transition-colors">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {favorites.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                  <div className="p-6 bg-white/5 rounded-full">
                    <Heart className="h-12 w-12 text-white/20" />
                  </div>
                  <div>
                    <p className="text-white/60 font-light">Sua lista de desejos está vazia</p>
                  </div>
                </div>
              ) : (
                favorites.map((product) => (
                  <div key={product.id} className="flex gap-4 group">
                    <div className="w-24 h-24 bg-white/5 rounded-xl overflow-hidden flex-shrink-0">
                      <img 
                        src={product.image || undefined} 
                        alt={product.name} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-between py-1">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="text-sm font-medium text-white/90 line-clamp-1">{product.name}</h3>
                          <button 
                            onClick={() => toggleFavorite(product)}
                            className="p-1 text-white/20 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-[10px] uppercase tracking-widest text-white/40 mt-1">{product.brand}</p>
                      </div>
                      
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-sm font-medium text-white">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}
                        </p>
                        <button 
                          onClick={() => {
                            addToCart(product);
                            toggleFavorite(product);
                          }}
                          className="flex items-center gap-2 text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg text-white transition-all"
                        >
                          <ShoppingCart className="h-3 w-3" />
                          Mover para sacola
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
