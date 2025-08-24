#!/bin/sh

sqlite3 "data/transcendence.db" < "schema/transcendence.db.sql" || echo "Failed to initialize database"
sqlite3 "data/transcendence.db" < "seeds/sample_users.sql" || echo "Failed to apply seed"
