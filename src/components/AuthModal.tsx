import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, Lock, LogIn, AlertCircle, MapPin, User, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAdmin?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onOpenAdmin }) => {
  const { login, signup, loginWithGoogle } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [cep, setCep] = useState('');
  const [phone, setPhone] = useState('');
  const [cpf, setCpf] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [newsletter, setNewsletter] = useState(false);
  const [fragrancePreferences, setFragrancePreferences] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isAdminEmail = (email: string) => {
    return email === 'admin@example.com' || email === 'admin@example.com';
  };

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setCep(value);

    if (value.length === 8) {
      setIsLoading(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${value}/json/`);
        const data = await response.json();
        if (data.erro) {
          setError('CEP não encontrado.');
        }
      } catch (error) {
        console.error('Error fetching CEP:', error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (!validateEmail(email)) {
        setError('Por favor, insira um e-mail válido.');
        setIsLoading(false);
        return;
      }

      if (isLogin) {
        const result = await login(email, password);
        if (result.success) {
          if (result.isAdmin && onOpenAdmin) {
            onOpenAdmin();
          }
          onClose();
        } else {
          setError(result.error || 'Credenciais inválidas. Verifique seu e-mail e senha.');
        }
      } else {
        // Signup validation
        if (!name || !cep || !phone || !cpf || !birthDate) {
          setError('Por favor, preencha todos os campos obrigatórios.');
          setIsLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('As senhas não coincidem. Por favor, confirme sua senha corretamente.');
          setIsLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('A senha deve ter pelo menos 6 caracteres para sua segurança.');
          setIsLoading(false);
          return;
        }

        const result = await signup(email, password, name, cep, {
          phone,
          cpf,
          birthDate,
          preferences: {
            newsletter,
            fragrancePreferences
          }
        });
        if (result.success) {
          onClose();
        } else {
          setError(result.error || 'Erro ao criar conta. Verifique os dados e tente novamente.');
        }
      }
    } catch (err) {
      setError('Ocorreu um erro inesperado ao processar sua solicitação.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setIsLoading(true);
    try {
      const result = await loginWithGoogle();
      if (result.success) {
        if (result.isAdmin && onOpenAdmin) {
          onOpenAdmin();
        }
        onClose();
      } else {
        setError(result.error || 'Erro ao entrar com Google.');
      }
    } catch (err) {
      setError('Erro ao entrar com Google.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-zinc-900 border border-white/10 w-full max-w-md p-8 rounded-3xl shadow-2xl relative max-h-[90vh] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
        >
          <div className="flex justify-between items-center mb-6">
            <button 
              onClick={onClose}
              className="flex items-center gap-2 text-white/40 hover:text-white transition-all group"
            >
              <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Voltar</span>
            </button>
            <button 
              onClick={onClose}
              className="p-2 text-white/40 hover:text-white transition-all"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-light tracking-wider text-white mb-2 uppercase">
              {isLogin ? 'Identificação' : 'Cadastro'}
            </h2>
            <p className="text-white/40 text-xs uppercase tracking-widest">
              {isLogin ? 'Acesse sua conta' : 'Crie sua conta de luxo'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 max-h-[60vh] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Como devemos te chamar? (Alias)</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome ou apelido"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 pl-11 text-white focus:outline-none focus:border-accent transition-all"
                    required
                  />
                  <User className="absolute left-4 top-3.5 h-4 w-4 text-white/20" />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">E-mail</label>
              <div className="relative">
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 pl-11 text-white focus:outline-none focus:border-accent transition-all"
                  required
                />
                <Mail className="absolute left-4 top-3.5 h-4 w-4 text-white/20" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Senha</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 pl-11 pr-11 text-white focus:outline-none focus:border-accent transition-all"
                  required
                />
                <Lock className="absolute left-4 top-3.5 h-4 w-4 text-white/20" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-white/20 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {!isLogin && (
              <>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Confirmar Senha</label>
                  <div className="relative">
                    <input 
                      type={showPassword ? "text" : "password"} 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 pl-11 text-white focus:outline-none focus:border-accent transition-all"
                      required
                    />
                    <Lock className="absolute left-4 top-3.5 h-4 w-4 text-white/20" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">CEP (Para Entregas)</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      value={cep}
                      onChange={handleCepChange}
                      placeholder="00000-000"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 pl-11 text-white focus:outline-none focus:border-accent transition-all"
                      required
                    />
                    <MapPin className="absolute left-4 top-3.5 h-4 w-4 text-white/20" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">CPF</label>
                    <input 
                      type="text" 
                      value={cpf}
                      onChange={(e) => setCpf(e.target.value)}
                      placeholder="000.000.000-00"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-accent transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Telefone</label>
                    <input 
                      type="tel" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(00) 00000-0000"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-accent transition-all"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Data de Nascimento</label>
                  <input 
                    type="date" 
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-accent transition-all"
                    required
                  />
                </div>

                <div className="space-y-4 pt-2">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input 
                      type="checkbox" 
                      checked={newsletter}
                      onChange={(e) => setNewsletter(e.target.checked)}
                      className="hidden"
                    />
                    <div className={`h-5 w-5 rounded border transition-all flex items-center justify-center ${newsletter ? 'bg-accent border-accent' : 'border-white/20 group-hover:border-accent'}`}>
                      {newsletter && <LogIn className="h-3 w-3 text-black" />}
                    </div>
                    <span className="text-[10px] uppercase tracking-widest text-white/60 group-hover:text-white transition-colors">Quero receber ofertas exclusivas</span>
                  </label>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">Preferências de Fragrância</label>
                    <div className="flex flex-wrap gap-2">
                      {['Amadeirado', 'Floral', 'Cítrico', 'Oriental', 'Frutal', 'Aromático'].map((pref) => (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => {
                            if (fragrancePreferences.includes(pref)) {
                              setFragrancePreferences(fragrancePreferences.filter(p => p !== pref));
                            } else {
                              setFragrancePreferences([...fragrancePreferences, pref]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-full text-[9px] uppercase tracking-widest transition-all ${
                            fragrancePreferences.includes(pref)
                              ? 'bg-accent text-black font-bold'
                              : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {pref}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-2 text-red-400 text-xs bg-red-400/10 p-4 rounded-xl border border-red-400/20"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span className="font-bold uppercase tracking-widest text-[10px]">Aviso de Segurança</span>
                </div>
                <p className="leading-relaxed">{error}</p>
                {error.includes('fallback') || error.includes('emergência') ? (
                  <div className="mt-2 p-2 bg-black/20 rounded-lg border border-white/5 text-[9px] text-white/40 leading-tight">
                    <p className="mb-1 text-accent/80 font-bold uppercase tracking-tighter">Login de Emergência:</p>
                    {isAdminEmail(email) ? (
                      <button 
                        type="button"
                        onClick={async () => { 
                          setPassword('REMOVIDO'); 
                          setError(''); 
                          setIsLoading(true);
                          const result = await login(email, 'REMOVIDO');
                          setIsLoading(false);
                          if (result.success) {
                            if (result.isAdmin && onOpenAdmin) onOpenAdmin();
                            onClose();
                          } else {
                            setError(result.error || 'Erro no login de emergência.');
                          }
                        }}
                        className="w-full mt-1 bg-accent/20 text-accent py-2 rounded-lg font-bold uppercase tracking-widest hover:bg-accent/30 transition-all border border-accent/20"
                      >
                        Entrar em Modo de Emergência
                      </button>
                    ) : (
                      <p>O login de fallback permite acessar o painel, mas <strong className="text-white/60">não concede permissões no Firestore</strong>. Use o <strong className="text-accent">Google Login</strong> ou ative o provedor no Console.</p>
                    )}
                  </div>
                ) : null}
              </motion.div>
            )}

            <button 
              type="submit"
              disabled={isLoading}
              className="w-full bg-accent text-black py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-accent/90 transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(212,175,55,0.2)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="h-5 w-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  {isLogin ? (isAdminEmail(email) ? 'Acessar Painel' : 'Entrar') : 'Criar Conta'}
                </>
              )}
            </button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10"></div>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest">
                <span className="bg-zinc-900 px-4 text-white/20">Ou continue com</span>
              </div>
            </div>

            <button 
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full bg-white/5 border border-white/10 text-white py-4 rounded-xl font-medium flex items-center justify-center gap-3 hover:bg-white/10 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Google
            </button>
          </form>

          <div className="mt-6 text-center">
            <button 
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
              className="text-[10px] text-white/40 uppercase tracking-[0.2em] hover:text-accent transition-colors"
            >
              {isLogin ? 'Não tem uma conta? Cadastre-se' : 'Já tem uma conta? Entre aqui'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
