import React from 'react';
import { motion } from 'motion/react';
import { ShoppingCart, Heart, User, Search, Menu, X, LogOut, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  onOpenCart: () => void;
  onOpenFavorites: () => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onSearch: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onOpenCart, 
  onOpenFavorites, 
  onOpenAuth,
  onOpenAdmin,
  onSearch
}) => {
  const { cartItems } = useCart();
  const { favorites } = useFavorites();
  const { user, profile, isAdmin, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isVisible, setIsVisible] = React.useState(true);
  const [lastScrollY, setLastScrollY] = React.useState(0);

  React.useEffect(() => {
    const controlNavbar = () => {
      if (typeof window !== 'undefined') {
        if (window.scrollY > lastScrollY && window.scrollY > 100) { // if scroll down
          setIsVisible(false);
        } else { // if scroll up
          setIsVisible(true);
        }
        setLastScrollY(window.scrollY);
      }
    };

    window.addEventListener('scroll', controlNavbar);
    return () => {
      window.removeEventListener('scroll', controlNavbar);
    };
  }, [lastScrollY]);

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  const getDisplayName = () => {
    if (profile?.name) return profile.name;
    if (user?.displayName) return user.displayName;
    if (user?.email) return user.email.split('@')[0];
    return 'Minha Conta';
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/10 transition-transform duration-300 ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <div 
            className="flex-shrink-0 flex items-center cursor-pointer group"
            onClick={() => window.location.href = '/'}
          >
            <h1 className="text-2xl font-light tracking-[0.2em] text-white group-hover:text-accent transition-colors">
              BLACK TIE <span className="font-semibold text-xs block tracking-[0.4em] text-accent group-hover:text-white transition-colors">FRAGRANCES</span>
            </h1>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                placeholder="Buscar fragrância..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-full py-2 px-4 pl-10 text-sm text-white focus:outline-none focus:ring-1 focus:ring-white/30 w-64 transition-all"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-white/40" />
            </form>

            <div className="flex items-center space-x-6">
              <button 
                onClick={onOpenFavorites}
                title="Lista de Desejos"
                className="relative p-2 text-white/70 hover:text-white transition-colors"
              >
                <Heart className="h-6 w-6" />
                {favorites.length > 0 && (
                  <span className="absolute top-0 right-0 bg-accent text-black text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                    {favorites.length}
                  </span>
                )}
              </button>

              <button 
                onClick={onOpenCart}
                title="Carrinho"
                className="relative p-2 text-white/70 hover:text-white transition-colors"
              >
                <ShoppingCart className="h-6 w-6" />
                {cartCount > 0 && (
                  <span className="absolute top-0 right-0 bg-accent text-black text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>

              {isAdmin ? (
                <div className="flex items-center space-x-4 bg-accent/5 border border-accent/20 rounded-full px-4 py-1.5 shadow-[0_0_15px_rgba(212,175,55,0.1)]">
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse"></span>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-accent font-black">Administrador</span>
                    </div>
                    <span className="text-sm font-bold text-white truncate max-w-[150px]">
                      Olá, {getDisplayName()}
                    </span>
                  </div>
                  <div className="h-8 w-[1px] bg-white/10 mx-1"></div>
                  <button 
                    onClick={onOpenAdmin}
                    title="Painel Administrativo"
                    className="flex items-center gap-2 bg-accent text-black px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-accent/90 transition-all shadow-[0_0_10px_rgba(212,175,55,0.3)]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Painel Admin
                  </button>
                  <div className="h-8 w-[1px] bg-white/10 mx-1"></div>
                  <button 
                    onClick={logout}
                    title="Sair"
                    className="p-2 text-white/40 hover:text-red-400 transition-colors"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              ) : user ? (
                <div className="flex items-center space-x-4 bg-white/5 border border-white/10 rounded-full px-4 py-1.5">
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold">Cliente</span>
                    </div>
                    <button 
                      onClick={onOpenAuth}
                      className="text-sm font-bold text-white hover:text-accent transition-colors truncate max-w-[150px]"
                    >
                      Olá, {getDisplayName()}
                    </button>
                  </div>
                  <div className="h-8 w-[1px] bg-white/10 mx-1"></div>
                  <button 
                    onClick={logout}
                    title="Sair"
                    className="p-2 text-white/40 hover:text-red-400 transition-colors"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={onOpenAuth}
                  className="flex items-center space-x-3 p-2 text-white/70 hover:text-white transition-colors border border-white/10 rounded-full px-5 py-2 hover:bg-white/5 group"
                >
                  <div className="p-1.5 bg-white/10 rounded-full group-hover:bg-accent group-hover:text-black transition-all">
                    <User className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest">Entrar</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center space-x-4">
            <button onClick={onOpenCart} className="relative p-2 text-white">
              <ShoppingCart className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 bg-accent text-black text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-white p-2"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden bg-black border-b border-white/10 px-4 pt-2 pb-6 space-y-4"
        >
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              placeholder="Buscar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 pl-10 text-white focus:outline-none"
            />
            <Search className="absolute left-3 top-3.5 h-5 w-5 text-white/40" />
          </form>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => { onOpenFavorites(); setIsMenuOpen(false); }}
              className="flex items-center justify-center space-x-2 bg-white/5 border border-white/10 rounded-lg py-3 text-white"
            >
              <Heart className="h-5 w-5" />
              <span className="text-xs uppercase tracking-widest">Desejos</span>
            </button>
            <div className="flex flex-col gap-2">
              {isAdmin && (
                <button 
                  onClick={() => { onOpenAdmin(); setIsMenuOpen(false); }}
                  className="flex items-center justify-center space-x-2 bg-accent text-black rounded-lg py-3 text-xs font-bold uppercase tracking-widest shadow-[0_0_15px_rgba(212,175,55,0.3)]"
                >
                  <ShieldCheck className="h-5 w-5" />
                  <span>Painel Administrativo</span>
                </button>
              )}
              <button 
                onClick={() => { onOpenAuth(); setIsMenuOpen(false); }}
                className="flex items-center justify-between bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white w-full"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-1.5 bg-white/10 rounded-full">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium">{getDisplayName()}</span>
                    {user && (
                      <span className="text-[8px] uppercase tracking-widest text-accent font-bold">
                        {isAdmin ? 'Administrador' : 'Cliente'}
                      </span>
                    )}
                  </div>
                </div>
                {!user && <span className="text-[10px] uppercase tracking-widest text-white/40">Entrar</span>}
              </button>
              {user && (
                <button 
                  onClick={() => { logout(); setIsMenuOpen(false); }}
                  className="flex items-center justify-center space-x-2 bg-red-500/10 border border-red-500/20 rounded-lg py-3 text-red-400 text-xs font-bold uppercase tracking-widest"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Encerrar Sessão</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </nav>
  );
};
