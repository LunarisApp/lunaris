FROM ghcr.io/lunarisapp/lunaris-web@sha256:0efe34dba497dd1e44b761056bf253a9ae632af8ef04393ff10160898ffd7216
COPY infra/self-host/Caddyfile /etc/caddy/Caddyfile
RUN sed -i \
    -e 's/api:3000/{$API_UPSTREAM}/g' \
    -e 's/powersync:80/{$SYNC_UPSTREAM}/g' \
    -e 's/garage:3900/{$STORAGE_UPSTREAM}/g' \
    /etc/caddy/Caddyfile
RUN printf '\nhttp://healthcheck.railway.app {\n\trespond /health "ok" 200\n\trespond 404\n}\n' >> /etc/caddy/Caddyfile
