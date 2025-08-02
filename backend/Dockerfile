FROM node:20.19.4-alpine

RUN apk add --no-cache python3 make g++ sqlite
WORKDIR /usr/src/app
COPY package*.json ./
COPY shared ./shared
COPY backend ./backend
WORKDIR /usr/src/app/backend
RUN npm ci --silent
RUN npm run build
EXPOSE 3100
CMD ["npm", "run", "start"]