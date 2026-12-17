import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Shield, FileText, RefreshCw } from 'lucide-react';

type LegalPageType = 'terms' | 'privacy' | 'returns';

interface LegalPagesProps {
  isOpen: boolean;
  type: LegalPageType | null;
  onClose: () => void;
  onSwitch: (type: LegalPageType) => void;
}

export const LegalPages: React.FC<LegalPagesProps> = ({ isOpen, type, onClose, onSwitch }) => {
  const content = {
    terms: {
      title: 'Termos de Uso',
      icon: <FileText className="h-8 w-8 text-accent" />,
      text: (
        <div className="space-y-6 text-white/70 font-light leading-relaxed">
          <p>Bem-vindo à Black Tie Fragrances. Ao acessar nosso site, você concorda em cumprir estes termos de serviço.</p>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">1. Uso do Site</h3>
            <p>O conteúdo deste site é para seu uso pessoal e não comercial. É proibida a reprodução total ou parcial sem autorização prévia.</p>
          </section>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">2. Precisão das Informações</h3>
            <p>Embora nos esforcemos para manter as informações precisas, não garantimos que as descrições dos produtos ou outros conteúdos sejam isentos de erros.</p>
          </section>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">3. Preços e Pagamentos</h3>
            <p>Reservamo-nos o direito de alterar preços sem aviso prévio. Todos os pagamentos são processados de forma segura.</p>
          </section>
        </div>
      )
    },
    privacy: {
      title: 'Política de Privacidade',
      icon: <Shield className="h-8 w-8 text-accent" />,
      text: (
        <div className="space-y-6 text-white/70 font-light leading-relaxed">
          <p>Sua privacidade é importante para nós. Esta política explica como coletamos e usamos seus dados.</p>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">1. Coleta de Dados</h3>
            <p>Coletamos informações que você nos fornece diretamente ao fazer um pedido ou criar uma conta, como nome, e-mail e endereço.</p>
          </section>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">2. Uso de Cookies</h3>
            <p>Utilizamos cookies para melhorar sua experiência de navegação e entender como você utiliza nosso site.</p>
          </section>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">3. Segurança</h3>
            <p>Implementamos medidas de segurança rigorosas para proteger suas informações contra acesso não autorizado.</p>
          </section>
        </div>
      )
    },
    returns: {
      title: 'Política de Trocas',
      icon: <RefreshCw className="h-8 w-8 text-accent" />,
      text: (
        <div className="space-y-6 text-white/70 font-light leading-relaxed">
          <p>Queremos que você esteja satisfeito com sua compra. Se precisar trocar um produto, siga as orientações abaixo.</p>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">1. Prazo para Troca</h3>
            <p>Você tem até 7 dias corridos após o recebimento para solicitar a troca ou devolução de produtos não abertos.</p>
          </section>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">2. Condições do Produto</h3>
            <p>O produto deve estar em sua embalagem original, lacrado e sem indícios de uso para que a troca seja efetuada.</p>
          </section>
          <section>
            <h3 className="text-white font-medium mb-2 uppercase tracking-widest text-sm">3. Processo de Solicitação</h3>
            <p>Entre em contato conosco via WhatsApp ou e-mail com o número do seu pedido para iniciar o processo.</p>
          </section>
        </div>
      )
    }
  };

  if (!type) return null;

  const currentPage = content[type];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black z-[100] overflow-y-auto"
        >
          <div className="max-w-3xl mx-auto px-6 py-24">
            <button 
              onClick={onClose}
              className="flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-12 group"
            >
              <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
              <span className="text-xs uppercase tracking-[0.2em]">Voltar para a Loja</span>
            </button>

            <div className="flex items-center gap-4 mb-8">
              {currentPage.icon}
              <h1 className="text-4xl font-light tracking-tight">{currentPage.title}</h1>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 md:p-12 mb-12">
              {currentPage.text}
            </div>

            <div className="border-t border-white/10 pt-12">
              <h4 className="text-xs uppercase tracking-[0.4em] text-white/30 mb-8 text-center">Outras Informações</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {type !== 'terms' && (
                  <button 
                    onClick={() => onSwitch('terms')}
                    className="p-6 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all text-center"
                  >
                    <FileText className="h-5 w-5 mx-auto mb-3 text-white/40" />
                    <span className="text-[10px] uppercase tracking-widest">Termos de Uso</span>
                  </button>
                )}
                {type !== 'privacy' && (
                  <button 
                    onClick={() => onSwitch('privacy')}
                    className="p-6 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all text-center"
                  >
                    <Shield className="h-5 w-5 mx-auto mb-3 text-white/40" />
                    <span className="text-[10px] uppercase tracking-widest">Privacidade</span>
                  </button>
                )}
                {type !== 'returns' && (
                  <button 
                    onClick={() => onSwitch('returns')}
                    className="p-6 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all text-center"
                  >
                    <RefreshCw className="h-5 w-5 mx-auto mb-3 text-white/40" />
                    <span className="text-[10px] uppercase tracking-widest">Trocas</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
