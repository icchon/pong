// アプリケーション層で複数のリポジトリ操作をする場合に使用する
// これにより、データの整合性を保ちながら複数の操作を安全に実行できる
// 例: ユーザの作成とルームの更新を同時に行う場合など
// better-sqlite3のトランザクションをトランザクションで囲っても問題ない

export interface IUnitOfWork {
	begin(): void;
	commit(): void;
	rollback(): void;
}
