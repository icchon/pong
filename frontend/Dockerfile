FROM node:20-alpine

WORKDIR /app
COPY ./ ./
RUN npm install --silent
RUN npm run build
EXPOSE 8080
CMD ["npm", "start"]