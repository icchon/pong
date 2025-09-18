ui = true
disable_mlock = true

audit "file" {
  path = "/vault/logs/vault_audit.log"
}

storage "raft" {
  path    = "/vault/file"
  node_id = "vault-node-1"
}

listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = true
}

api_addr = "http://vault:8200"
cluster_addr = "http://vault:8201"
