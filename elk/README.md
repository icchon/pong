# ELK Stack (Elasticsearch, Logstash, Kibana) Module

このモジュールは、Transcendenceプロジェクトのログ管理システムとしてELKスタックを提供します。セキュリティ機能を有効化し、SSL/TLS暗号化通信を使用して安全なログ収集・分析環境を構築します。また、Index Lifecycle Management (ILM) とデータストリーム機能により、効率的なログデータの管理を実現します。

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
10. [データ管理](#データ管理)

## 🎯 概要

### 機能
- **ログ収集**: アプリケーションログをFilebeatによりLogstashへ送信
- **ログ処理**: Logstashによるログの解析・変換
- **ログ保存**: Elasticsearchによるログデータの保存・検索
- **ログ可視化**: Kibanaによるログの可視化・分析
- **セキュリティ**: SSL/TLS暗号化と認証機能
- **データ管理**: ILMポリシーによる自動ライフサイクル管理
- **データストリーム**: 効率的なログデータの時系列管理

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
2. **Filebeat** → ログファイルを監視・収集（フィンガープリント監視）
3. **Logstash** → ログデータを処理・変換（データストリーム出力）
4. **Elasticsearch** → ログデータを保存・インデックス化（ILM管理）
5. **Kibana** → ログデータを可視化・分析

## 🔧 コンポーネント

### 1. setup_elk
- **目的**: SSL/TLS証明書の生成と初期設定、ILMポリシーの設定
- **イメージ**: `docker.elastic.co/elasticsearch/elasticsearch:9.1.2`
- **機能**: 
  - CA証明書の生成
  - 各コンポーネント用証明書の生成
  - ユーザーパスワードの設定
  - ILMポリシーの作成
  - インデックステンプレートの設定

### 2. elasticsearch
- **目的**: ログデータの保存・検索エンジン
- **ポート**: 9200 (HTTPS)
- **機能**:
  - ログデータのインデックス化
  - 全文検索
  - RESTful API
  - ILMポリシー管理
  - データストリーム管理

### 3. filebeat
- **目的**: ログファイルの監視・収集
- **機能**:
  - JSONログファイルの監視
  - フィンガープリントによる効率的な監視
  - Logstashへの送信
  - SSL/TLS暗号化通信

### 4. logstash
- **目的**: ログデータの処理・変換
- **ポート**: 5044 (SSL)
- **機能**:
  - Filebeatからのログ受信
  - ログデータの解析・変換
  - Elasticsearchへの送信（データストリーム）
  - タイムスタンプ処理

### 5. kibana
- **目的**: ログデータの可視化・分析
- **ポート**: 5601 (HTTPS)
- **機能**:
  - ダッシュボード作成
  - ログ検索・分析
  - グラフ・チャート表示
  - データストリーム可視化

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

# 環境設定
ENVIRONMENT=dev  # dev または prd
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
│   ├── setup.sh             # セットアップスクリプト(証明書生成,ILM設定)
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
└── kibana/
    └── config/
        └── kibana.yml       # Kibana設定
```

### 主要設定ファイル

#### Elasticsearch設定 (`elasticsearch/config/elasticsearch.yml`)
- クラスター設定
- SSL/TLS設定
- セキュリティ設定
- ログ設定
- ILM有効化設定

#### Filebeat設定 (`filebeat/filebeat.yml`)
- ログファイル監視設定（フィンガープリント監視）
- Logstash接続設定
- SSL/TLS設定

#### Logstash設定 (`logstash/pipeline/logstash.conf`)
- Filebeat入力設定
- Elasticsearch出力設定（データストリーム）
- SSL/TLS設定
- タイムスタンプ処理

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

#### ログ確認手順
1. **Discover画面に移動**: 左側メニューから「Discover」をクリック
2. **インデックスパターン選択**: `logs-api-${ENVIRONMENT}` を選択
3. **時間範囲設定**: 右上の時間範囲を適切に設定
4. **検索・フィルタリング**: 
   - 検索クエリ: `message: "特定のメッセージ"`
   - フィルタ: `log.level: info` など
5. **結果確認**: ログが時系列で表示される

### 2. Elasticsearch API

```bash
# クラスター情報
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_cluster/health

# インデックス一覧
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_cat/indices

# データストリーム一覧
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_data_stream

# ILMポリシー一覧
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_ilm/policy
```

## 📈 データ管理

### ILMポリシー

#### 開発環境 (dev)
- **Hot Phase**: 30分または10GBでロールオーバー
- **Delete Phase**: 30分後に自動削除

#### 本番環境 (prd)
- **Hot Phase**: 1日または50GBでロールオーバー
- **Delete Phase**: 30日後に自動削除

### データストリーム

#### 構造
- **タイプ**: `logs`
- **データセット**: `api`
- **名前空間**: `${ENVIRONMENT}` (dev/prd)

#### 命名規則
```
logs-api-${ENVIRONMENT}
```

### ログ形式

#### 入力形式 (アプリケーション)
```json
{
  "@timestamp": "2025-08-23T10:30:00.000Z",
  "log.level": "info",
  "message": "ログメッセージ",
  "service": "pong-api",
  "type": "application",
  "version": "1.0.0",
  "environment": "development"
}
```

#### 出力形式 (Elasticsearch)
- データストリームとして保存
- 自動的にタイムスタンプ処理
- ILMポリシーによる自動管理

## 🔧 メンテナンス

### ログローテーション
- ILMポリシーにより自動的にログがローテーションされる
- 古いログは自動的に削除される

### ディスク使用量監視
```bash
# インデックスサイズ確認
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_cat/indices/*logs*?v&h=index,store.size

# データストリームサイズ確認
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_data_stream/logs-api-*?pretty
```

### ILMポリシー管理
```bash
# ポリシー詳細確認
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_ilm/policy/pong-api-logs-${ENVIRONMENT}-policy?pretty

# ILM実行状況確認
curl -k -u "elastic:${ES_PASSWORD}" https://localhost:9200/_ilm/status?pretty
```

### ILMポリシー動作確認コマンド

```sh
GET _data_stream
# 全データストリームの一覧と状態（世代、バックインデックス、適用テンプレ・ILM など）を出力

GET _cat/indices?v&s=index
# インデックス一覧を出力（件数、シャード数、ヘルス）

GET logs-*/_count
# 対象パターンの総件数を取得

POST logs-api-dev/_rollover?dry_run=true
# ロールオーバー可能かの判定だけ行う
# conditions の max_age, max_size, min_docsなどがtrueになっているかを確認
# 結果true になったら /_rollover で適用する

POST logs-api-dev/_rollover
# 実際に新世代を作成し、write を切り替える。
# レスポンスのrolled_over: true、new_indexを確認。その後GET _data_stream/logs-api-devでgeneration増分を確認すること

GET */_ilm/explain
# 役割：ILM の進行状況を確認。
# 見る所：phase（hot/warm/cold/delete）、action、step、age。
# ※データストリームのバックインデックスは 隠し（.ds-…）なので、この形だとヒットしないことがある。

PUT _cluster/settings { "transient": { "indices.lifecycle.poll_interval": "5s" } }
# 役割：ILM のポーリング間隔を一時的に短縮（検証を速める）
# 見る所：反映後、_ilm/explain のステップ進行が速くなる
# コツ：終わったら null に戻す（不要なポーリングを避ける）

GET _ilm/status
# 役割：ILM ランナーの起動状態（RUNNING / STOPPED）を確認。
# コツ：もし STOPPED なら POST _ilm/start。動いていないとポリシーが進みません。

POST logs-api-dev/_doc { ... }
# データストリームにテストドキュメントを投入。
# 使いどころ：min_docs: 1 条件の満たし、Discover での可視確認、パイプの疎通確認。
# コツ：DS 名宛で投げれば自動的に write インデックスに入る。@timestamp は必ず入れる
```

## 🛠️ トラブルシューティング

### よくある問題

#### 1. ログが表示されない
- Filebeatの設定確認
- Logstashの接続確認
- インデックスパターンの確認

#### 2. 認証エラー
- 環境変数の確認
- 証明書の有効性確認

#### 3. ディスク容量不足
- ILMポリシーの確認
- 古いインデックスの手動削除

### ログ確認
```bash
# Filebeatログ
docker-compose logs filebeat

# Logstashログ
docker-compose logs logstash

# Elasticsearchログ
docker-compose logs elasticsearch

# Kibanaログ
docker-compose logs kibana
```

## 🔒 セキュリティ

### SSL/TLS設定
- 全コンポーネント間でSSL/TLS暗号化通信
- 自己署名証明書を使用（開発環境）
- 本番環境では正式な証明書の使用を推奨

### 認証・認可
- Elasticsearch: ユーザー名/パスワード認証
- Kibana: Elasticsearch認証情報を使用
- ロールベースアクセス制御 (RBAC)

### セキュリティベストプラクティス
- 強力なパスワードの使用
- 定期的なパスワード変更
- 最小権限の原則
- ログの監査

## 📚 参考資料

### 公式ドキュメント
- [Elasticsearch Documentation](https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html)
- [Logstash Documentation](https://www.elastic.co/guide/en/logstash/current/index.html)
- [Kibana Documentation](https://www.elastic.co/docs/reference/kibana)
- [Filebeat Documentation](https://www.elastic.co/guide/en/beats/filebeat/current/index.html)

### データ管理
- [Index Lifecycle Management](https://www.elastic.co/guide/en/elasticsearch/reference/current/index-lifecycle-management.html)
- [Data Streams](https://www.elastic.co/guide/en/elasticsearch/reference/current/data-streams.html)

### セキュリティガイド
- [Elasticsearch Security](https://www.elastic.co/jp/blog/getting-started-with-security)
- [SSL/TLS Configuration](https://www.elastic.co/guide/en/elasticsearch/reference/current/security-basic-setup-https.html)

### トラブルシューティング
- [Elasticsearch Troubleshooting](https://www.elastic.co/guide/en/elasticsearch/reference/current/troubleshooting.html)
- [Logstash Troubleshooting](https://www.elastic.co/guide/en/logstash/current/troubleshooting.html)
