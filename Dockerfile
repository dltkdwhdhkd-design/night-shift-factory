FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && chown node:node /app
COPY server.js engine.js index.html art.js app.js style.css map.json rules.json ./
COPY assets/ ./assets/
USER node
EXPOSE 3000
CMD ["node","server.js"]
