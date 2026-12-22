FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VITE_APP_NAME
ARG VITE_ACCENT_COLOR
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
# The backend, as this container reaches it, without a trailing slash.
ENV API_UPSTREAM=http://backend:8000
# Only this variable is filled in; nginx's own $variables stay as they are.
ENV NGINX_ENVSUBST_FILTER=^API_UPSTREAM$
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY docker/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO /dev/null http://127.0.0.1:8080/healthz
