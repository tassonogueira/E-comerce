import React from 'react';
import { motion } from 'motion/react';
import { Heart, ShoppingCart, Eye } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onViewDetails }) => {
  const { addToCart } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="group relative bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-white/20 transition-all duration-500"
    >
      {/* Image Container */}
      <div 
        className="aspect-[4/5] overflow-hidden relative cursor-pointer"
        onClick={() => onViewDetails(product)}
      >
        <img 
          src={product.image || undefined} 
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          referrerPolicy="no-referrer"
        />

        {/* Favorite Button (Always Visible) */}
        <button 
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(product);
          }}
          className={`absolute top-4 right-4 z-10 p-2.5 rounded-full backdrop-blur-md transition-all duration-300 shadow-lg ${
            isFavorite(product.id) 
              ? 'bg-accent text-black scale-110' 
              : 'bg-black/40 text-white hover:bg-white hover:text-black hover:scale-110'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite(product.id) ? 'fill-current' : ''}`} />
        </button>
        
        {/* Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {product.isNew && (
            <span className="bg-white text-black text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider">Novo</span>
          )}
          {product.isBestSeller && (
            <span className="bg-black/50 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider border border-white/10">Best Seller</span>
          )}
        </div>

        {/* Quick Actions Overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-4">
          <button 
            onClick={() => onViewDetails(product)}
            className="p-3 bg-black/50 text-white rounded-full backdrop-blur-md hover:bg-white hover:text-black transition-all duration-300"
          >
            <Eye className="h-5 w-5" />
          </button>
          <button 
            onClick={() => addToCart(product)}
            className="p-3 bg-black/50 text-white rounded-full backdrop-blur-md hover:bg-white hover:text-black transition-all duration-300"
          >
            <ShoppingCart className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">{product.brand}</p>
        <h3 
          className="text-sm font-medium text-white/90 line-clamp-1 group-hover:text-white transition-colors cursor-pointer"
          onClick={() => onViewDetails(product)}
        >
          {product.name}
        </h3>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-lg font-light text-accent">
            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}
          </p>
          <button 
            onClick={() => addToCart(product)}
            className="p-2 bg-white/10 text-white rounded-full hover:bg-white hover:text-black transition-all duration-300"
          >
            <ShoppingCart className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};
