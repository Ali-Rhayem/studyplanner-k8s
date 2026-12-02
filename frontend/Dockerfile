# ---- StudyPlanner frontend (React + Vite, served by Nginx) ----
# Multi-stage build: stage 1 builds the React app, stage 2 only keeps the static files.

# Stage 1 - build
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
# npm ci needs the lock file to match exactly; a lock file regenerated on Windows can
# miss Linux-only optional packages, so fall back to npm install in that case
RUN npm ci || npm install --no-audit --no-fund
COPY . .
# version shown in the footer - change it with: docker build --build-arg APP_VERSION=v2.0 ...
ARG APP_VERSION=v1.0
ENV VITE_APP_VERSION=$APP_VERSION
RUN npm run build

# Stage 2 - serve with nginx
FROM nginx:1.27-alpine

# where nginx should forward /api requests (name of the backend service on the docker network)
# (overridden in Kubernetes by the ConfigMap with the full service DNS name)
ENV BACKEND_URL=http://backend:5000
# let the nginx entrypoint read the DNS server from /etc/resolv.conf (Docker or Kubernetes)
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1

# nginx image runs envsubst on /etc/nginx/templates/*.template at startup
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ > /dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
