FROM node:22-bookworm-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8795 PSN_TOKEN_FILE=/data/tokens.json
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force \
    && mkdir /data && chown node:node /data && chmod 700 /data
COPY --chown=node:node api ./api
COPY --chown=node:node lib ./lib
COPY --chown=node:node packages/converter ./packages/converter
COPY --chown=node:node public ./public
COPY --chown=node:node server.js ./
USER node
EXPOSE 8795
HEALTHCHECK --interval=60s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8795/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
