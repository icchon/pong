#!/bin/sh
apk add --no-cache gettext
envsubst '${PROD_DOMAIN}' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf
nginx -t
exec nginx -g "daemon off;"