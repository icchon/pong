ui = true
disable_mlock = true

storage "raft" {
  path    = "/vault/file"
  node_id = "vault-node-1"
}

listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = "true"  # 本来はTLSを有効にすべきですが、今回は簡略化のため無効にします
}

api_addr = "http://vault:8200"
cluster_addr = "https://vault:8201"
