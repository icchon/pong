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

