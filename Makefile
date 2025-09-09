-include .env

ROOT_ENV := ./.env
API_ENV := ./backend/.env
FRONT_ENV := ./frontend/.env
NGINX_DEV_SSL= ./nginx/dev/certs
NGINX_PROD_SSL= ./nginx/prod/certs
ENV_FILES := $(ROOT_ENV) $(API_ENV) $(FRONT_ENV)

all: 

setup: env dbinit ssl

env:
	for file in $(ENV_FILES); do \
   	if [ ! -f $$file ]; then \
   		cp $$file.example $$file; \
   	fi; \
   done

dbinit: clean
	docker-compose --profile init run --rm db_init

ssl: ssl-dev ssl-prod

ssl-dev:
	@mkdir -p $(NGINX_DEV_SSL)
	@if [ ! -f $(NGINX_DEV_SSL)/dev.crt ]; then \
		echo "Generating SSL certificate for dev..."; \
		openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
			-keyout $(NGINX_DEV_SSL)/dev.key \
			-out $(NGINX_DEV_SSL)/dev.crt \
			-subj "/C=JP/ST=Tokyo/L=Tokyo/O=Development/CN=dev" \
			-addext "subjectAltName=DNS:dev,DNS:*.dev"; \
		chmod 644 $(NGINX_DEV_SSL)/dev.crt; \
		chmod 400 $(NGINX_DEV_SSL)/dev.key; \
		echo "SSL certificate generated successfully"; \
	else \
		echo "SSL certificate already exists"; \
	fi

ssl-prod: #一時的に自己証明書を用いる
	@mkdir -p $(NGINX_PROD_SSL)
	@if [ ! -f $(NGINX_PROD_SSL)/prod.crt ]; then \
		echo "Generating SSL certificate for prod..."; \
		openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
			-keyout $(NGINX_PROD_SSL)/prod.key \
			-out $(NGINX_PROD_SSL)/prod.crt \
			-subj "/C=JP/ST=Tokyo/L=Tokyo/O=Development/CN=prod" \
			-addext "subjectAltName=DNS:prod,DNS:*.prod"; \
		chmod 644 $(NGINX_PROD_SSL)/prod.crt; \
		chmod 400 $(NGINX_PROD_SSL)/prod.key; \
		echo "SSL certificate generated successfully"; \
	else \
		echo "SSL certificate already exists"; \
	fi

prod:
	docker-compose -f docker-compose-prod.yml build
	docker-compose -f docker-compose-prod.yml --profile init run --rm db_init
	docker-compose -f docker-compose-prod.yml up -d

down:
	docker-compose down -v
	docker-compose -f docker-compose-prod.yml down -v

dbcui:
	docker-compose --profile tools run --rm sqlite3_dev_cui transcendence.db

format:
	docker run --rm -v $(PWD)/frontend:/app -w /app pong-front_dev_server sh -c "npx prettier --write src/ && npx prettier --check src/"
	docker run --rm -v $(PWD)/backend:/app -w /app pong-api sh -c "npx prettier --write src/ && npx prettier --check src/"

lint:
	docker run --rm -v $(PWD)/frontend:/app -w /app pong-front_dev_server npx eslint src/**/*.{ts,tsx} --fix
	docker run --rm -v $(PWD)/backend:/app -w /app pong-api npx eslint src/**/*.{ts,tsx} --fix

test:
	docker run --rm pong-api npm run test

dependency:
	docker-compose --profile tools up dependency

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
	