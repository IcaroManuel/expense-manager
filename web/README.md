# Dividão Web

Front-end Angular PWA publicado na Vercel. A aplicação acessa a API no Render.

## Desenvolvimento

Requer Node.js 24. Na pasta `web`, execute `npm install --workspaces=false` e `npm run dev`. O front abre em `http://localhost:3000` e usa `http://localhost:3333` como URL padrão da API.

Para usar outra API no desenvolvimento ou no build local, defina `NG_APP_BACKEND_URL` sem o sufixo `/api`. O build local também aceita `NEXT_PUBLIC_BACKEND_URL`, a variável do front anterior.

## Produção e testes

- `npm run build` gera a aplicação estática em `dist/browser`.
- `npm run build:vercel` gera o build que usa `/api` no domínio do front-end.
- `npm start` serve o build de produção localmente, com fallback para as rotas Angular.
- `npm run lint` executa o ESLint.
- `npm test` executa os testes unitários e de componente.
- `npm run test:e2e` executa os fluxos no Playwright com uma API simulada. Instale o navegador com `npx playwright install chromium` se necessário.

Na Vercel, configure a raiz do projeto como `web` e use o preset Angular. O `vercel.json` encaminha `/api` para `https://expense-manager-mv8k.onrender.com/api`. A API usa seu próprio `DATABASE_URL` no Render para acessar o Neon. O service worker é habilitado no build de produção. Ele guarda arquivos da aplicação e sinaliza quando há uma nova versão. Os dados financeiros são consultados na API online.
