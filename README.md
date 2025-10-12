\# LocalHelp – Blooming Soul Edition (v1.0.0)



간단하고 가벼운 로컬 생활 도우미 TODO 웹앱.  

\*\*백업/복원, 우선순위, CSV/JSON 내보내기\*\*를 지원하며, Docker로 쉽게 실행할 수 있습니다.  

첫 화면에는 “Blooming Soul Edition” 스플래시가 2초간 표시됩니다.



\## ✨ 주요 기능

\- TODO 항목 \*\*추가/삭제/완료 토글\*\*

\- \*\*우선순위(priority 0/1/2)\*\* 설정 및 정렬

\- \*\*검색/필터\*\*(전체/진행중/완료)

\- \*\*CSV/JSON 내보내기\*\*, CSV 가져오기

\- \*\*수동 백업\*\*(서버 `/backup/now`) → 컨테이너 `/app/backups`에 저장

\- 경량 SQLite 사용, 로컬 개발/배포에 최적



\## 🧱 기술 스택

\- Frontend: React (CRA), Nginx

\- Backend: Node.js(Express)

\- DB: SQLite

\- Infra: Docker \& Docker Compose



\## 🚀 빠른 시작 (Quick Start)

```bash

\# 루트에서

docker compose build

docker compose up -d



\# 접속

http://localhost:3001



📦 디렉터리 구조

localhelp/

&nbsp;├─ localhelp-server/   # Node/Express + SQLite

&nbsp;├─ localhelp-web/      # React + Nginx

&nbsp;└─ docker-compose.yml



🔌 API (요약)



GET /items : 항목 목록



POST /items {text, priority} : 항목 추가



PATCH /items/:id {done|text|priority} : 수정



DELETE /items/:id : 삭제



POST /import/csv (text/plain) : CSV 가져오기



GET /export/csv / GET /export/json : 내보내기



POST /backup/now : 즉시 백업 생성



💾 데이터 \& 백업



SQLite 파일: localhelp-server/data.db (볼륨 마운트)



백업 위치(컨테이너): /app/backups/



Compose로 ./localhelp-server/backups:/app/backups 바인딩 가능



🖼 스플래시



파일: localhelp-web/public/splash\_blooming.png



앱 시작 시 약 2.2초 표시 후 페이드아웃



🧪 제출용 데모 체크리스트



&nbsp;docker compose up -d 후 http://localhost:3001 접속 확인



&nbsp;항목 추가/완료/삭제 동작 확인



&nbsp;우선순위 변경/정렬 확인



&nbsp;CSV 내보내기/가져오기 확인



&nbsp;POST /backup/now 호출(수동 백업 버튼) 후 백업 생성 확인



📸 스크린샷 (예시)



docs/screenshot-home.png — 메인 화면



docs/screenshot-splash.png — 스플래시



docs/screenshot-backup.png — 백업 성공 알림



📄 라이선스



MIT









