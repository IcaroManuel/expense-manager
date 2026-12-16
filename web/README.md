# Dividão Web

Front-end Angular PWA publicado na Vercel. A aplicação acessa a API no Render.

## Desenvolvimento

Requer Node.js 24. Na pasta `web`, execute `npm install --workspaces=false` e `npm run dev`. O front abre em `http://localhost:3000` e usa `http://localhost:3333` como URL padrão da API.

Defina `NG_APP_BACKEND_URL` no ambiente antes do build para usar outra API. O build também aceita `NEXT_PUBLIC_BACKEND_URL`, a variável do front anterior. Informe a URL pública do serviço sem o sufixo `/api`.

## Produção e testes

- `npm run build` gera a aplicação estática em `dist/browser`.
- `npm start` serve o build de produção localmente, com fallback para as rotas Angular.
- `npm run lint` executa o ESLint.
- `npm test` executa os testes unitários e de componente.
- `npm run test:e2e` executa os fluxos no Playwright com uma API simulada. Instale o navegador com `npx playwright install chromium` se necessário.

Na Vercel, configure a raiz do projeto como `web`, o preset Angular e a URL da API. O service worker é habilitado no build de produção. Ele guarda arquivos da aplicação e sinaliza quando há uma nova versão. Os dados financeiros são consultados na API online.
