# setup
```
make setup
```
で各ディレクトリにある .env.exampleが.envにコピーされるので必要な環境変数を入力（今はなし）

# docker-compose
apiサーバ、フロントエンドアプリサーバ、sqliteのGUIサーバの立ち上げ  
  ```
  docker-compose up -d
  ```
sqliteのCUIの立ち上げ
  ```
  docker-compose --profile tools run --rm sqlite3 sqlite3
  ```
# Local環境のあれこれ
frontend/　や　backend/api/　直下でやる
* ## Test
  ```
  npm run test
  ```
* ## format
  format適用
  ```
  npm run format
  ```
  formatチェック
  ```
  npm run format:check
  ```
* ## ESlint
  ESlint適用
    ```
    npm run lint
    ```
  ESlintチェック
    ```
    npm run lint:check
    ```

# CI/CD
* mainブランチへのPR時に frontend/に変更　→　frontend_test.yml
* mainブランチへのPR時に backend/に変更　→　backend_test.yml
* チェック項目 
  * prettier
  * ESlint
  * jest
* 手動もいける

