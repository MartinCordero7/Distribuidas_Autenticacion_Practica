FROM node:24.24.0-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
COPY firebase/package.json firebase/package.json
RUN npm ci --workspace @securetask/frontend --include-workspace-root --no-audit
COPY frontend/ frontend/
ARG VITE_AUTH_MODE
ARG VITE_FIREBASE_PROJECT_ID
ARG VITE_FIREBASE_API_KEY
ARG VITE_FIREBASE_AUTH_DOMAIN
ARG VITE_FIREBASE_APP_ID
ARG VITE_FIREBASE_EMULATOR_URL
RUN npm run build -w frontend

FROM nginx:1.30.9-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 8080
