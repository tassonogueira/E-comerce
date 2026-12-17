# E-comerce — Black Tie Fragrances

Loja online de fragrâncias (projeto **Black Tie Fragrances**), em andamento.

## Problema

Uma perfumaria precisa apresentar o catálogo de forma atrativa e permitir que o cliente monte o pedido sem fricção: ver detalhes do produto, favoritar, colocar no carrinho e finalizar a compra. Este projeto implementa essa vitrine e esse fluxo de compra em uma aplicação web única, com área administrativa para gerenciar a loja.

## Funcionalidades

- Catálogo de produtos com cards e modal de detalhes (`ProductCard` e `ProductModal`)
- Favoritos (`FavoritesModal`)
- Carrinho de compras (`CartDrawer`)
- Checkout (`CheckoutModal`)
- Autenticação de usuários (`AuthModal`), com Firebase/Firestore no projeto
- Painel administrativo (`AdminPanel`), com gráficos via Recharts
- Páginas legais e consentimento de cookies (`LegalModals` e `CookieConsent`)
- Cabeçalho, rodapé e seções da loja (`Header`, `Footer`, `Hero` e `Sections`)

> Status: projeto em andamento. Funcionalidades acima refletem os componentes presentes no código atual.

## Stack

- **Front-end:** React 19, TypeScript, Vite, Tailwind CSS 4, Motion e Lucide React
- **Back-end:** Node.js com Express (`server.ts`, executado com `tsx` em desenvolvimento)
- **Serviços e bibliotecas:** Firebase, Google GenAI (`@google/genai`), Recharts, `html2pdf.js` e `dotenv`

## Como rodar

Pré-requisitos: Node.js e npm instalados.

```bash
npm install
npm run dev
```

O script `dev` sobe o servidor Express (`tsx server.ts`), que serve a aplicação. O arquivo `.env.example` ainda não documenta variáveis de ambiente; a configuração do Firebase está nos arquivos `firebase-applet-config.json`, `firebase-blueprint.json` e `firestore.rules`. Nunca commite segredos em `.env`.

Para build de produção:

```bash
npm run build
npm start
```

## Estrutura

- `src/components/` — catálogo, carrinho, checkout, favoritos, autenticação e painel administrativo
- `src/context/`, `src/data/` e `src/lib/` — estado, dados e utilidades
- `server.ts` — servidor Express
