#!/bin/sh

if [ -z "$ES_PASSWORD" ]; then
  echo "[setup] Set the ES_PASSWORD env variable in the .env file"
  exit 1
elif [ -z "$KIBANA_PASSWORD" ]; then
  echo "[setup] Set the KIBANA_PASSWORD env variable in the .env file"
  exit 1
fi

ES_HOME="/usr/share/elasticsearch"
CERT_DIR="${ES_HOME}/config/certs"
INSTANCES="${ES_HOME}/instances.yml"
CA_FILE="${CERT_DIR}/ca/ca.crt"

if [ ! -f $CERT_DIR/ca.zip ]; then
  echo "[setup] creating CA"
  bin/elasticsearch-certutil ca --silent --pem -out $CERT_DIR/ca.zip
  unzip $CERT_DIR/ca.zip -d $CERT_DIR
fi

if [ ! -f $CERT_DIR/certs.zip ]; then
  echo "[setup] creating certificates"
  bin/elasticsearch-certutil cert --silent --pem -out $CERT_DIR/certs.zip --in $INSTANCES --ca-cert $CERT_DIR/ca/ca.crt --ca-key $CERT_DIR/ca/ca.key
  unzip $CERT_DIR/certs.zip -d $CERT_DIR
fi

echo "[setup] file permissions"
chown -R root:root $CERT_DIR
find $CERT_DIR -type d -exec chmod 750 {} \;
find $CERT_DIR -type f -exec chmod 640 {} \;

echo "[setup] waiting for Elasticsearch (>= yellow)"
start=$(date +%s); timeout=600
while :; do
  if curl -s -X GET --cacert "${CA_FILE}" -u "elastic:${ES_PASSWORD}" \
      "https://elasticsearch:9200/_cluster/health?wait_for_status=yellow&timeout=10s" \
      | grep -q '"status":"\(yellow\|green\)"'; then
    break
  fi
  now=$(date +%s)
  if [ $((now-start)) -gt $timeout ]; then
    echo "[ERROR] Timed out waiting for Elasticsearch to become yellow/green" >&2
    exit 1
  fi
  echo "[setup] elasticsearch still initializing..."
  sleep 5
done

echo "[setup] Setting kibana_system password"
until curl -s -X POST --cacert $CERT_DIR/ca/ca.crt -u "elastic:${ES_PASSWORD}" -H "Content-Type: application/json" https://elasticsearch:9200/_security/user/kibana_system/_password -d "{\"password\":\"${KIBANA_PASSWORD}\"}" | grep -q "^{}"; do 
  echo "[setup] waiting for elasticsearch to allow password change..."
  sleep 10
done

until curl -s -X POST --cacert config/certs/ca/ca.crt -u "elastic:${ES_PASSWORD}" -H "Content-Type: application/json" https://elasticsearch:9200/_security/user/kibana_system/_password -d "{\"password\":\"${KIBANA_PASSWORD}\"}" | grep -q "^{}"; do sleep 10; done;

echo "[setup] elk setup done!"
