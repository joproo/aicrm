# Pipeline CRM 웹앱

Next.js(App Router) + React + TypeScript + PostgreSQL(`pg`, ORM 없음). 배포 예정지는 Vercel + Supabase입니다.

## 처음 한 번만

1. PostgreSQL이 없다면 설치합니다(PowerShell). 설치 중에 관리자 `postgres`의 비밀번호를 정하고 포트는 5432를 씁니다.

   ```
   winget install -i --id PostgreSQL.PostgreSQL.18
   ```

   > Windows 사용자 이름이 한글이면 설치가 `getlocales.ps1` 오류로 실패합니다. 관리자 PowerShell에서 임시 폴더를 영문 경로로 바꾼 뒤 설치 파일을 실행하세요: `mkdir C:\pgtmp; $env:TEMP="C:\pgtmp"; $env:TMP="C:\pgtmp"`

2. `web/.env.local` 파일을 만들고 두 줄을 넣습니다. 이 파일은 커밋되지 않습니다.

   ```
   DATABASE_URL=postgresql://crm_app:앱비밀번호@localhost:5432/ai_crm
   DATABASE_ADMIN_URL=postgresql://postgres:관리자비밀번호@localhost:5432/postgres
   ```

   - `앱비밀번호`는 새로 정합니다. `db:init`이 `crm_app` 사용자를 이 비밀번호로 만듭니다.
   - 비밀번호에 `@ : / # ?` 같은 문자가 있으면 URL 인코딩이 필요합니다(`@` → `%40`).

3. `web/` 폴더에서 실행합니다.

   ```
   npm install
   npm run db:init
   ```

   `db:init`은 사용자 `crm_app`, DB `ai_crm`, 표 `leads`를 만들고, 표가 비어 있으면 샘플 8건(`db/seed.sql`)을 넣습니다. 다시 실행해도 안전합니다.

## 개발 서버

- 켜기: `web/`에서 `npm run dev` → http://127.0.0.1:3000
- 끄기: 서버를 켠 터미널에서 `Ctrl + C`
- 터미널을 닫았는데 3000 포트가 남아 있으면(PowerShell):

  ```
  Get-NetTCPConnection -LocalPort 3000 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess }
  ```

## API

| 메서드·경로 | 하는 일 |
| --- | --- |
| `GET /api/leads` | 목록 |
| `POST /api/leads` | 추가 |
| `PATCH /api/leads/[id]` | 보낸 항목만 수정 |
| `DELETE /api/leads/[id]` | 삭제 |
| `POST /api/leads/[id]/move` | 단계 이동 (`{"stage": "nego"}`) |

## 배포 (Vercel + Supabase)

- Vercel의 Root Directory는 `web`, 함수 리전은 도쿄 `hnd1`(`vercel.json`)입니다. Supabase 프로젝트도 도쿄에 둡니다.
- 연결: 로컬은 `DATABASE_URL`, Vercel은 `POSTGRES_URL`(없으면 `DATABASE_URL`)을 씁니다. 원격 DB는 SSL로 접속하되 인증서는 검증하지 않습니다.
- `POSTGRES_URL`은 pooler 주소(포트 6543), 사용자 `crm_app.<프로젝트 ref>`여야 합니다.

### 처음 연결하는 순서

1. 스키마와 샘플 적용: `web/`에서 아래 명령으로 복사해 Supabase SQL Editor에 붙여넣고 실행합니다. `schema.sql` 먼저, `seed.sql` 다음입니다.

   ```
   Get-Content -Raw -Encoding UTF8 db\schema.sql | Set-Clipboard
   Get-Content -Raw -Encoding UTF8 db\seed.sql | Set-Clipboard
   ```

2. 비밀번호와 환경 변수: 일반 PowerShell 창에서 실행하고 안내를 따릅니다. 주소는 Supabase의 Connect → Transaction pooler 값을 비밀번호를 채우지 않은 채 넣습니다.

   ```
   node scripts/supabase-setup.mjs "postgresql://postgres.<ref>:[YOUR-PASSWORD]@<호스트>:6543/postgres"
   ```

3. Vercel에서 다시 배포합니다.

다시 실행하면 `crm_app` 비밀번호가 바뀌므로 `POSTGRES_URL`도 새 값으로 바꾸고 재배포해야 합니다.

## 주의

- **로그인이 없습니다.** 그래서 이 컴퓨터(127.0.0.1)에서만 접속되게 실행합니다. 로그인을 추가하기 전에는 인터넷에 배포하지 마세요.
- 화면 오른쪽의 AI 패널은 자리만 있고 비어 있습니다(폭 1200px 이하에서는 숨김).
- DB 스키마는 `db/schema.sql`에 있습니다. 바꾼 뒤에는 `npm run db:init`을 다시 실행합니다.
