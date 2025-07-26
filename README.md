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

backend/src
├── __tests__ 
├── app.ts # アプリケーション全体のエントリーポイント。依存性の注入(DI)
├── application # アプリケーション層: ドメイン層のロジックを使い、具体的なユースケースを実装する
│   ├── services # アプリケーション固有のサービス
│   └── usecases # システムのユースケース（利用例）を定義する
├── domain # ドメイン層: システムのコアとなるビジネスルールとエンティティを定義。他のどの層にも依存しない
│   ├── entities # ビジネスルールをカプセル化
│   └── repositories # Repositoryのインターフェース
├── infrastructure # インフラストラクチャ層: DB、外部API、Webフレームワークなど具体的な技術を実装
│   ├── database # データベース関連の実装
│   ├── externalApi # 外部APIとの連携に関する実装
│   └── web # FastifyなどWebサーバーの具体的な設定と起動
└── presentation # ユーザーとのインターフェース。主にHTTPリクエストの受付とレスポンスの返却
    ├── controllers
    └── routes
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

