FROM dxflrs/garage:v2.6.0@sha256:4b5a318fc9fe2fbec5d3af590eeafe05d83492e6411266fa0b9e215c20264013 AS garage
FROM alpine:3.24
COPY --from=garage /garage /usr/local/bin/garage
COPY infra/self-host/garage.toml /etc/garage.toml
COPY --chmod=755 infra/railway/garage/setup.sh infra/railway/garage/start.sh /usr/local/bin/
ENTRYPOINT ["/usr/local/bin/start.sh"]
