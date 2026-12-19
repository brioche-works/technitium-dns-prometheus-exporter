FROM node:26-alpine

RUN mkdir /opt/exporter /.npm
WORKDIR /opt/exporter

COPY src ./src
COPY package-lock.json package.json tsconfig.json ./

RUN npm install --omit=dev
RUN npm run build
RUN chmod 777 '/.npm'

ENV TECHNITIUM_EXPORTER_PORT=8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q --spider "http://127.0.0.1:${TECHNITIUM_EXPORTER_PORT}/ready" || exit 1

ENTRYPOINT ["npm", "run", "start"]
