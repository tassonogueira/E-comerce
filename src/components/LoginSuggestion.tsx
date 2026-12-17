import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogIn, X, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LoginSuggestionProps {
  onOpenAuth: () => void;
}

export const LoginSuggestion: React.FC<LoginSuggestionProps> = ({ onOpenAuth }) => {
  const [isVisible, setIsVisible] = useState(false);
  const { user, loading } = useAuth();

  useEffect(() => {
    const handleShow = () => {
      // Don't show if already logged in or still loading
      if (user || loading) return;
      
      // Show after a small delay once cookies are accepted
      setTimeout(() => setIsVisible(true), 800);
    };

    window.addEventListener('showLoginSuggestion', handleShow);
    return () => window.removeEventListener('showLoginSuggestion', handleShow);
  }, [user]);

  if (!isVisible || user || loading) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:w-[350px] z-[100]"
      >
        <div className="bg-accent border border-black/10 p-6 rounded-3xl shadow-2xl relative overflow-hidden">
          {/* Decorative background element */}
          <div className="absolute -right-4 -top-4 opacity-10">
            <Sparkles className="h-24 w-24 text-black" />
          </div>

          <button 
            onClick={() => setIsVisible(false)} 
            className="absolute top-4 right-4 text-black/40 hover:text-black transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative z-10">
            <h3 className="text-sm font-black text-black mb-2 uppercase tracking-tighter">Oferta de Boas-vindas</h3>
            <p className="text-xs text-black/80 mb-4 font-medium leading-relaxed">
              Cadastre-se agora e ganhe 10% de desconto na sua primeira compra de luxo.
            </p>
            
            <button 
              onClick={() => { setIsVisible(false); onOpenAuth(); }}
              className="w-full bg-black text-white py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-black/90 transition-all"
            >
              <LogIn className="h-4 w-4" />
              Criar Minha Conta
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
