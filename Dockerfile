# ---- Stage 1: build the React client -------------------------------------
FROM node:20-alpine AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---- Stage 2: install server deps ----------------------------------------
FROM node:20-alpine AS server-deps
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci

# ---- Stage 3: runtime ------------------------------------------------------
FROM node:20-alpine
ENV NODE_ENV=production
ENV PORT=7860
WORKDIR /app/server

COPY --from=server-deps /app/server/node_modules ./node_modules
COPY server/src ./src
COPY server/package.json ./package.json
COPY server/tsconfig.json ./tsconfig.json

COPY --from=client-build /app/client/dist ../client/dist

EXPOSE 4000
CMD ["npm", "start"]
