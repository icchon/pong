import { Database } from 'better-sqlite3';
import { IUnitOfWork } from '../../application/IUnitOfWork';

export class SqliteUnitOfWork implements IUnitOfWork {
  constructor(private readonly db: Database) {}

  begin(): void {
    this.db.exec('BEGIN');
  }

  commit(): void {
    this.db.exec('COMMIT');
  }

  rollback(): void {
    this.db.exec('ROLLBACK');
  }
}
