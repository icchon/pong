# ELK Stack (Elasticsearch, Logstash, Kibana) Module

このモジュールは、Transcendenceプロジェクトのログ管理システムとしてELKスタックを提供します。セキュリティ機能を有効化し、SSL/TLS暗号化通信を使用して安全なログ収集・分析環境を構築します。

## 📋 目次

1. [概要](#概要)
2. [アーキテクチャ](#アーキテクチャ)
3. [コンポーネント](#コンポーネント)
4. [セットアップ](#セットアップ)
5. [設定](#設定)
6. [使用方法](#使用方法)
7. [メンテナンス](#メンテナンス)
8. [トラブルシューティング](#トラブルシューティング)
9. [セキュリティ](#セキュリティ)

## 🎯 概要

### 機能
- **ログ収集**: アプリケーションログをFilebeatによりLogstashへ送信
- **ログ処理**: Logstashによるログの解析・変換
- **ログ保存**: Elasticsearchによるログデータの保存・検索
- **ログ可視化**: Kibanaによるログの可視化・分析
- **セキュリティ**: SSL/TLS暗号化と認証機能

### バージョン
- **Elasticsearch**: 9.1.2
- **Logstash**: 9.1.2
- **Kibana**: 9.1.2
- **Filebeat**: 9.1.2

## 🏗️ アーキテクチャ

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Application│    │   Filebeat  │    │   Logstash  │    │ Elasticsearch│
│     Logs    │───▶│   (9.1.2)   │───▶│   (9.1.2)   │───▶│   (9.1.2)   │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
                                                   ┌─────────────┐
                                                   │   Kibana    │
                                                   │   (9.1.2)   │
                                                   └─────────────┘
```

### データフロー
1. **アプリケーション** → JSONログファイルを生成
2. **Filebeat** → ログファイルを監視・収集
3. **Logstash** → ログデータを処理・変換
4. **Elasticsearch** → ログデータを保存・インデックス化
5. **Kibana** → ログデータを可視化・分析

## 🔧 コンポーネント

### 1. setup_elk
- **目的**: SSL/TLS証明書の生成と初期設定
- **イメージ**: `docker.elastic.co/elasticsearch/elasticsearch:9.1.2`
- **機能**: 
  - CA証明書の生成
  - 各コンポーネント用証明書の生成
  - ユーザーパスワードの設定

### 2. elasticsearch
- **目的**: ログデータの保存・検索エンジン
- **ポート**: 9200 (HTTPS)
- **機能**:
  - ログデータのインデックス化
  - 全文検索
  - RESTful API

### 3. filebeat
- **目的**: ログファイルの監視・収集
- **機能**:
  - JSONログファイルの監視
  - Logstashへの送信
  - SSL/TLS暗号化通信

### 4. logstash
- **目的**: ログデータの処理・変換
- **ポート**: 5044 (SSL)
- **機能**:
  - Filebeatからのログ受信
  - ログデータの解析・変換
  - Elasticsearchへの送信

### 5. kibana
- **目的**: ログデータの可視化・分析
- **ポート**: 5601 (HTTPS)
- **機能**:
  - ダッシュボード作成
  - ログ検索・分析
  - グラフ・チャート表示

## 🚀 セットアップ

### 前提条件
- Docker & Docker Compose
- 環境変数ファイル (.env)

### 必要な環境変数
```bash
# Elasticsearch設定
ELASTIC_USER=elastic
ES_PASSWORD=your_secure_elasticsearch_password

# Kibana設定
KIBANA_PASSWORD=your_secure_kibana_password
```

### 起動手順

#### 1. 環境変数の設定
```bash
# .envファイルを編集
cp .env.example .env
nano .env
```

#### 2. ELKスタックの起動
```bash
# 全サービスを起動
docker-compose up -d

# または個別に起動
docker-compose up -d setup_elk
docker-compose up -d elasticsearch
docker-compose up -d logstash kibana filebeat
```

#### 3. 起動確認
```bash
# サービス状態確認
docker-compose ps

# ログ確認
docker-compose logs -f elasticsearch
docker-compose logs -f logstash
docker-compose logs -f kibana
docker-compose logs -f filebeat
```

## ⚙️ 設定

### ディレクトリ構造
```
elk/
├── setup/                    # 初期設定
│   ├── Dockerfile           # setup_elkコンテナ用
│   ├── gen-certs.sh         # 証明書生成スクリプト
│   └── instances.yml        # 証明書対象インスタンス
├── elasticsearch/
│   └── config/
│       └── elasticsearch.yml # Elasticsearch設定
├── filebeat/
│   └── filebeat.yml         # Filebeat設定
├── logstash/
│   ├── config/
│   │   └── logstash.yaml    # Logstash設定
│   └── pipeline/
│       └── logstash.conf    # ログ処理パイプライン
├── kibana/
│   └── config/
        └── kibana.yml       # Kibana設定

```

### 主要設定ファイル

#### Elasticsearch設定 (`elasticsearch/config/elasticsearch.yml`)
- クラスター設定
- SSL/TLS設定
- セキュリティ設定
- ログ設定

#### Filebeat設定 (`filebeat/filebeat.yml`)
- ログファイル監視設定
- Logstash接続設定
- SSL/TLS設定

#### Logstash設定 (`logstash/pipeline/logstash.conf`)
- Filebeat入力設定
- Elasticsearch出力設定
- SSL/TLS設定

#### Kibana設定 (`kibana/config/kibana.yml`)
- サーバー設定
- Elasticsearch接続設定
- SSL/TLS設定

## 📊 使用方法

### 1. Kibanaへのアクセス(ログの確認方法)

```bash
# ブラウザでアクセス
https://localhost:5601

# 認証情報(.envに設定した環境変数ELASTIC_USER,ES_PASSWORDを指定)
ユーザー名: ${ELASTIC_USER}
パスワード: ${ES_PASSWORD}
```

![kibana login gui](https://github.com/user-attachments/assets/e3734474-f0ce-4e5d-8859-e34a993b454d)

### 2. Elasticsearch API

```bash
# クラスター情報
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_cluster/health

# インデックス一覧
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_cat/indices
```

## 📚 参考資料

### 公式ドキュメント
- [Elasticsearch Documentation](https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html)
- [Logstash Documentation](https://www.elastic.co/guide/en/logstash/current/index.html)
- [Kibana Documentation](https://www.elastic.co/docs/reference/kibana)
- [Filebeat Documentation](https://www.elastic.co/guide/en/beats/filebeat/current/index.html)

### セキュリティガイド
- [Elasticsearch Security](https://www.elastic.co/jp/blog/getting-started-with-security)
- [SSL/TLS Configuration](https://www.elastic.co/guide/en/elasticsearch/reference/current/security-basic-setup-https.html)

### トラブルシューティング
- [Elasticsearch Troubleshooting](https://www.elastic.co/guide/en/elasticsearch/reference/current/troubleshooting.html)
- [Logstash Troubleshooting](https://www.elastic.co/guide/en/logstash/current/troubleshooting.html)
