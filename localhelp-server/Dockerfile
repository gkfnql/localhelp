# 서버: Node 22 (Debian 기반) — better-sqlite3 빌드 안정적
FROM node:22-bullseye

WORKDIR /app

# package.json이 없다면 먼저 생성되어 있어야 함. (아래 1-3에서 예시 제공)
COPY package*.json ./
RUN npm ci || npm install

COPY . .

# 3000 포트 오픈
EXPOSE 3000

CMD ["node", "app.js"]


