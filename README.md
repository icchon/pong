# ディレクトリ構成
```
frontend/src
├── app # アプリケーションのコア機能
│   ├── index.ts # modelとuiの集約
│   ├── model # データモデルと型定義
│   └── ui # UIコンポーネント
├── features # 機能ごとのコンポーネント
│   ├── duel-game-finish # 1v1対戦終了時のポップアップ
│   ├── join-duel-game # 1v1対戦への参加機能
│   ├── online-menu # オンラインメニュー
│   └── etc..
├── pages # 各ページのコンポーネント
│   ├── duel # 1v1対戦ページ
│   ├── online-main # オンラインメニューのメインページ
│   ├── top # トップページ
│   └── tournament # トーナメントページ
├── shared # 複数のコンポーネントで共有されるUIや機能
│   └── ui # 共有UIコンポーネント
├── widgets # 複数のコンポーネントを組み合わせた複合的なUI
│   ├── friend-list # フレンドリスト
│   ├── layout # 全体のレイアウト
│   └── user-profile # ユーザープロフィール
└── main.tsx # アプリケーションのエントリーポイント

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

