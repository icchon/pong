-include .env

ROOT_ENV := ./.env
API_ENV := ./backend/api/.env
FRONT_ENV := ./frontend/.env

ENV_FILES := $(ROOT_ENV) $(API_ENV) $(FRONT_ENV)

all: 

setup: env dbinit

env:
	for file in $(ENV_FILES); do \
   	if [ ! -f $$file ]; then \
   		cp $$file.example $$file; \
   	fi; \
   done

dbinit: clean
	docker-compose --profile init run --rm db_init

clean:
	rm -rf ${DB_PATH}/data/*.db
	find . -type d \( -name "node_modules" -o -name "coverage" -o -name "dist" \) -exec rm -rf {} +

format:
	cd backend/api && npm ci && npm run format && npm run format:check
	cd frontend && npm ci && npm run format && npm run format:check

test:
	cd backend/api && npm ci && npm run test
	cd frontend && npm ci && npm run test

lint:
	cd backend/api && npm ci  && npm run lint && npm run lint:check
	cd frontend && npm ci && npm run lint && npm run lint:check

docker-clean:
	docker-compose down --volumes --remove-orphans
	docker-compose --profile tools down --volumes --remove-orphans
	docker-compose --profile init down --volumes --remove-orphans

fclean: clean docker-clean
	docker system prune -f
	docker volume prune -f
	