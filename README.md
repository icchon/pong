# ディレクトリ構成
```
.
├── backend/
│   ├── src/
│   │   ├── application/    # ユースケースを実装
│   │   │   ├── services/
│   │   │   └── usecases/
│   │   ├── domain/         # ビジネスのコアロジック
│   │   │   ├── entities/
│   │   │   ├── repositories/
│   │   │   └── services/
│   │   ├── infrastructure/ # DB、外部API連携など技術的な実装
│   │   │   ├── database/
│   │   │   └── web/
│   │   └── presentation/   # 外部とのインターフェース
│   │       ├── controllers/
│   │       └── routes/
│   └── ...
├── frontend/
│   ├── src/
│   │   ├── app/            # アプリケーション全体の設定
│   │   ├── pages/          # 各ページのコンポーネント
│   │   ├── widgets/        # 複合的なUIブロック
│   │   ├── features/       # 具体的な機能
│   │   ├── entities/       # ビジネスエンティティ
│   │   └── shared/         # 再利用可能なUIコンポーネントや関数
│   └── ...
├── shared/                 # フロントエンドとバックエンドで共有される型定義
├── elk/                    # ロギング基盤 (Elasticsearch, Logstash, Kibana)
├── nginx/                  # リバースプロキシサーバー
└── ...
```



# 開発環境
```
make setup
```
- .env.exampleが.envにコピーされるので必要な環境変数を入力（今はなし）
- databaseのschema作成　→　初期データ挿入
```
docker-compose up -d
```
- 開発用dockerコンテナが立ち上がる
- 下記構成図以外にも開発用のDBコンテナ GUI(port: 3000)と CUI が使用可能

![alt text](docs/images/transcendence_dev.drawio.png)

# 本番環境
```
make prod
```
- 本番用dockerコンテナが立ち上がる

![alt text](docs/images/transcendence_prod.drawio.png)

# CI/CD
- mainブランチへのPR時に frontend/に変更　→　frontend_test.yml
- mainブランチへのPR時に backend/に変更　→　backend_test.yml
- チェック項目 
  <!-- * prettier
  * ESlint -->
  - jest (backendのみ)
- 手動もいける

## その他Module

- [ELK Module](./elk/README.md)
