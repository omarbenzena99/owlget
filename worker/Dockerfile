# Owlget hosted checkout worker — free-host ready (Oracle Always Free
# ARM64 or x86_64, Northflank, Fly.io, any Docker host). Build context
# is this worker/ folder:  docker build -t owlget-worker .
# NOTE: not yet docker-built in CI here (no Docker on the build box);
# first build on the host is part of the Omar-only checklist in
# hosted/HOSTED.md. Stagehand may fetch its own Chromium on first
# launch into HOME=/data/home, which is on the persistent volume.
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      chromium fonts-liberation ca-certificates tini \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY checkout-core.mjs run.mjs ./
COPY hosted/server.mjs hosted/queue-core.mjs ./hosted/

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    OWLGET_DATA_DIR=/data \
    OWLGET_PROFILE_DIR=/data/profiles \
    HOME=/data/home \
    CHROME_PATH=/usr/bin/chromium
RUN mkdir -p /data && chown -R node:node /app /data
USER node
VOLUME ["/data"]
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8787/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "hosted/server.mjs"]
