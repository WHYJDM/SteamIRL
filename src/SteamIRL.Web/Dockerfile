FROM node:24-alpine AS build
WORKDIR /app
COPY src/SteamIRL.Web/package*.json ./
RUN npm ci
COPY src/SteamIRL.Web/ ./
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
ENV API_HOST=api:8080 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_FILTER=^(API_HOST|NGINX_LOCAL_RESOLVERS)$
COPY src/SteamIRL.Web/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=12 \
    CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
