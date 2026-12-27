<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/wordmark-dark.svg">
    <img src="docs/wordmark-light.svg" alt="Loreline" width="200" height="56">
  </picture>
</p>

<p align="center">소설 집필을 돕는 서사 관리 웹 서비스.</p>

<p align="center">
  <strong>한국어</strong> ·
  <a href="README.en.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

<!-- 아래 &nbsp;와 word joiner(&#8288;)는 좁은 화면에서 줄이 꺾이는 자리를 정한다. 문장을 고칠 때 함께 옮길 것. -->

<p align="center">
<strong>그 인물이 그때 어디 있었는지, 매&#8288;번&nbsp;앞&#8288;장&#8288;을&nbsp;다&#8288;시&nbsp;넘&#8288;겼&#8288;습&#8288;니&#8288;다.</strong><br>
그래서 작중 시간으로 된 표를 만&#8288;들&#8288;었&#8288;습&#8288;니&#8288;다.
</p>

<p align="center">
현실의 날짜가 아니라 <strong>"제3 성력, 789년"</strong> 같&#8288;은&nbsp;가&#8288;상&#8288;의&nbsp;시&#8288;간&#8288;축 위에서,<br>
<strong>세로는 시간, 가로는 인&#8288;물</strong>로 늘어놓습니다.
</p>

<p align="center">
  <img src="docs/screenshots/timeline-character-grid.jpg" alt="인물별 타임라인 격자" width="820">
</p>

<p align="center"><sub>인물 여섯 명의 연대기. 함께 겪은 일은 카&#8288;드&nbsp;한&nbsp;장&#8288;이&nbsp;두&nbsp;열&#8288;을&nbsp;가&#8288;로&#8288;지&#8288;릅&#8288;니&#8288;다.</sub></p>

<p align="center"><a href="#시작하기">띄워&nbsp;보기&nbsp;↓</a> · <a href="#격자-읽는-법">격자&nbsp;읽는&nbsp;법&nbsp;→</a></p>

<br>

<p align="center">
  <a href="https://github.com/00TaciTa00/LoreLine/actions/workflows/ci.yml"><img src="https://github.com/00TaciTa00/LoreLine/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Drizzle-ORM-C5F74F?logo=drizzle&logoColor=black" alt="Drizzle ORM">
  <img src="https://img.shields.io/badge/Neon-Postgres-00E599?logo=postgresql&logoColor=white" alt="Neon Postgres">
  <img src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
</p>

<br>

## 목차

- [무엇을 하는가](#무엇을-하는가)
- [주요 기능](#주요-기능)
- [격자 읽는 법](#격자-읽는-법)
- [구조](#구조)
- [기술 스택](#기술-스택)
- [시작하기](#시작하기)
- [스크립트](#스크립트)
- [프로젝트 구조](#프로젝트-구조)
- [배포](#배포)
- [문서](#문서)
- [라이선스](#라이선스)

## 무엇을 하는가

긴 이야기를 쓰다 보면 "이 인물이 그때 어디 있었더라"를 자꾸 되짚게 된다.
Loreline은 그 되짚기를 화면 하나로 줄인다.

- **가상의 시간축을 쓴다.** `DATE`/`TIMESTAMP`가 아니라 자유 문자열 라벨
  (`Event.display_time`)과 정렬 전용 정수(`Event.sort_key`)를 따로 둔다.
  "제3 성력, 789년"도 "종말 직후"도 그대로 시간이 된다.
- **사건을 인물·공간과 다대다로 잇는다.** 한 사건에 여러 인물이 얽히고,
  한 인물이 여러 사건을 지난다.
- **세로축이 시간인 격자로 그린다.** 가로축을 인물이나 공간으로 두면,
  누가 언제 어디서 무엇에 얽혔는지가 한 화면에 들어온다.

## 주요 기능

|                         |                                                                   |
| ----------------------- | ----------------------------------------------------------------- |
| **세계관(World)**       | 여러 세계관을 나란히 관리. 세계관마다 데이터가 완전히 격리된다    |
| **사건(Event)**         | 제목·기간·본문(서식 편집기) + 공간·인물 다중 선택                 |
| **인물 / 공간 / 시간**  | 세계관 범위 CRUD, 색상 배정, 이름 검색, 끌어서 순서 변경          |
| **타임라인 5가지 보기** | 전체 카드 목록 · 흐름 · 기간별 묶음 · 공간별 격자 · 인물별 격자   |
| **흐름 보기**           | 가로는 사건 순서, 세로는 인물. 드나듦과 만남을 선과 점으로 그린다 |
| **가로 병합**           | 여러 인물이 얽힌 사건은 카드 한 장이 그 열들을 가로지른다         |
| **인물 흐름선**         | 인물별 격자에서 첫 등장부터 마지막 등장까지 세로선으로 잇는다     |
| **교차 탐색**           | 인물 → 등장 사건 → 그 사건의 공간, 어느 방향으로도 따라갈 수 있다 |
| **전체 검색**           | 세계관·사건·인물·공간·기간의 이름을 한 번에 찾아 그 항목으로 간다 |
| **소프트 삭제**         | 지운 것은 `deleted_at`으로만 표시되고 실제로 지워지지 않는다      |
| **다크 모드**           | 시스템 설정을 따르거나 직접 전환                                  |

## 격자 읽는 법

위 스크린샷을 기준으로.

- 여러 인물이 얽힌 사건은 **카드 한 장**이 그 열들을 가로지른다("국경의 봉화").
  사이에 낀 열(카슬)에는 상단 띠에 색이 없어 참여하지 않았음이 드러난다
- 세로선은 그 인물의 **첫 등장부터 마지막 등장까지**다. 양끝에 점이 찍힌다
- 같은 시각에 가로로 겹치는 사건은 한 행 안에서 **아래 단**으로 내려간다
  ("왕궁의 밀담"이 "국경의 봉화" 아래로 내려가 있다)

## 구조

요청은 브라우저에서 Route Handler를 거쳐 Neon Postgres까지 간다.
별도의 백엔드 서버는 없다.

```mermaid
flowchart LR
  subgraph BROWSER["브라우저"]
    UI[React 컴포넌트]
    Z["Zustand<br/>UI 상태"]
    RQ["React Query<br/>서버 데이터 캐시"]
  end
  subgraph CF["Cloudflare Workers (OpenNext)"]
    RH["Route Handler<br/>app/api/"]
    WDB["withDb<br/>요청 단위 커넥션"]
  end
  DB[("Neon Postgres<br/>scale-to-zero")]

  UI <--> Z
  UI <--> RQ
  RQ -->|fetch| RH
  RH --> WDB
  WDB -->|WebSocket| DB
```

데이터 모델은 세계관을 뿌리로 하고, 사건이 인물·공간과 다대다로 이어진다.

```mermaid
erDiagram
  World ||--o{ Timeline : "시간축"
  World ||--o{ Era : "상위 기간"
  World ||--o{ Place : "공간"
  World ||--o{ Character : "인물"
  Timeline ||--o{ Event : "사건"
  Era |o--o{ Event : "기간에 속함"
  Event }o--o{ Place : "event_place"
  Event }o--o{ Character : "event_character"
```

- 모든 핵심 테이블이 `world_id`를 들고 있어 세계관 단위로 데이터가 격리된다
- `Event`는 `(world_id, sort_key)` 복합 인덱스로 시간순 조회를 빠르게 한다
- 조인 테이블은 복합 유니크 제약과 `ON DELETE CASCADE`를 갖는다. 연결만
  끊기고 사건·인물·공간 본체는 남는다

## 기술 스택

| 영역            | 선택                                 | 비고                                            |
| --------------- | ------------------------------------ | ----------------------------------------------- |
| 프레임워크      | Next.js 16 (App Router) + TypeScript |                                                 |
| 스타일          | Tailwind CSS 4                       |                                                 |
| 타임라인 렌더링 | CSS Grid 자체 구현                   | vis-timeline은 시간축이 가로 고정이라 쓰지 않음 |
| 상태            | Zustand + TanStack Query             | UI 상태와 서버 데이터를 나눔                    |
| API             | Next.js Route Handler                | 별도 백엔드 없음                                |
| ORM / DB        | Drizzle ORM + PostgreSQL (Neon)      | scale-to-zero                                   |
| 테스트          | Vitest + PGlite                      | DB 로직은 인메모리 Postgres로 실제 검증         |
| 배포            | Cloudflare Workers (OpenNext)        | Pages·Vercel·Netlify 미사용                     |

## 시작하기

Node는 `.nvmrc`가 정한 버전(24)을 쓴다. Neon 연결 문자열이 필요하다.

```bash
npm install
cp .env.example .env.local   # DATABASE_URL 채우기
npm run db:migrate           # 마이그레이션 적용
npm run dev
```

`http://localhost:3000`에서 열린다.

Cloudflare 런타임(workerd)에서 확인하려면:

```bash
npm run cf:preview
```

로컬 workerd에 값을 넘기려면 `.dev.vars`에 `DATABASE_URL=...` 한 줄을 둔다.

> **연결 문자열은 두 종류다.**
> `DATABASE_URL`은 앱 쿼리용 **pooled**(호스트에 `-pooler`),
> `DATABASE_URL_UNPOOLED`는 마이그레이션용 **direct**다.
> 마이그레이션은 세션 상태에 의존할 수 있어 풀링을 거치면 실패할 수 있다.
> 없으면 `drizzle.config.ts`가 `DATABASE_URL`로 폴백한다.

## 스크립트

| 스크립트                                        | 하는 일                                                  |
| ----------------------------------------------- | -------------------------------------------------------- |
| `npm run dev`                                   | 개발 서버                                                |
| `npm run build` / `start`                       | 프로덕션 빌드 / 실행                                     |
| `npm run lint`                                  | ESLint                                                   |
| `npm run format` / `format:check`               | Prettier 적용 / 검사만                                   |
| `npm test` / `test:watch`                       | Vitest                                                   |
| `npm run db:generate`                           | `lib/db/schema.ts`로부터 마이그레이션 SQL 생성           |
| `npm run db:migrate`                            | 마이그레이션 적용 (direct 연결)                          |
| `npm run db:push`                               | 마이그레이션 파일 없이 스키마 직접 반영 (프로토타이핑용) |
| `npm run db:studio`                             | Drizzle Studio                                           |
| `npm run cf:build` / `cf:preview` / `cf:deploy` | OpenNext 빌드 / 로컬 workerd / 배포                      |

테스트는 두 묶음으로 나뉜다. 순수 로직은 병렬로 빠르게 돌고, `*.db.test.ts`는
PGlite로 실제 Postgres를 띄우므로 메모리 때문에 한 번에 하나씩 돈다.

<details>
<summary><b>코드 서식 — Prettier와 <code>git blame</code></b></summary>

서식은 Prettier가 정한다(`.prettierrc.json`). ESLint의 서식 규칙은
`eslint-config-prettier`로 꺼 두어 둘이 부딪히지 않는다.

전체 포맷 커밋은 `.git-blame-ignore-revs`에 적어 두었다. `git blame`에서
건너뛰려면 한 번만 설정한다.

```bash
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

GitHub의 blame 화면은 이 파일을 알아서 읽는다.

</details>

## 프로젝트 구조

```
app/
  page.tsx                          세계관 목록/생성 (홈)
  api/worlds/...                    Route Handler
  api/search/                       전체 검색 (GET /api/search?q=)
  updates/page.tsx                  업데이트 노트
  worlds/[worldId]/
    layout.tsx                      세계관 틀 (사이드바, 좁은 화면은 하단 메뉴)
    page.tsx, WorldTimelineView.tsx 타임라인 시각화
    places/ characters/ eras/       각 엔티티 목록·CRUD 페이지
lib/
  api/      라우트 팩토리(entity-routes), 요청 검증(request), 클라이언트 타입
  db/       Drizzle 스키마, 요청 단위 커넥션(withDb), sort_key 채번, 관계 조회
  query/    엔티티별 React Query 훅
  timeline/ 격자·레인·배치 계산 (순수 함수)
  colors.ts 색상 팔레트
  world-nav.ts 세계관 메뉴와 주소 (순수 함수)
  world-list.ts 세계관 목록의 합계와 빈 세계관 판단 (순수 함수)
  search.ts 전체 검색의 검색어 다듬기와 결과의 이동 주소 (순수 함수)
  updates.ts 업데이트 노트의 내용. 새 버전을 낼 때 여기에 적는다
components/
  world/    사이드바·하단 메뉴·세계관 전환
  search/   전체 검색 칸(홈)과 검색 화면(좁은 화면)
  updates/  머리줄의 업데이트 노트 링크와 새 소식 표시
  entity-list/ 인물·공간 페이지의 목록과 상세, 인물·공간·기간 폼
  eras/     시간 페이지의 기간 카드와 비중 막대
  timeline/ CSS Grid 타임라인, 카드·기간·흐름 뷰, 뷰 토글, 레인 필터, 사건 폼
  ui/       Modal, ColorPicker, RichTextEditor 등 공용 UI
store/      Zustand 스토어 (타임라인 뷰 모드)
drizzle/    생성된 SQL 마이그레이션
.github/workflows/ci.yml  서식 → 정적 검사 → 타입 → 테스트
```

인물·공간·시간 라우트는 파일마다 따로 쓰지 않고 `lib/api/entity-routes.ts`의
팩토리 하나를 공유한다. 셋의 스키마와 동작이 같기 때문이다.

## 배포

`main`에 push하면 **Cloudflare Workers Builds**가 자동으로 빌드·배포한다.
로컬에서 직접 올리려면 `npm run cf:deploy` 한 번이면 된다.

어댑터는 `@opennextjs/cloudflare`(OpenNext)다. Cloudflare 공식
`@cloudflare/next-on-pages`는 `next@<=15.5.2`만 지원해 이 프로젝트
(Next.js 16)에는 설치 자체가 되지 않는다.

<details>
<summary><b>배포 대상이 Pages가 아니라 Workers인 이유</b></summary>

OpenNext는 `.open-next/worker.js`(서버)와 `.open-next/assets`(정적 파일)를 만들고
`wrangler deploy`로 **Cloudflare Workers**에 올린다. Workers Static Assets 방식이다.

**Pages 프로젝트로 만들면 안 된다.** Pages에 `.open-next/assets`를 출력
디렉토리로 지정하면 정적 파일만 서빙되고 서버가 뜨지 않아, SSR 페이지와
`/api/*` Route Handler가 전부 동작하지 않는다.

Pages 빌드는 `wrangler.toml`에 `pages_build_output_dir`가 있기를 기대하므로
우리 `wrangler.jsonc`(Workers 설정: `main` + `assets`)를 "유효하지 않다"며
건너뛴다. Pages용 어댑터는 Next 16을 지원하지 않으므로, Pages로 가려면
Next.js를 메이저 다운그레이드해야 한다. 즉 Workers가 사실상 유일한 선택지다.

</details>

<details>
<summary><b>Workers Builds(Git 자동 배포) 설정</b></summary>

저장소 연결은 GitHub OAuth 승인이 필요해 대시보드에서 사람이 직접 해야 한다.

1. 대시보드 > **Workers & Pages** > Worker **`loreline`** 선택
2. **Settings** > **Builds** > **Connect** → GitHub 승인 → `00TaciTa00/LoreLine` 선택
3. 빌드 설정:

   | 항목                | 값                    |
   | ------------------- | --------------------- |
   | Build command       | `npm run cf:build`    |
   | Deploy command      | `npx wrangler deploy` |
   | Branch (production) | `main`                |
   | Root directory      | (비움)                |

주의할 점:

- **Worker 이름이 `wrangler.jsonc`의 `name`과 같아야 한다.** 다르면 빌드가 실패한다
- **빌드 변수는 넣지 않아도 된다.** `DATABASE_URL` 없이 빌드가 통과한다
  (DB는 요청 시점에만 접속한다). 런타임용 값은 **Secret**으로 등록돼 있고
  Secret은 배포로 덮이지 않는다
- Node 버전은 `.nvmrc`(24)를 따른다. 이 파일이 없으면 CI가 Node 22 → npm 10으로
  돌아 `npm ci`가 깨진다. npm 10과 11이 lock 트리를 다르게 기록하기 때문에
  _"Missing: esbuild@… from lock file"_ 같은 오류가 난다

</details>

<details>
<summary><b>런타임 주의점</b></summary>

- **`export const runtime = "edge"`는 쓰지 않는다.** OpenNext는 Next.js 서버를
  workerd의 Node 호환 런타임에서 돌리므로 `nodejs_compat` 플래그로 충분하다
- **DB 커넥션은 요청 단위로 만든다**(`lib/db/index.ts`의 `withDb`). 모듈 스코프에
  `Pool`을 두면 workerd가 요청 간 I/O 객체 재사용을 막아
  *"Cannot perform I/O on behalf of a different request"*로 간헐적 500이 난다.
  로컬 `next dev`에서는 재현되지 않고 workerd에서만 드러난다
- Neon 접속에는 WebSocket 기반 `Pool` + `drizzle-orm/neon-serverless`를 쓴다.
  fetch 기반 `neon-http`는 세션 트랜잭션을 지원하지 않는다

</details>

<details>
<summary><b>Windows에서 <code>cf:build</code>가 EPERM으로 실패할 때</b></summary>

```
Error: EPERM, Permission denied: ...\.open-next
```

`cf:build`는 시작할 때 `.open-next`를 통째로 지우는데, **`wrangler dev`
(=`cf:preview`)가 아직 떠 있으면** 그 자식 workerd 프로세스가
`.open-next/assets`를 잡고 있어 삭제가 실패한다. Windows는 열린 파일을 가진
디렉토리를 지울 수 없다(Linux/WSL에서는 발생하지 않음).

Ctrl+C로 껐더라도 workerd 자식 프로세스가 남는 경우가 있다.

```powershell
Get-Process workerd -ErrorAction SilentlyContinue | Stop-Process -Force
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -match 'wrangler' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```

OpenNext 자체도 Windows를 완전히 지원하지 않는다고 경고하므로, 반복해서
문제가 생기면 WSL에서 빌드하는 편이 낫다. Cloudflare의 CI 빌드는 Linux라
이 문제와 무관하다.

</details>

### 환경변수 원칙

- `DATABASE_URL` 같은 민감 정보는 **절대 커밋하지 않는다.** `.env.example`은
  키 이름과 형식만 담은 템플릿이다
- 실제 값은 `.env` / `.env.local`에, 로컬 workerd용은 `.dev.vars`에 둔다
  (모두 gitignore 처리됨)
- 배포 환경에서는 Cloudflare 대시보드의 **Secret**으로 등록한다

## 문서

| 문서                                                    | 내용                                                 |
| ------------------------------------------------------- | ---------------------------------------------------- |
| [DECISIONS.md](./DECISIONS.md)                          | 왜 그렇게 했는지 — 배포 대상, DB 드라이버, 작업 흐름 |
| [ROADMAP.md](./ROADMAP.md)                              | 작업 관리 방식 (할 일은 GitHub Issue로)              |
| [Issues](https://github.com/00TaciTa00/LoreLine/issues) | 할 일과 버그                                         |

## 라이선스

[MIT](./LICENSE)
