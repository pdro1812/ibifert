#!/bin/sh
# Executado pelo /docker-entrypoint.sh da imagem oficial do nginx antes de
# ele subir. Deixa um laço em segundo plano que recarrega o nginx a cada 6 h,
# para ele passar a servir o certificado renovado pelo serviço certbot do
# docker-compose.prod.yml (AUD-16). O reload não derruba conexões.
(
  while :; do
    sleep 21600
    nginx -s reload
  done
) >/dev/null 2>&1 &
