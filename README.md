# ディレクトリ構成
```
frontend/src
├── App.css
├── App.tsx // アプリケーションのルートコンポーネント
├── main.tsx // アプリケーションのエントリーポイント
├── api // バックエンドとの通信api
├── assets // 画像などの静的アセット
├── components // 再利用可能なUIコンポーネント
│   ├── atoms // 基礎コンポーネント ボタン、インプット等
│   ├── molecules // atomsから構成される部品
│   ├── organisms // ページの一部を構成する共通コンポーネント
│   └── MainLayout.tsx
├── context // 状態管理
├── features // 機能ごとの実装
│   ├── oauth
│   ├── duel
│   ├── tournament
│   ├── game-common
│   └── online-menu
├── type // フロント依存の型定義
└── pages // 各ページに対応するトップレベルのコンポーネント

backend
├── api
│   ├── src
│   │   ├── __tests__ // apiテスト
│   │   ├── routes // apiのrouteごとの実装
│   │   │   ├── oauth
│   │   │   ├── duel
│   │   │   ├── tournament
│   │   │   ├── game-common
│   │   │   └── users
│   │   └── server.ts // サーバーセットアップ
└── db
    ├── data // sqliteの保存先
    ├── scripts // 初期化スクリプト
    └── schema // データベーススキーマ

shared
└── types // front/backendで共通の型定義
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

