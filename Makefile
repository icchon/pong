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

define generate_ssl_cert
	@mkdir -p $(1)
	@if [ ! -f $(1)/$(2).crt ]; then \
		echo "Generating SSL certificate for $(2)..."; \
		if command -v mkcert >/dev/null 2>&1; then \
			echo "Using mkcert for certificate generation..."; \
			mkcert -cert-file $(1)/$(2).crt -key-file $(1)/$(2).key localhost 127.0.0.1; \
		else \
			echo "mkcert not found. Attempting to install mkcert..."; \
			MKCERT_INSTALLED=false; \
			if command -v brew >/dev/null 2>&1; then \
				if brew install mkcert; then \
					echo "Installing mkcert CA..."; \
					mkcert -install; \
					MKCERT_INSTALLED=true; \
				fi; \
			elif command -v apt-get >/dev/null 2>&1; then \
				if sudo apt-get update && sudo apt-get install -y libnss3-tools && \
				   curl -JLO "https://dl.filippo.io/mkcert/latest?for=linux/amd64" && \
				   chmod +x mkcert-v*-linux-amd64 && \
				   sudo cp mkcert-v*-linux-amd64 /usr/local/bin/mkcert && \
				   rm mkcert-v*-linux-amd64; then \
					echo "Installing mkcert CA..."; \
					mkcert -install; \
					MKCERT_INSTALLED=true; \
				fi; \
			elif command -v yum >/dev/null 2>&1; then \
				if sudo yum install -y nss-tools && \
				   curl -JLO "https://dl.filippo.io/mkcert/latest?for=linux/amd64" && \
				   chmod +x mkcert-v*-linux-amd64 && \
				   sudo cp mkcert-v*-linux-amd64 /usr/local/bin/mkcert && \
				   rm mkcert-v*-linux-amd64; then \
					echo "Installing mkcert CA..."; \
					mkcert -install; \
					MKCERT_INSTALLED=true; \
				fi; \
			fi; \
			if [ "$$MKCERT_INSTALLED" = "true" ]; then \
				echo "Using mkcert for certificate generation..."; \
				mkcert -cert-file $(1)/$(2).crt -key-file $(1)/$(2).key localhost 127.0.0.1; \
			else \
				echo "mkcert installation failed. Falling back to openssl..."; \
				openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
					-keyout $(1)/$(2).key \
					-out $(1)/$(2).crt \
					-subj "/C=JP/ST=Tokyo/L=Tokyo/O=Development/CN=localhost" \
					-addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1"; \
			fi; \
		fi; \
		chmod 644 $(1)/$(2).crt; \
		chmod 400 $(1)/$(2).key; \
		echo "SSL certificate generated successfully"; \
	else \
		echo "SSL certificate already exists"; \
	fi
endef

ssl-dev:
	$(call generate_ssl_cert,$(NGINX_DEV_SSL),dev)

ssl-prod: #一時的に自己証明書を用いる
	$(call generate_ssl_cert,$(NGINX_PROD_SSL),prod)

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
	docker run --rm -v $(PWD)/frontend:/app pong-front_dev_server sh -c "cd /app && npx prettier --write src/ && npx prettier --check src/"
	docker run --rm -v $(PWD)/backend:/app pong-api sh -c "cd /app && npx prettier --write src/ && npx prettier --check src/"

lint:
	docker run --rm pong-front_dev_server npm run lint
	docker run --rm pong-api npm run lint

test:
	docker run --rm pong-api npm run test

dependency:
	docker-compose --profile tools up dependency

clean:
	-rm -rf ${DB_PATH}/data/*.db
	-find . -type d \( -name "node_modules" -o -name "coverage" -o -name "dist" \) -exec rm -rf {} +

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

frontback : 
	docker-compose -f docker-compose-prod.yml down -v 
	docker-compose -f docker-compose-prod.yml build --no-cache
	docker-compose -f docker-compose-prod.yml up -d 

front : 
	docker-compose -f docker-compose-prod.yml down -v 
	docker-compose -f docker-compose-prod.yml build --no-cache frontend_init
	docker-compose -f docker-compose-prod.yml up -d 

back : 
	docker-compose -f docker-compose-prod.yml down -v 
	docker-compose -f docker-compose-prod.yml build --no-cache api
	docker-compose -f docker-compose-prod.yml up -d 


	