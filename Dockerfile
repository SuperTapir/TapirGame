FROM harbor.qihoo.net/xny-ztzcb-finer-library/fw-node:24.21.0 AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM harbor.qihoo.net/xny-ztzcb-finer-library/fw-nginx:1.30.2

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
