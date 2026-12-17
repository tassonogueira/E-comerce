import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Heart, ShoppingCart, ShieldCheck, Truck, RotateCcw, MessageCircle, Star, Send, ArrowLeft } from 'lucide-react';
import { Product, Review } from '../types';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useAuth } from '../context/AuthContext';
import { productService } from '../services/productService';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { user, profile } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      loadReviews();
      setActiveImage(product.image || null);
    }
  }, [product]);

  const loadReviews = async () => {
    if (!product) return;
    const fetchedReviews = await productService.getReviewsByProductId(product.id);
    setReviews(fetchedReviews);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !product) return;

    setIsSubmitting(true);
    try {
      await productService.addReview({
        productId: product.id,
        userId: user.uid,
        userName: profile?.name || user.displayName || 'Usuário',
        rating: newRating,
        comment: newComment
      });
      setNewComment('');
      setNewRating(5);
      await loadReviews();
    } catch (error) {
      console.error('Error submitting review:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!product) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-md z-[80] flex items-center justify-center p-4 sm:p-6"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-zinc-900 border border-white/10 w-full max-w-5xl max-h-[95vh] md:max-h-[90vh] overflow-y-auto md:overflow-hidden rounded-3xl flex flex-col md:flex-row shadow-2xl relative scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
        >
          <button 
            onClick={onClose}
            className="absolute top-6 left-6 z-10 py-2 px-4 bg-black/50 backdrop-blur-md text-white/70 hover:text-white rounded-full border border-white/10 transition-all flex items-center gap-2 text-xs uppercase tracking-widest font-bold"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>

          <button 
            onClick={onClose}
            className="absolute top-6 right-6 z-10 p-2 bg-black/50 backdrop-blur-md text-white/70 hover:text-white rounded-full border border-white/10 transition-all"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Image Section */}
          <div className="md:w-1/2 bg-black flex flex-col items-center justify-center p-8 relative">
            <div className="flex-1 flex items-center justify-center w-full">
              <motion.img 
                key={activeImage || 'placeholder'}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                src={activeImage || undefined} 
                alt={product.name}
                className="max-w-full max-h-[50vh] object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            
            {/* Thumbnails */}
            {product.secondaryImages && product.secondaryImages.length > 0 && (
              <div className="flex gap-3 mt-6 pb-2 overflow-x-auto w-full justify-center">
                <button
                  onClick={() => setActiveImage(product.image)}
                  className={`w-16 h-16 rounded-xl border-2 transition-all overflow-hidden flex-shrink-0 ${activeImage === product.image ? 'border-accent' : 'border-white/10 opacity-50 hover:opacity-100'}`}
                >
                  <img src={product.image || undefined} alt="Main" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </button>
                {product.secondaryImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(img)}
                    className={`w-16 h-16 rounded-xl border-2 transition-all overflow-hidden flex-shrink-0 ${activeImage === img ? 'border-accent' : 'border-white/10 opacity-50 hover:opacity-100'}`}
                  >
                    <img src={img || undefined} alt={`Secondary ${idx}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Content Section */}
          <div className="md:w-1/2 p-8 md:p-12 overflow-y-auto flex flex-col">
            <div className="flex-1">
              <div className="flex justify-between items-start mb-2">
                <p className="text-xs uppercase tracking-[0.4em] text-white/40">{product.brand}</p>
                {product.sku && (
                  <p className="text-[10px] uppercase tracking-widest text-white/20">SKU: {product.sku}</p>
                )}
              </div>
              <h2 className="text-3xl font-light text-white mb-6 leading-tight">{product.name}</h2>
              
              <div className="flex items-baseline gap-4 mb-8">
                <span className="text-4xl font-light text-accent">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}
                </span>
                <span className="text-white/40 text-sm line-through">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price * 1.2)}
                </span>
              </div>

              <p className="text-white/60 leading-relaxed mb-8 font-light italic border-l-2 border-accent/30 pl-4">
                {product.fullDescription || `Sinta a exclusividade em cada borrifada. ${product.name} não é apenas um perfume, é uma declaração de presença. Criado para quem não aceita o comum, esta fragrância da ${product.brand} envolve seus sentidos em uma aura de mistério e sofisticação que dura o dia todo. Eleve sua autoconfiança e deixe sua marca por onde passar.`}
              </p>

              {/* Fragrance Notes */}
              {product.notes && (
                <div className="space-y-6 mb-10 bg-white/5 p-6 rounded-2xl border border-white/5">
                  <h3 className="text-xs uppercase tracking-[0.4em] text-accent mb-4">Pirâmide Olfativa</h3>
                  <div className="grid grid-cols-1 gap-6">
                    <div className="flex items-start gap-4">
                      <div className="w-1 h-12 bg-accent/20 rounded-full mt-1" />
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Notas de Topo</p>
                        <p className="text-sm text-white/80">{product.notes.top.join(', ')}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <div className="w-1 h-12 bg-accent/40 rounded-full mt-1" />
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Notas de Coração</p>
                        <p className="text-sm text-white/80">{product.notes.heart.join(', ')}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <div className="w-1 h-12 bg-accent rounded-full mt-1" />
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Notas de Base</p>
                        <p className="text-sm text-white/80">{product.notes.base.join(', ')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Features */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
                <div className="flex items-center gap-3 text-white/50 text-xs uppercase tracking-widest">
                  <ShieldCheck className="h-5 w-5 text-white/30" />
                  <span>100% Original</span>
                </div>
                <div className="flex items-center gap-3 text-white/50 text-xs uppercase tracking-widest">
                  <Truck className="h-5 w-5 text-white/30" />
                  <span>Envio Imediato</span>
                </div>
              </div>

              {/* Persuasive Badge */}
              <div className="mb-10 p-4 bg-accent/10 border border-accent/20 rounded-xl flex items-center gap-3">
                <Star className="h-5 w-5 text-accent fill-accent" />
                <p className="text-[10px] uppercase tracking-widest text-accent font-bold">
                  Garantia de Satisfação: Sinta o luxo ou seu dinheiro de volta
                </p>
              </div>

              {/* Reviews Section */}
              <div className="border-t border-white/10 pt-10 mb-10">
                <h3 className="text-xl font-light text-white mb-6 uppercase tracking-widest">Avaliações</h3>
                
                {/* Review Form */}
                {user ? (
                  <form onSubmit={handleSubmitReview} className="mb-10 bg-white/5 p-6 rounded-2xl border border-white/5">
                    <p className="text-xs uppercase tracking-widest text-white/40 mb-4">Deixe sua avaliação</p>
                    <div className="flex gap-2 mb-4">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewRating(star)}
                          className="transition-all hover:scale-110"
                        >
                          <Star 
                            className={`h-5 w-5 ${star <= newRating ? 'text-accent fill-accent' : 'text-white/20'}`} 
                          />
                        </button>
                      ))}
                    </div>
                    <div className="relative">
                      <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="O que você achou deste perfume?"
                        required
                        className="w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-accent transition-all h-24 resize-none mb-4"
                      />
                      <button
                        type="submit"
                        disabled={isSubmitting || !newComment.trim()}
                        className="absolute bottom-6 right-2 p-2 bg-accent text-black rounded-lg hover:bg-accent/90 transition-all disabled:opacity-50 disabled:scale-100 active:scale-95"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mb-10 p-6 rounded-2xl border border-dashed border-white/10 text-center">
                    <p className="text-sm text-white/40 font-light">
                      Faça login para avaliar este produto.
                    </p>
                  </div>
                )}

                {/* Reviews List */}
                <div className="space-y-6">
                  {reviews.length > 0 ? (
                    reviews.map((review) => (
                      <div key={review.id} className="border-b border-white/5 pb-6 last:border-0">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="text-sm font-medium text-white">{review.userName}</p>
                            <div className="flex gap-1 mt-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star 
                                  key={star}
                                  className={`h-3 w-3 ${star <= review.rating ? 'text-accent fill-accent' : 'text-white/10'}`} 
                                />
                              ))}
                            </div>
                          </div>
                          <span className="text-[10px] text-white/20 uppercase tracking-widest">
                            {review.createdAt?.toDate ? review.createdAt.toDate().toLocaleDateString('pt-BR') : 'Recentemente'}
                          </span>
                        </div>
                        <p className="text-sm text-white/60 font-light leading-relaxed">
                          {review.comment}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-white/20 font-light italic">Nenhuma avaliação ainda. Seja o primeiro a avaliar!</p>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-4 mt-auto">
              <div className="flex gap-4">
                <button 
                  onClick={() => {
                    addToCart(product);
                    onClose();
                  }}
                  className="flex-1 bg-white text-black py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 hover:bg-white/90 transition-all active:scale-[0.98]"
                >
                  <ShoppingCart className="h-5 w-5" />
                  Adicionar à Sacola
                </button>
                <button 
                  onClick={() => toggleFavorite(product)}
                  className={`p-4 rounded-2xl border transition-all active:scale-[0.98] ${
                    isFavorite(product.id) 
                      ? 'bg-white/10 border-white/20 text-white' 
                      : 'border-white/10 text-white/40 hover:text-white hover:border-white/20'
                  }`}
                >
                  <Heart className={`h-6 w-6 ${isFavorite(product.id) ? 'fill-current' : ''}`} />
                </button>
              </div>
              
              <button 
                onClick={() => {
                  const message = encodeURIComponent(`Olá! Tenho dúvidas sobre o produto: ${product.name} (${product.brand})`);
                  window.open(`https://wa.me/5511999999999?text=${message}`, '_blank');
                }}
                className="w-full bg-[#25D366]/10 text-[#25D366] border border-[#25D366]/20 py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 hover:bg-[#25D366]/20 transition-all active:scale-[0.98]"
              >
                <MessageCircle className="h-5 w-5" />
                Dúvidas no WhatsApp
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
