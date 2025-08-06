-include .env

ROOT_ENV := ./.env
API_ENV := ./backend/.env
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

prod:
	docker-compose -f docker-compose-prod.yml build
	docker-compose -f docker-compose-prod.yml --profile init run --rm db_init
	docker-compose -f docker-compose-prod.yml up -d

dbcui:
	docker-compose --profile tools run --rm sqlite3_dev_cui test.db

format:
	cd frontend && docker exec front_dev_server npm run format && docker exec front_dev_server npm run format:check
	cd backend && docker exec api npm run format && docker exec api npm run format:check

lint:
	cd frontend && docker exec front_dev_server npm run lint
	cd backend && docker exec api npm run lint

test:
	cd backend && docker exec api npm run test

clean:
	rm -rf ${DB_PATH}/data/*.db
	find . -type d \( -name "node_modules" -o -name "coverage" -o -name "dist" \) -exec rm -rf {} +

docker-clean:
	docker-compose down --volumes --remove-orphans
	docker-compose --profile tools down --volumes --remove-orphans
	docker-compose --profile init down --volumes --remove-orphans
	docker-compose -f docker-compose-prod.yml down --volumes --remove-orphans
	docker-compose -f docker-compose-prod.yml --profile tools down --volumes --remove-orphans
	docker-compose -f docker-compose-prod.yml --profile init down --volumes --remove-orphans

fclean: clean docker-clean
	docker system prune -f
	docker volume prune -f
	