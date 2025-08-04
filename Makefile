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
	@if [ ! -f $(NGINX_DEV_SSL)/$(DEV_DOMAIN).crt ]; then \
		echo "Generating SSL certificate for $(DEV_DOMAIN)..."; \
		openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
			-keyout $(NGINX_DEV_SSL)/$(DEV_DOMAIN).key \
			-out $(NGINX_DEV_SSL)/$(DEV_DOMAIN).crt \
			-subj "/C=JP/ST=Tokyo/L=Tokyo/O=Development/CN=$(DEV_DOMAIN)" \
			-addext "subjectAltName=DNS:$(DEV_DOMAIN),DNS:*.$(DEV_DOMAIN)"; \
		chmod 644 $(NGINX_DEV_SSL)/$(DEV_DOMAIN).crt; \
		chmod 400 $(NGINX_DEV_SSL)/$(DEV_DOMAIN).key; \
		echo "SSL certificate generated successfully"; \
	else \
		echo "SSL certificate already exists"; \
	fi

ssl-prod: #一時的に自己証明書を用いる
	@mkdir -p $(NGINX_PROD_SSL)
	@if [ ! -f $(NGINX_PROD_SSL)/$(PROD_DOMAIN).crt ]; then \
		echo "Generating SSL certificate for $(PROD_DOMAIN)..."; \
		openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
			-keyout $(NGINX_PROD_SSL)/$(PROD_DOMAIN).key \
			-out $(NGINX_PROD_SSL)/$(PROD_DOMAIN).crt \
			-subj "/C=JP/ST=Tokyo/L=Tokyo/O=Development/CN=$(PROD_DOMAIN)" \
			-addext "subjectAltName=DNS:$(PROD_DOMAIN),DNS:*.$(PROD_DOMAIN)"; \
		chmod 644 $(NGINX_PROD_SSL)/$(PROD_DOMAIN).crt; \
		chmod 400 $(NGINX_PROD_SSL)/$(PROD_DOMAIN).key; \
		echo "SSL certificate generated successfully"; \
	else \
		echo "SSL certificate already exists"; \
	fi

prod:
	docker-compose -f docker-compose-prod.yml build
	docker-compose -f docker-compose-prod.yml --profile init run --rm db_init
	docker-compose -f docker-compose-prod.yml up -d

dbcui:
	docker-compose --profile tools run --rm sqlite3_dev_cui test.db

format:
	cd backend/api && npm run format && npm run format:check
	cd frontend && npm run format && npm run format:check

lint:
	cd backend/api && npm run lint && npm run lint:check
	cd frontend && npm run lint && npm run lint:check

test:
	cd backend/api && npm run test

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
	