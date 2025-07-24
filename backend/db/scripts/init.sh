#!/bin/sh

sqlite3 "data/test.db" < "schema/test.db.sql" || echo "Failed to initialize database"
sqlite3 "data/test.db" < "seeds/sample_users.sql" || echo "Failed to apply seed"
