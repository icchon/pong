FROM hashicorp/vault:latest

RUN apk add --no-cache jq netcat-openbsd

COPY setup.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/setup.sh

ENTRYPOINT ["setup.sh"]
