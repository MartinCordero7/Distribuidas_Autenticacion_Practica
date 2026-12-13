FROM node:24.24.0-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
COPY firebase/package.json firebase/package.json
RUN npm ci --workspace @securetask/emulator --omit=dev --no-audit && npm cache clean --force
COPY firebase/firebase.json firebase/firebase.json
RUN mkdir -p /emulator-data/snapshot && chown node:node /emulator-data /emulator-data/snapshot /app/firebase
WORKDIR /app/firebase
USER node
ENV CI=true
RUN node ../node_modules/firebase-tools/lib/bin/firebase.js setup:emulators:ui
EXPOSE 9099 4000
CMD ["node", "../node_modules/firebase-tools/lib/bin/firebase.js", "emulators:start", "--only", "auth", "--project", "demo-securetask", "--log-verbosity", "QUIET", "--import=/emulator-data/snapshot", "--export-on-exit=/emulator-data/snapshot"]
