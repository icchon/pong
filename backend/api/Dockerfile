FROM node:20-alpine

RUN apk add --no-cache python3 make g++ sqlite
WORKDIR /api
COPY ./ ./
RUN npm install --silent
RUN npm run build
EXPOSE 3100
CMD ["npm", "run", "start"]