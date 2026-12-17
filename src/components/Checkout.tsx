import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Phone, User, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { orderService } from '../services/orderService';

interface CheckoutProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Checkout: React.FC<CheckoutProps> = ({ isOpen, onClose }) => {
  const { cartItems, total, clearCart } = useCart();
  const { profile, user, isAuthenticated } = useAuth();
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: ''
  });

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      setFormData({
        name: profile?.name || user?.displayName || '',
        phone: profile?.phone || profile?.whatsapp || '',
        cep: profile?.address?.cep || '',
        street: profile?.address?.street || '',
        number: profile?.address?.number || '',
        complement: profile?.address?.complement || '',
        neighborhood: profile?.address?.neighborhood || '',
        city: profile?.address?.city || '',
        state: profile?.address?.state || ''
      });
    }
  }, [isOpen, profile, user, isAuthenticated]);

  const [shipping, setShipping] = useState(0);
  const [shippingDiscount, setShippingDiscount] = useState(0);

  const calculateShipping = (state: string) => {
    const stateShipping: { [key: string]: number } = {
      'RS': 15,
      'SC': 25,
      'PR': 25,
      'SP': 35,
      'RJ': 35,
      'MG': 35,
      'ES': 35
    };
    
    const cost = stateShipping[state] || 50;
    setShipping(cost);
    
    // Free shipping for orders over R$ 300
    if (total >= 300) {
      setShippingDiscount(cost);
    } else {
      setShippingDiscount(0);
    }
  };

  useEffect(() => {
    if (formData.state) {
      calculateShipping(formData.state);
    }
  }, [formData.state, total]);

  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setFormData(prev => ({ ...prev, cep: value }));

    if (value.length === 8) {
      setCepLoading(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${value}/json/`);
        const data = await response.json();
        
        if (!data.erro) {
          setFormData(prev => ({
            ...prev,
            street: data.logradouro,
            neighborhood: data.bairro,
            city: data.localidade,
            state: data.uf
          }));
          calculateShipping(data.uf);
        }
      } catch (error) {
        console.error('Error fetching CEP:', error);
      } finally {
        setCepLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Create order in Firestore
      const orderData = {
        userId: user?.uid || 'guest',
        items: cartItems.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image
        })),
        subtotal: total,
        shippingCost: shipping,
        discount: shippingDiscount,
        total: total + shipping - shippingDiscount,
        status: 'pending' as const,
        customerName: formData.name,
        customerEmail: user?.email || profile?.email || '',
        customerPhone: formData.phone,
        address: {
          cep: formData.cep,
          street: formData.street,
          number: formData.number,
          complement: formData.complement,
          neighborhood: formData.neighborhood,
          city: formData.city,
          state: formData.state
        }
      };

      await orderService.createOrder(orderData);

      // Generate WhatsApp message
      const itemsList = cartItems.map(item => `- ${item.quantity}x ${item.name} (${item.brand})`).join('\n');
      const addressString = `${formData.street}, ${formData.number}${formData.complement ? ` - ${formData.complement}` : ''}\n${formData.neighborhood}, ${formData.city} - ${formData.state}\nCEP: ${formData.cep}`;
      
      const formattedTotal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total + shipping - shippingDiscount);
      const formattedShipping = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(shipping);
      const formattedDiscount = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(shippingDiscount);

      const message = `*NOVO PEDIDO - BLACK TIE FRAGRANCES*\n\n` +
        `*Cliente:* ${formData.name}\n` +
        `*WhatsApp:* ${formData.phone}\n\n` +
        `*Endereço de Entrega:*\n${addressString}\n\n` +
        `*Produtos:*\n${itemsList}\n\n` +
        `*Subtotal:* ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)}\n` +
        `*Frete:* ${formattedShipping}${shippingDiscount > 0 ? ` (Desconto: -${formattedDiscount})` : ''}\n` +
        `*Total:* ${formattedTotal}`;
      
      const encodedMessage = encodeURIComponent(message);
      window.open(`https://wa.me/5511999999999?text=${encodedMessage}`, '_blank');
      
      setStep('success');
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Erro ao processar o pedido. Por favor, tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    clearCart();
    onClose();
    setStep('form');
  };

  const openAuth = () => {
    window.dispatchEvent(new CustomEvent('openAuth'));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[90] flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-zinc-950 border border-white/10 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl my-8"
          >
            {step === 'form' ? (
              <div className="p-8 md:p-12">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={onClose}
                      className="p-2 -ml-2 text-white/40 hover:text-white transition-colors flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Voltar
                    </button>
                    <h2 className="text-2xl font-light text-white tracking-tight">Finalizar Pedido</h2>
                  </div>
                  <button onClick={onClose} className="p-2 text-white/40 hover:text-white transition-colors">
                    <X className="h-6 w-6" />
                  </button>
                </div>

                {!isAuthenticated ? (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center mb-8">
                    <User className="h-12 w-12 text-accent mx-auto mb-4" />
                    <h3 className="text-xl font-light mb-2">Identificação Necessária</h3>
                    <p className="text-white/60 font-light mb-6">Para sua segurança e melhor atendimento, por favor faça login ou cadastre-se para continuar.</p>
                    <button 
                      onClick={openAuth}
                      className="bg-accent text-black px-8 py-3 rounded-xl font-bold hover:bg-accent/90 transition-all"
                    >
                      Entrar ou Cadastrar
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Nome Completo</label>
                        <div className="relative">
                          <User className="absolute left-4 top-3.5 h-5 w-5 text-white/20" />
                          <input
                            required
                            type="text"
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:border-white/30 transition-all"
                            placeholder="Seu nome"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">WhatsApp / Telefone</label>
                        <div className="relative">
                          <Phone className="absolute left-4 top-3.5 h-5 w-5 text-white/20" />
                          <input
                            required
                            type="tel"
                            value={formData.phone}
                            onChange={e => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:border-white/30 transition-all"
                            placeholder="(00) 00000-0000"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6 pt-6 border-t border-white/10">
                      <h3 className="text-xs uppercase tracking-[0.4em] text-white/30">Endereço de Entrega</h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">CEP</label>
                          <div className="relative">
                            <MapPin className="absolute left-4 top-3.5 h-5 w-5 text-white/20" />
                            <input
                              required
                              type="text"
                              maxLength={8}
                              value={formData.cep}
                              onChange={handleCepChange}
                              className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:border-white/30 transition-all"
                              placeholder="00000000"
                            />
                            {cepLoading && (
                              <Loader2 className="absolute right-4 top-3.5 h-5 w-5 text-accent animate-spin" />
                            )}
                          </div>
                        </div>
                        <div className="md:col-span-2 space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Rua / Logradouro</label>
                          <input
                            required
                            type="text"
                            value={formData.street}
                            onChange={e => setFormData({ ...formData, street: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 px-4 text-white focus:outline-none focus:border-white/30 transition-all"
                            placeholder="Nome da rua"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Número</label>
                          <input
                            required
                            type="text"
                            value={formData.number}
                            onChange={e => setFormData({ ...formData, number: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 px-4 text-white focus:outline-none focus:border-white/30 transition-all"
                            placeholder="123"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Complemento</label>
                          <input
                            type="text"
                            value={formData.complement}
                            onChange={e => setFormData({ ...formData, complement: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 px-4 text-white focus:outline-none focus:border-white/30 transition-all"
                            placeholder="Apto, Sala, etc"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Bairro</label>
                          <input
                            required
                            type="text"
                            value={formData.neighborhood}
                            onChange={e => setFormData({ ...formData, neighborhood: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 px-4 text-white focus:outline-none focus:border-white/30 transition-all"
                            placeholder="Seu bairro"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Cidade</label>
                          <input
                            required
                            type="text"
                            value={formData.city}
                            onChange={e => setFormData({ ...formData, city: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 px-4 text-white focus:outline-none focus:border-white/30 transition-all"
                            placeholder="Sua cidade"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Estado (UF)</label>
                          <input
                            required
                            type="text"
                            maxLength={2}
                            value={formData.state}
                            onChange={e => setFormData({ ...formData, state: e.target.value.toUpperCase() })}
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 px-4 text-white focus:outline-none focus:border-white/30 transition-all"
                            placeholder="SP"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-white/10 space-y-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-white/40 font-light">Subtotal</span>
                        <span className="text-white font-light">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-white/40 font-light">Frete</span>
                        <div className="text-right">
                          <span className={`text-white font-light ${shippingDiscount > 0 ? 'line-through text-white/20 mr-2' : ''}`}>
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(shipping)}
                          </span>
                          {shippingDiscount > 0 && (
                            <span className="text-accent font-medium">Grátis</span>
                          )}
                        </div>
                      </div>

                      {shippingDiscount > 0 && (
                        <div className="flex items-center justify-between text-xs bg-accent/5 border border-accent/10 p-3 rounded-xl">
                          <span className="text-accent/60">Parabéns! Você ganhou frete grátis</span>
                          <span className="text-accent">-{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(shippingDiscount)}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-4 border-t border-white/5">
                        <span className="text-white/40 font-light">Total do Pedido</span>
                        <span className="text-2xl font-medium text-white">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total + shipping - shippingDiscount)}
                        </span>
                      </div>
                      <button
                        disabled={loading}
                        type="submit"
                        className="w-full bg-white text-black py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 hover:bg-white/90 transition-all active:scale-[0.98] disabled:opacity-50"
                      >
                        {loading ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <>Confirmar Dados e Ir para WhatsApp</>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className="p-12 text-center space-y-8">
                <div className="flex justify-center">
                  <div className="p-6 bg-green-500/10 rounded-full">
                    <CheckCircle2 className="h-16 w-16 text-green-500" />
                  </div>
                </div>
                <div>
                  <h2 className="text-3xl font-light text-white mb-4">Pedido Recebido!</h2>
                  <p className="text-white/60 font-light max-w-md mx-auto">
                    Obrigado pela preferência, {formData.name.split(' ')[0]}. Entraremos em contato em breve para confirmar o pagamento e envio.
                  </p>
                </div>
                <div className="pt-8">
                  <button
                    onClick={handleFinish}
                    className="bg-white/5 border border-white/10 text-white px-8 py-4 rounded-2xl hover:bg-white/10 transition-all"
                  >
                    Voltar para a loja
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
