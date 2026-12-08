ARG API_IMAGE=ghcr.io/lunarisapp/lunaris-api@sha256:fc5f683a86ea7741e9ff2f8098eeb98c1ba35fb948be87094968086fafd9c679
ARG WEB_IMAGE=ghcr.io/lunarisapp/lunaris-web@sha256:0efe34dba497dd1e44b761056bf253a9ae632af8ef04393ff10160898ffd7216
FROM oven/bun:1.4.0-alpine@sha256:07235578f79ef8c6f97d94aee7938e76f5cdba5f21ae5dbfdd3d3d38058437eb AS bun
FROM ${API_IMAGE} AS api
FROM ${WEB_IMAGE} AS web
FROM dxflrs/garage:v2.6.0@sha256:4b5a318fc9fe2fbec5d3af590eeafe05d83492e6411266fa0b9e215c20264013 AS garage
FROM journeyapps/powersync-service:1.29.1@sha256:4c6c2c4312e7339206dfbc5cc385ae2a6e29e2908fa0b2a2d669f07f3c959635
USER root
RUN apk add --no-cache bash postgresql17 postgresql17-contrib redis nginx supervisor curl openssl su-exec util-linux-misc ca-certificates gcompat \
    && addgroup -S lunaris && adduser -S -D -G lunaris lunaris \
    && mkdir -p /data /run/lunaris /app/.probes \
    && chown lunaris /app/.probes
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
COPY --from=api /opt/lunaris /opt/lunaris
COPY --from=web /srv /opt/lunaris/apps/web/dist
COPY --from=garage /garage /usr/local/bin/garage
COPY infra/railway/aio /opt/aio
COPY --chmod=755 infra/railway/garage/setup.sh /opt/aio/garage-setup.sh
COPY infra/local/config/sync_rules.yaml /app/sync_rules.yaml
COPY infra/railway/aio/powersync.yaml /app/powersync.yaml
RUN node /opt/aio/bind-powersync-loopback.mjs \
    && rm -f /etc/nginx/http.d/default.conf \
    && ln -s /opt/aio/nginx.conf /etc/nginx/http.d/lunaris.conf
ENV NODE_ENV=production DEPLOYMENT_MODE=self-hosted PORT=8080
EXPOSE 8080
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=15s --start-period=180s --retries=3 CMD /opt/aio/healthcheck.sh
ENTRYPOINT ["/opt/aio/entrypoint.sh"]
CMD []
