import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronRight, 
  ChevronLeft,
  Star, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  Instagram, 
  Facebook, 
  Mail,
  ArrowUp,
  MessageCircle,
  SlidersHorizontal,
  X
} from 'lucide-react';

// Components
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { Cart } from './components/Cart';
import { Favorites } from './components/Favorites';
import { Checkout } from './components/Checkout';
import { AuthModal } from './components/AuthModal';
import { AdminPanel } from './components/AdminPanel';
import { CookieConsent } from './components/CookieConsent';
import { LoginSuggestion } from './components/LoginSuggestion';
import { SplashScreen } from './components/SplashScreen';
import { LegalPages } from './components/LegalPages';

// Contexts
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { AuthProvider, useAuth } from './context/AuthContext';

// Data
import { products as initialProducts } from './data/products';
import { Product } from './types';
import { productService } from './services/productService';

const AppContent: React.FC = () => {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [legalPage, setLegalPage] = useState<'terms' | 'privacy' | 'returns' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'name' | 'brand'>('featured');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeBrand, setActiveBrand] = useState<string | null>(null);

  const carouselSlides = [
    {
      image: "/images/perfume.webp",
      title: "BLACK TIE",
      subtitle: "Fragrances",
      description: "Exclusividade em cada nota. Descubra a essência da sofisticação."
    },
    {
      image: "/images/body-splash.webp",
      title: "ESSÊNCIA",
      subtitle: "Pura",
      description: "Fragrâncias que contam histórias e marcam momentos inesquecíveis."
    },
    {
      image: "/images/body-lotion.webp",
      title: "LUXO",
      subtitle: "Acessível",
      description: "A melhor curadoria de perfumes importados com o melhor custo-benefício."
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOpenAuth = () => setIsAuthOpen(true);
    window.addEventListener('openAuth', handleOpenAuth);
    return () => window.removeEventListener('openAuth', handleOpenAuth);
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setIsLoading(true);
        let data = await productService.getAllProducts();
        
        if (data.length === 0) {
          await productService.seedProducts(initialProducts);
          data = await productService.getAllProducts();
        }
        
        setProducts(data);
      } catch (error) {
        console.error('Error loading products:', error);
        setProducts(initialProducts);
      } finally {
        setIsLoading(false);
      }
    };

    loadProducts();
  }, []);

  const categories = ['Todos', 'Perfume', 'Body Splash', 'Body Lotion'];

  const productsWithMarkup = useMemo(() => {
    return products.map(p => ({
      ...p,
      price: p.price * 1.95
    }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    let result = productsWithMarkup.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           p.brand.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === 'Todos' || p.category === activeCategory;
      const matchesBrand = !activeBrand || p.brand === activeBrand;
      return matchesSearch && matchesCategory && matchesBrand;
    });

    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'brand':
        result.sort((a, b) => a.brand.localeCompare(b.brand));
        break;
      default:
        // Featured - keep original order
        break;
    }

    return result;
  }, [searchQuery, activeCategory, sortBy, productsWithMarkup]);

  const [productIndex, setProductIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (filteredProducts.length <= (isMobile ? 1 : 2)) return;
    const timer = setInterval(() => {
      setProductIndex((prev) => (prev + 1) % filteredProducts.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [filteredProducts.length, isMobile]);

  useEffect(() => {
    setProductIndex(0);
  }, [searchQuery, activeCategory, sortBy, activeBrand]);

  const isAnyModalOpen = useMemo(() => {
    return !!selectedProduct || isCartOpen || isFavoritesOpen || isCheckoutOpen || isAuthOpen || isAdminPanelOpen || !!legalPage;
  }, [selectedProduct, isCartOpen, isFavoritesOpen, isCheckoutOpen, isAuthOpen, isAdminPanelOpen, legalPage]);

  useEffect(() => {
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isAnyModalOpen]);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-white selection:text-black">
      <Navbar 
        onOpenCart={() => setIsCartOpen(true)}
        onOpenFavorites={() => setIsFavoritesOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenAdmin={() => setIsAdminPanelOpen(true)}
        onSearch={setSearchQuery}
      />

      {/* Hero Section (Carousel) */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentSlide}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
            className="absolute inset-0 z-0"
          >
            <img 
              src={carouselSlides[currentSlide].image || undefined} 
              alt={carouselSlides[currentSlide].title}
              className="w-full h-full object-cover opacity-50 scale-105"
            />
            <div className="absolute inset-0 carousel-gradient" />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 max-w-7xl mx-auto px-4 text-center">
          <motion.p 
            key={`p-${currentSlide}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs uppercase tracking-[0.6em] text-accent mb-6 font-semibold"
          >
            {carouselSlides[currentSlide].description}
          </motion.p>
          <motion.h1 
            key={`h1-${currentSlide}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-8xl font-light tracking-tighter mb-12"
          >
            {carouselSlides[currentSlide].title} <br />
            <span className="italic font-serif text-accent">{carouselSlides[currentSlide].subtitle}</span>
          </motion.h1>
          <motion.div 
            key={`btns-${currentSlide}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-6"
          >
            <button 
              onClick={() => scrollToSection('produtos')}
              className="bg-accent text-black px-10 py-4 rounded-full font-bold flex items-center gap-2 hover:bg-accent/90 transition-all group shadow-[0_0_20px_rgba(212,175,55,0.3)]"
            >
              Explorar Coleção
              <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button 
              onClick={() => scrollToSection('marcas')}
              className="bg-white/5 backdrop-blur-md border border-white/10 text-white px-10 py-4 rounded-full font-semibold hover:bg-white/10 transition-all"
            >
              Nossas Marcas
            </button>
          </motion.div>
        </div>

        {/* Carousel Controls */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-4 md:px-8 flex justify-between pointer-events-none">
          <button 
            onClick={() => setCurrentSlide((prev) => (prev - 1 + carouselSlides.length) % carouselSlides.length)}
            className="p-4 rounded-full bg-black/20 backdrop-blur-sm text-white/40 hover:text-white hover:bg-black/40 transition-all pointer-events-auto border border-white/5"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button 
            onClick={() => setCurrentSlide((prev) => (prev + 1) % carouselSlides.length)}
            className="p-4 rounded-full bg-black/20 backdrop-blur-sm text-white/40 hover:text-white hover:bg-black/40 transition-all pointer-events-auto border border-white/5"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>

        {/* Carousel Indicators */}
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex gap-3">
          {carouselSlides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              className={`h-1 transition-all duration-500 rounded-full ${currentSlide === idx ? 'w-12 bg-accent' : 'w-4 bg-white/20'}`}
            />
          ))}
        </div>

        {/* Scroll Indicator */}
        <motion.div 
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 text-white/20"
        >
          <div className="w-[1px] h-12 bg-gradient-to-b from-white/40 to-transparent mx-auto" />
        </motion.div>
      </section>

      {/* Features Bar */}
      <section className="bg-zinc-950 border-y border-white/5 py-10">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-center justify-center gap-4 text-white/60">
            <ShieldCheck className="h-6 w-6 text-white/40" />
            <span className="text-xs uppercase tracking-widest">Produtos 100% Originais</span>
          </div>
          <div className="flex items-center justify-center gap-4 text-white/60 border-x border-white/5">
            <Truck className="h-6 w-6 text-white/40" />
            <span className="text-xs uppercase tracking-widest">Envio para todo Brasil</span>
          </div>
          <div className="flex items-center justify-center gap-4 text-white/60">
            <RotateCcw className="h-6 w-6 text-white/40" />
            <span className="text-xs uppercase tracking-widest">Atendimento Personalizado</span>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section id="produtos" className="py-24 max-w-7xl mx-auto px-4">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-16 gap-8 w-full">
            <div className="flex-1">
              <h2 className="text-4xl font-light tracking-tight mb-4">Nossa Coleção</h2>
              <p className="text-white/40 font-light max-w-md">Uma curadoria exclusiva das melhores fragrâncias do mundo, selecionadas para personalidades marcantes.</p>
            </div>
            
            <div className="flex flex-col md:flex-row items-center gap-4 w-full lg:w-auto">
              {/* Search Box */}
              <div className="relative w-full md:w-64">
                <input 
                  type="text"
                  placeholder="Buscar produto..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 text-white text-xs uppercase tracking-widest px-10 py-3 rounded-full focus:outline-none focus:border-accent transition-all"
                />
                <SlidersHorizontal className="absolute left-4 top-3.5 h-3 w-3 text-white/40" />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-3.5 text-white/40 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Sort */}
              <div className="relative group w-full md:w-auto">
                <select 
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full appearance-none bg-white/5 border border-white/10 text-white/60 text-xs uppercase tracking-widest px-10 py-3 rounded-full focus:outline-none focus:border-accent hover:text-white transition-all cursor-pointer"
                >
                  <option value="featured">Ordenar</option>
                  <option value="price-asc">Menor Preço</option>
                  <option value="price-desc">Maior Preço</option>
                  <option value="name">Nome (A-Z)</option>
                  <option value="brand">Marca</option>
                </select>
                <SlidersHorizontal className="absolute left-4 top-3.5 h-3 w-3 text-white/40" />
              </div>
            </div>
          </div>

          {/* Categories Filter */}
          <div className="flex flex-wrap gap-2 mb-12">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-6 py-2 rounded-full text-xs uppercase tracking-widest transition-all ${
                  activeCategory === cat 
                    ? 'bg-accent text-black font-bold' 
                    : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10 border border-white/5'
                }`}
              >
                {cat}
              </button>
            ))}
            {activeBrand && (
              <button
                onClick={() => setActiveBrand(null)}
                className="px-6 py-2 rounded-full text-xs uppercase tracking-widest bg-accent/20 text-accent font-bold border border-accent/30 flex items-center gap-2"
              >
                Marca: {activeBrand}
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

        {/* Carousel Grid */}
        <div className="relative group">
          {isLoading ? (
            <div className="flex justify-center py-24 w-full">
              <div className="h-12 w-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <div className="overflow-hidden px-4 -mx-4">
                <motion.div 
                  className="flex gap-4"
                  animate={{ x: `-${productIndex * (isMobile ? 100 : 25)}%` }}
                  transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
                >
                  {filteredProducts.map(product => (
                    <div key={product.id} className="w-[calc(100%)] sm:w-[calc(25%-12px)] flex-shrink-0">
                      <ProductCard 
                        product={product} 
                        onViewDetails={setSelectedProduct}
                      />
                    </div>
                  ))}
                </motion.div>
              </div>

              {/* Navigation Buttons */}
              {filteredProducts.length > (isMobile ? 1 : 4) && (
                <>
                  <button 
                    onClick={() => setProductIndex(prev => Math.max(0, prev - 1))}
                    className={`absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 p-4 rounded-full bg-black/80 backdrop-blur-md border border-white/10 text-white transition-all z-10 shadow-2xl ${productIndex === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button 
                    onClick={() => setProductIndex(prev => Math.min(filteredProducts.length - (isMobile ? 1 : 4), prev + 1))}
                    className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 p-4 rounded-full bg-black/80 backdrop-blur-md border border-white/10 text-white transition-all z-10 shadow-2xl ${productIndex >= filteredProducts.length - (isMobile ? 1 : 4) ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>

                  {/* Pagination Dots */}
                  <div className="flex justify-center gap-2 mt-12">
                    {Array.from({ length: Math.ceil(filteredProducts.length / (isMobile ? 1 : 4)) }).map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setProductIndex(idx * (isMobile ? 1 : 4))}
                        className={`h-1 rounded-full transition-all duration-500 ${
                          Math.floor(productIndex / (isMobile ? 1 : 4)) === idx 
                            ? 'w-12 bg-accent' 
                            : 'w-3 bg-white/10 hover:bg-white/30'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {filteredProducts.length === 0 && (
          <div className="py-24 text-center">
            <p className="text-white/40 font-light">Nenhum produto encontrado para sua busca.</p>
            <button 
              onClick={() => { setSearchQuery(''); setActiveCategory('Todos'); }}
              className="mt-4 text-white underline underline-offset-4"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </section>

      {/* Brands Section */}
      <section id="marcas" className="py-24 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-center text-xs uppercase tracking-[0.6em] text-white/40 mb-16">Marcas de Prestígio</h2>
          <div className="flex flex-wrap justify-center items-center gap-12 md:gap-24">
            {['Lattafa', 'Maison Alhambra', 'Orientica', 'Armaf', 'Medicube', 'Victorias Secret'].map(brand => (
              <button 
                key={brand} 
                onClick={() => {
                  setActiveBrand(brand);
                  scrollToSection('produtos');
                }}
                className="text-2xl font-serif italic tracking-widest opacity-30 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-700 cursor-pointer"
              >
                {brand}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-24 border-t border-white/5">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-light mb-8">Atendimento Exclusivo</h2>
          <p className="text-white/60 mb-12 font-light leading-relaxed">
            Nossa equipe está à disposição para ajudar você a encontrar a fragrância perfeita. 
            Oferecemos consultoria personalizada totalmente online.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-8">
            <div className="p-8 bg-white/5 border border-white/10 rounded-3xl flex-1">
              <MessageCircle className="h-8 w-8 mx-auto mb-4 text-white/40" />
              <h3 className="text-sm uppercase tracking-widest mb-2">WhatsApp</h3>
              <p className="text-white/60 font-light">(11) 99999-9999</p>
            </div>
            <div className="p-8 bg-white/5 border border-white/10 rounded-3xl flex-1">
              <Mail className="h-8 w-8 mx-auto mb-4 text-white/40" />
              <h3 className="text-sm uppercase tracking-widest mb-2">E-mail</h3>
              <p className="text-white/60 font-light">contato@blacktie.com.br</p>
            </div>
            <div className="p-8 bg-white/5 border border-white/10 rounded-3xl flex-1">
              <Instagram className="h-8 w-8 mx-auto mb-4 text-white/40" />
              <h3 className="text-sm uppercase tracking-widest mb-2">Instagram</h3>
              <p className="text-white/60 font-light">@blacktiefragrances</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/5 bg-black">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
          <div>
            <h2 className="text-xl font-light tracking-[0.2em] text-white">
              BLACK TIE <span className="font-semibold text-[10px] block tracking-[0.4em] opacity-40">FRAGRANCES</span>
            </h2>
          </div>
          
          <div className="flex gap-8 text-white/40 text-xs uppercase tracking-widest">
            {isAdmin && (
              <button 
                onClick={() => setIsAdminPanelOpen(true)}
                className="text-accent font-bold hover:text-accent/80 transition-colors flex items-center gap-2"
              >
                <ShieldCheck className="h-3 w-3" />
                Painel Admin
              </button>
            )}
            <button onClick={() => setLegalPage('terms')} className="hover:text-white transition-colors">Termos</button>
            <button onClick={() => setLegalPage('privacy')} className="hover:text-white transition-colors">Privacidade</button>
            <button onClick={() => setLegalPage('returns')} className="hover:text-white transition-colors">Trocas</button>
          </div>

          <div className="text-white/20 text-[10px] uppercase tracking-widest">
            © 2026 Black Tie Fragrances. Todos os direitos reservados.
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductModal 
        product={selectedProduct} 
        onClose={() => setSelectedProduct(null)} 
      />
      <Cart 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        onCheckout={() => { setIsCartOpen(false); setIsCheckoutOpen(true); }}
      />
      <Favorites 
        isOpen={isFavoritesOpen} 
        onClose={() => setIsFavoritesOpen(false)} 
      />
      <Checkout 
        isOpen={isCheckoutOpen} 
        onClose={() => setIsCheckoutOpen(false)} 
      />
      <AuthModal 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        onOpenAdmin={() => setIsAdminPanelOpen(true)}
      />
      {isAdmin && isAdminPanelOpen && (
        <AdminPanel onClose={() => setIsAdminPanelOpen(false)} />
      )}
      <CookieConsent onOpenPrivacy={() => setLegalPage('privacy')} />
      <LoginSuggestion onOpenAuth={() => setIsAuthOpen(true)} />
      
      <LegalPages 
        isOpen={!!legalPage} 
        type={legalPage} 
        onClose={() => setLegalPage(null)}
        onSwitch={(type) => setLegalPage(type)}
      />

      {/* Floating Buttons */}
      <div className="fixed bottom-8 right-8 flex flex-col gap-4 z-40">
        <button 
          onClick={() => window.open('https://wa.me/5511999999999', '_blank')}
          className="p-4 bg-[#25D366] text-white rounded-full shadow-2xl hover:scale-110 transition-all active:scale-95"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
        <button 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="p-4 bg-white text-black rounded-full shadow-2xl hover:scale-110 transition-all active:scale-95"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <CartProvider>
        <FavoritesProvider>
          <SplashScreen />
          <AppContent />
        </FavoritesProvider>
      </CartProvider>
    </AuthProvider>
  );
};

export default App;
