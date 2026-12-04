FROM node:22-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev || npm install
COPY . .
RUN npm run build

EXPOSE 3000
CMD ["node", "server/index.js"]

