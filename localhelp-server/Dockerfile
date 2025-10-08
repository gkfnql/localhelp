FROM node:22-alpine
WORKDIR /app

# ✅ better-sqlite3 빌드에 필요한 도구/헤더
RUN apk add --no-cache python3 make g++ sqlite-dev

COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY . .
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
CMD ["node","index.js"]

