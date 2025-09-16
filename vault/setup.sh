#!/bin/sh

# Vaultサーバーが起動するまで待機
# Set timeout to 60 seconds
TIMEOUT=60
ELAPSED=0
until vault status -address=${VAULT_ADDR}; do
  if [ $ELAPSED -ge $TIMEOUT ]; then
    echo "Timeout: Vault is not starting."
    exit 1
  fi
  echo "Waiting for Vault to start..."
  sleep 1
  ELAPSED=$((ELAPSED + 1))
done

# シークレットを書き込む
vault kv put -address=${VAULT_ADDR} secret/transcendence google_client_id=${GOOGLE_CLIENT_ID}

# 監査ログを有効にする
vault audit enable file file_path=/vault/logs/audit.log

echo "Vault setup complete."
echo "Vault audit device enabled."
