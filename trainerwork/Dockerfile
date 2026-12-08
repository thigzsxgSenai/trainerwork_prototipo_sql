FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    TW_HOST=0.0.0.0 \
    TW_PORT=8090

WORKDIR /app

COPY --chown=node:node package*.json ./
RUN npm install --omit=dev

COPY --chown=node:node . .

USER node
EXPOSE 8090
CMD ["node", "server.js"]
