FROM node:26.13.1-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
RUN npm ci --no-fund --no-audit
COPY frontend/angular.json frontend/tsconfig*.json frontend/
COPY frontend/src/ frontend/src/
RUN npm run build

FROM scratch AS runtime-files
COPY server.js package.json /app/
COPY config/*.js /app/config/
COPY config/apidae/ /app/config/apidae/
COPY config/env/default.js /app/config/env/
COPY config/lib/ /app/config/lib/
COPY library/ /app/library/
COPY modules/ /app/modules/
COPY public/ /app/public/
COPY scripts/*.js /app/scripts/
COPY deploy/docker-app.js /app/deploy/

FROM node:26.13.1-trixie-slim
WORKDIR /app
COPY --from=build --chown=node:node /app /app
COPY --from=runtime-files --chown=node:node /app /app
ENV NODE_ENV=production
RUN install -d -o node -g node /app/var/profile-uploads
USER node
CMD ["node", "deploy/docker-app.js"]
