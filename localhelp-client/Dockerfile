# ---- 1) Build stage: Vite React 앱 빌드 ----
FROM node:20-alpine AS builder
WORKDIR /app

# 의존성 설치
COPY package.json package-lock.json* ./
RUN npm ci

# 소스 복사 후 빌드
COPY . .
ARG VITE_API_BASE=/api
ENV VITE_API_BASE=${VITE_API_BASE}
RUN npm run build


# ---- 2) Run stage: Nginx로 정적 파일 서빙 ----
FROM nginx:1.25-alpine AS runner

# curl 설치 (헬스체크용)
RUN apk add --no-cache curl

# 기본 설정 제거 후 교체
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 빌드 결과 복사
COPY --from=builder /app/dist /usr/share/nginx/html

# 정확한 헬스체크
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD curl -fsS http://localhost/health >/dev/null || exit 1

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

