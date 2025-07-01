ROOT_ENV := ./.env
API_ENV := ./backend/api/.env
FRONT_ENV := ./frontend/.env

ENV_FILES := $(ROOT_ENV) $(API_ENV) $(FRONT_ENV)

env:
	for file in $(ENV_FILES); do \
   	if [ ! -f $$file ]; then \
   		cp $$file.example $$file; \
   	fi; \
   done

