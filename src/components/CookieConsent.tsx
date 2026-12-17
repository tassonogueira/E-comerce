import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, X, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface CookieConsentProps {
  onOpenPrivacy: () => void;
}

export const CookieConsent: React.FC<CookieConsentProps> = ({ onOpenPrivacy }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cookieConsent');
    if (!consent) {
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('cookieConsent', 'accepted');
    setIsVisible(false);
    // Trigger login suggestion after cookies are accepted
    window.dispatchEvent(new CustomEvent('showLoginSuggestion'));
  };

  const handleDecline = () => {
    localStorage.setItem('cookieConsent', 'declined');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:w-[400px] z-[100]"
      >
        <div className="bg-zinc-900/95 border border-white/10 p-6 rounded-3xl shadow-2xl backdrop-blur-2xl">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-accent/10 rounded-2xl shrink-0">
              <ShieldCheck className="h-6 w-6 text-accent" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-[0.2em]">Privacidade & Cookies</h3>
              <p className="text-xs text-white/60 leading-relaxed font-light">
                Utilizamos cookies para personalizar sua experiência, analisar o tráfego do site e garantir a segurança das suas transações. Ao clicar em "Aceitar", você concorda com o uso de cookies. 
                <button 
                  onClick={onOpenPrivacy}
                  className="text-accent hover:underline ml-1 inline-block"
                >
                  Leia nossa Política de Privacidade.
                </button>
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={handleDecline}
              className="flex-1 bg-white/5 border border-white/10 text-white py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 transition-all"
            >
              Recusar
            </button>
            <button 
              onClick={handleAccept}
              className="flex-1 bg-accent text-black py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-accent/90 transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)]"
            >
              Aceitar
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
