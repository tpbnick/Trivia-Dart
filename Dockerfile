# Stage 1: Build static assets
FROM node:24-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_ENABLE_TRIVIADART=false
ARG VITE_SUPABASE_URL=""
ARG VITE_SUPABASE_APIKEY=""
ARG VITE_GIT_SHA=docker

ENV VITE_ENABLE_TRIVIADART=$VITE_ENABLE_TRIVIADART
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_APIKEY=$VITE_SUPABASE_APIKEY
ENV VITE_GIT_SHA=$VITE_GIT_SHA

RUN npm run build

# Stage 2: Serve with nginx
FROM nginx:alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
