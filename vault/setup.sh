#!/bin/sh

set -e

# 初期化情報が保存されるファイルパス
INIT_FILE="/vault/init/keys.json"
ROLE_ID_FILE="/vault/init/role_id"
SECRET_ID_FILE="/vault/init/secret_id"

until nc -z vault 8200; do
  echo "Waiting for Vault port 8200 to be open..."
  sleep 1
done

# Vaultが初期化済みか確認
if [ ! -f "$INIT_FILE" ]; then
  echo "Vault is not initialized. Initializing..."
  # 1. 初期化
  vault operator init -key-shares=1 -key-threshold=1 -format=json > "$INIT_FILE"
  
  # 2. アンシール
  UNSEAL_KEY=$(jq -r ".unseal_keys_b64[0]" "$INIT_FILE")
  vault operator unseal -address=${VAULT_ADDR} "$UNSEAL_KEY"
  
  # 3. ルートトークンでログイン
  ROOT_TOKEN=$(jq -r ".root_token" "$INIT_FILE")
  vault login -address=${VAULT_ADDR} "$ROOT_TOKEN"
  
  echo "Enabling audit device..."

  # ログ用ディレクトリを作成し、権限をvaultユーザーに変更
  mkdir -p /vault/logs
  chown vault:vault /vault/logs

  # ファイル監査デバイスを有効にする
  vault audit enable -address=${VAULT_ADDR} file file_path=/vault/logs/vault_audit.log
  
  echo "Audit device enabled successfully."

  # 4. KV-V2シークレットエンジンを有効化
  vault secrets enable -address=${VAULT_ADDR} -path=secret kv-v2
  
  # 5. シークレットの書き込み
  vault kv put -address=${VAULT_ADDR} secret/transcendence google_client_id=${GOOGLE_CLIENT_ID}
  
  # 6. アプリケーション用のポリシーを作成
  echo '
  path "secret/data/transcendence" {
    capabilities = ["read"]
  }
  ' | vault policy write -address=${VAULT_ADDR} transcendence-api-policy -
  
  # 7. AppRole認証を有効化
  vault auth enable -address=${VAULT_ADDR} approle
  
  # 8. AppRoleロールを作成
  vault write -address=${VAULT_ADDR} auth/approle/role/transcendence-api-role \
    secret_id_ttl=10m \
    token_num_uses=10 \
    token_ttl=20m \
    token_max_ttl=30m \
    secret_id_num_uses=40 \
    policies="transcendence-api-policy"
    
  # 9. RoleIDとSecretIDを取得してファイルに保存
  vault read -address=${VAULT_ADDR} -format=json auth/approle/role/transcendence-api-role/role-id | jq -r ".data.role_id" > "$ROLE_ID_FILE"
  vault write -address=${VAULT_ADDR} -f -format=json auth/approle/role/transcendence-api-role/secret-id | jq -r ".data.secret_id" > "$SECRET_ID_FILE"

  echo "Vault initialized, unsealed, and configured."
else
  echo "Vault is already initialized. Unsealing..."
  # 既に初期化済みの場合はアンシールのみ実行
  UNSEAL_KEY=$(jq -r ".unseal_keys_b64[0]" "$INIT_FILE")
  vault operator unseal -address=${VAULT_ADDR} "$UNSEAL_KEY"
  echo "Vault unsealed."
fi

echo "Vault setup complete."