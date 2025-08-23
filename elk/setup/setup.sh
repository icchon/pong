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


# Set ElasticSearch Index Life Cycle
ILM_POLICY="pong-api-logs-${ENVIRONMENT}-policy"
TEMPLATE_NAME="pong-logs-${ENVIRONMENT}-template"
case "$ENVIRONMENT" in
  dev)
    INDEX_PATTERNS='["logs-api-dev"]'
    HOT_MAX_AGE="30m"
    HOT_MAX_SIZE="10gb"
    DELETE_MIN_AGE="30m"
    ;;
  prd)
    INDEX_PATTERNS='["logs-api-prd"]'
    HOT_MAX_AGE="1d"
    HOT_MAX_SIZE="50gb"
    DELETE_MIN_AGE="30d"
    ;;
  *)
    echo "[ERROR] ENVIRONMENT must be dev or prd" >&2
    exit 1
    ;;
esac

ES_URL="${ES_URL:-https://elasticsearch:9200}"
CURL_AUTH="-u elastic:${ES_PASSWORD} -k"

echo "[setup] creating ILM policy: $ILM_POLICY"
curl $CURL_AUTH -X PUT "$ES_URL/_ilm/policy/$ILM_POLICY" \
  -H 'Content-Type: application/json' --data-binary @- <<JSON
{
  "policy": {
    "phases": {
      "hot": {
        "actions": {
          "rollover": { "max_age": "$HOT_MAX_AGE", "max_size": "$HOT_MAX_SIZE" }
        }
      },
      "delete": {
        "min_age": "$DELETE_MIN_AGE",
        "actions": { "delete": {} }
      }
    }
  }
}
JSON

echo "[setup] creating index template: $TEMPLATE_NAME"
curl $CURL_AUTH -X PUT "$ES_URL/_index_template/$TEMPLATE_NAME" \
  -H 'Content-Type: application/json' --data-binary @- <<JSON
{
  "index_patterns": $INDEX_PATTERNS,
  "data_stream": {},
  "priority": 500,
  "template": {
    "settings": {
      "index.lifecycle.name": "$ILM_POLICY"
    }
  }
}
JSON

echo "[setup] elk setup done!"
