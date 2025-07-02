FROM node:20-alpine

WORKDIR /app
COPY ./ ./
RUN npm ci --silent
RUN npm run build
EXPOSE 8080
CMD ["npm", "start"]