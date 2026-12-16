FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install --no-audit --no-fund
COPY . .
ARG NG_APP_BACKEND_URL
ARG NEXT_PUBLIC_BACKEND_URL
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY --from=build /app/dist/browser ./dist/browser
COPY scripts/serve.mjs ./scripts/serve.mjs
EXPOSE 3000
CMD ["node", "scripts/serve.mjs"]
