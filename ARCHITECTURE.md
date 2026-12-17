# `react-core-kit` 기술 아키텍처 & 구성도

`react-core-kit`은 **Headless UI·순수 HTTP 코어(`@repo/headless`)**, **제로 런타임 디자인 시스템(`@repo/core`)**, **Next.js App Router 비즈니스 콘솔(`@repo/project`)**을 엄격한 경계로 분리한 3계층 모노레포 프레임워크입니다.

---

## 1. 개요 및 핵심 설계 원칙

1. **3계층 의존성 역전 (Strict Layered Architecture)**
   - 최하위 `@repo/headless`는 React 외 어떤 UI 라이브러리·CSS·프레임워크(`next`, `@repo/core`)에도 의존하지 않습니다.
   - `@repo/core`는 `@repo/headless/ui*`의 공개 `exports`와 `--core-*` CSS 변수만 조합하며, `@repo/project`나 `@repo/headless/http`를 알지 못합니다.
   - `@repo/project`는 `@repo/headless/*`·`@repo/core/*`의 공개 `package.json` `exports`만 소비하며 내부 `src/` 경로와 `../` 상대 경로 참조가 ESLint로 전면 차단됩니다.
2. **사전 번들링 + 제로 런타임 CSS (Pre-bundled ESM & Lightning CSS)**
   - `@repo/headless`와 `@repo/core`는 `tsdown`으로 `dist/`(ESM `.mjs` + `.d.mts` + `.d.mts.map`)를 사전 빌드하고, `publint --pack false --strict`로 패키지 `exports` 정합성을 매 빌드마다 검증합니다.
   - `@repo/core`의 37개 컴포넌트 CSS Modules는 Lightning CSS로 해시 프리픽스(`core`) 적용 후 단일 `dist/styles.css`(~54KB)와 `dist/tokens.css`(~2.3KB)로 압축 번들링됩니다.
3. **컴파일·린트 단계 경계 강제 (Static Boundary Enforcement)**
   - `eslint-plugin-boundaries`, `no-restricted-imports`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `verbatimModuleSyntax: true`가 레이어 위반·상대 경로·훅 규칙·정적 접근성 오류를 빌드 전에 차단합니다.
4. **Vertical Slice 격리 (Feature Isolation)**
   - `apps/project/src/features/*` 하위 각 도메인은 완전 독립 슬라이스로 동작하며, 다른 슬라이스 내부 모듈을 직접 import할 수 없습니다.

### 핵심 기술 스택

| 영역 | 기술 및 버전 (`package.json` / `.nvmrc` 기준) | 역할 |
| :--- | :--- | :--- |
| 런타임 / 패키지 매니저 | Node.js `26.14.0` · pnpm `10.32.1` | 워크스페이스 관리 및 Docker/CI 버전 동기화 |
| UI / 앱 프레임워크 | React `^19.1.0` · Next.js `^16.5.1` (App Router, `standalone`) | SSR/RSC 하이브리드 콘솔 및 BFF API 라우트 |
| 언어 / 모노레포 오케스트레이션 | TypeScript `^6.0.3` (`strict`, `verbatimModuleSyntax`) · Turborepo `^2.11.14` | 패키지 의존성 그래프(`^build`) 및 빌드/테스트 캐싱 |
| 라이브러리 / CSS 번들러 | `tsdown ^0.23.9` · `@tsdown/css 0.23.9` · `lightningcss ^1.33.0` | ESM/`.d.mts` 언번들 출력 + 단일 CSS 번들링 |
| 정적 분석 / 패키지 검증 | ESLint `^10.16.0` · `eslint-plugin-boundaries ^7.4.5` · `react-hooks ^7.1.1` · `jsx-a11y ^6.10.2` · `publint ^0.3.25` | 아키텍처 경계, 훅/접근성, 패키지 `exports` 검증 |
| 테스트 / 카탈로그 | Vitest `^5.1.2` · Testing Library · Storybook `^11.0.3` · Playwright `^1.65.2` | 단위/접근성/Portable Stories/데스크톱·모바일 E2E |

---

## 2. 모노레포 시스템 전체 구성도

```mermaid
flowchart TD
  subgraph Config["Shared Tooling & Config"]
    TS["packages/config-typescript (@repo/config-typescript)"]
    ESL["packages/config-eslint (@repo/config-eslint)"]
  end

  subgraph CoreLayer["Layer 1: Framework-agnostic Core"]
    HUI["packages/headless/src/ui (@repo/headless/ui*)"]
    HHTTP["packages/headless/src/http (@repo/headless/http)"]
  end

  subgraph DesignLayer["Layer 2: Zero-runtime Design System"]
    CORE["packages/core (@repo/core/ui* · ./styles.css · ./tokens.css)"]
    SB["Storybook 11 (packages/core/.storybook)"]
  end

  subgraph AppLayer["Layer 3: Next.js Business Application"]
    APP["apps/project (@repo/project / Core Console)"]
    API["apps/project/src/app/api (Next.js BFF Routes)"]
  end

  CORE -->|"@repo/headless/ui*"| HUI
  SB -->|"@repo/core + @repo/headless/ui*"| CORE
  APP -->|"@repo/core/ui* + styles.css + tokens.css"| CORE
  APP -->|"@repo/headless/http"| HHTTP
  APP -->|"SSR / Client HTTP"| API

  TS -.->|"extends"| HUI
  TS -.->|"extends"| CORE
  TS -.->|"extends"| APP
  ESL -.->|"lint & boundaries"| HUI
  ESL -.->|"lint & boundaries"| CORE
  ESL -.->|"lint & boundaries"| APP
```

### 패키지 경계 금지 규칙 (ESLint 강제)

| 패키지 / 레이어 | 허용 참조 | 금지 참조 (`no-restricted-imports` / `boundaries`) |
| :--- | :--- | :--- |
| `packages/headless/src/http` | 순수 TypeScript + Web `fetch` | `react`, `react-dom`, `next`, `@headless/ui`, `@repo/core`, `../` |
| `packages/headless/src/ui` | `react`, `react-dom`, `@headless/ui/*` | `.css` 파일, `@headless/http`, `@repo/core`, `next`, `../` |
| `packages/headless/src/ui/shared` | `react`, `react-dom`, `./*` | `@headless/ui/components/*`, `.css`, `@headless/http`, `../` |
| `packages/core/src/ui` | `@repo/headless/ui*`, `@core/*`, `./*.module.css` | `@repo/headless/http`, `@headless/*`, `@repo/headless/src/*`, `next`, `../` |
| `apps/project/src` | `@/*`, `@repo/core/*`, `@repo/headless/*` | `@core/*`, `@headless/*`, `@repo/*/src/*`, `../`, 타 `features/*` 교차 참조 |

---

## 3. 3계층 패키지 내부 아키텍처

### Layer 1: `@repo/headless` ([packages/headless](./packages/headless))

- **UI 엔진 (`src/ui/`)**: 21개 WAI-ARIA 컴포넌트(`accordion`, `alert-dialog`, `checkbox`, `combobox`, `command-palette`, `date-picker`, `dialog`, `drawer`, `dropdown-menu`, `field`, `file-upload`, `pagination`, `popover`, `radio-group`, `select`, `slider`, `switch`, `table`, `tabs`, `toast`, `tooltip`)와 10개 공통 프리미티브(`src/ui/shared/`).
  - **공통 프리미티브**: `Slot` (`asChild` 병합), `Portal` (SSR 하이드레이션 안전 포탈), `composeRefs`, `composeEventHandlers` (`defaultPrevented` 존중), `createStrictContext`, `useControllableState` (제어/비제어 통합), `useDismissableLayer` (전역 스택 기반 최상단 레이어 닫힘 + `useIsomorphicLayoutEffect`), `useFocusTrap` (`hidden`/`inert`/`aria-hidden`/`display:none`/`visibility:hidden` 스킵 및 포커스 복원), `useFloatingPosition` (뷰포트 클램핑·자동 상하 플립·`ResizeObserver` 기반 고정 좌표 동기화; `Popover`/`Tooltip`/`DropdownMenu`/`Select`/`Combobox` 공용), `useVirtualList` (O(1) 고정 높이 가상 윈도윙·`ResizeObserver`·`scrollToIndex`).
  - **`useTable` 엔터프라이즈 기능**: 제어/비제어 정렬, 다중 행 선택(`Shift` 범위 선택 포함), `isRowSelectable`, 컬럼 가시성(`hiddenColumnIds`) 제어 제공.
  - **`DatePicker` 다국어/로케일 지원**: 기본 한국어 포맷을 유지하면서 `locale`(`Intl.DateTimeFormat` 기반 월 제목·요일)과 `labels`(`prevMonth`, `nextMonth`, `weekdays`, `formatTitle`) 커스터마이징을 지원.
  - **계약**: 모든 UI 파일 최상단에 `'use client';` 선언, 스타일링은 `data-state` · `data-selected` · `data-highlighted` · `data-disabled` · `data-invalid` 속성으로만 노출. ([CONVENTIONS.md](./packages/headless/CONVENTIONS.md))
- **HTTP & SSE 클라이언트 (`src/http/`)**: `HttpClient` (`HttpClientInterface` + `SseClientInterface`) · `HttpError` · `sseParser`.
  - 요청/응답/**에러 인터셉터(`ErrorInterceptor` + `retryRequest`)**, `AbortSignal.any` 타임아웃, 멱등 메서드 백오프/`Retry-After` 자동 재시도(`HttpRetryConfig`), 명시적 `responseType`(`auto`/`json`/`text`/`blob`/`arrayBuffer`), `extend()`를 통한 요청별 격리 복제(`Authorization`/`Cookie` 누수 방지).
  - Fetch `ReadableStream` + `createSseParser`/`parseSseStream` 기반 SSE 스트리밍(`client.sse()` AsyncGenerator 및 `client.subscribeSse()` 콜백 구독)으로 `POST` 요청, 커스텀 헤더, `Last-Event-ID` 자동 재연결을 지원.
  - `parseResponseBody()`가 `application/json` 및 `+json` 응답의 `JSON.parse` 예외를 흡수해 깨진 게이트웨이/오류 응답도 raw `SyntaxError` 대신 `HttpError`(`headers` 포함)로 래핑.

### Layer 2: `@repo/core` ([packages/core](./packages/core))

- **토큰 SSOT**: [DESIGN.md](./DESIGN.md)의 명세와 1:1로 동기화된 [tokens.css](./packages/core/src/styles/tokens.css)가 `--core-*` 라이트/다크(`:root[data-theme='dark']`) 토큰 정의.
- **37개 스타일 컴포넌트 & CSS `@layer` 캡슐화**: `@repo/headless/ui/*` 또는 순수 시맨틱 HTML(`Badge`, `Alert`, `Breadcrumb`, `Progress`, `Skeleton`, `Spinner`, `Separator`, `Stepper`는 `'use client'` 없이 RSC 호환) 위에 CSS Modules, `:focus-visible` 링, `tabular-nums`, `prefers-reduced-motion`을 적용하고, 빌드 산출물은 `@layer core.tokens, core.components`로 감싸 외부 CSS와의 특이성 충돌을 방지. `Table` 다중 선택·opt-in 가상화(`virtualized`) 및 `DateRangePicker` 프리셋 단축 선택 지원.
- **z-index 레이어 계층**: `Dialog/Drawer/CommandPalette (60)` < `AlertDialog (65)` < `Select/Combobox/DatePicker/Popover/DropdownMenu (70)` < `Tooltip (75)` < `Toast (80)`.

### Layer 3: `@repo/project` ([apps/project](./apps/project))

`apps/project/src/features/`에는 4개의 독립 Vertical Slice가 존재합니다(`user-management`, `billing-management`, `workspace-settings`, `product-demo`).

```mermaid
flowchart LR
  Route["app/(routes)/*/page.tsx"] -->|"features/slice/index.ts만 import"| SlicePub["features/slice/index.ts"]

  subgraph Slice["Strict Vertical Slice (features/slice)"]
    direction LR
    RSCPage["page/*.tsx (RSC)"]
    ClientPage["page/*.client.tsx ('use client')"]
    Comp["components/* ('use client')"]
    Hooks["hooks/* ('use client')"]
    Service["service/* (Pure TS · DTO -> Domain)"]
    API["api/* (Pure TS · DI Factory)"]
    Model["model/* (Pure TS · Types)"]

    RSCPage --> Comp
    RSCPage --> Service
    RSCPage --> Model
    ClientPage --> Comp
    ClientPage --> Hooks
    ClientPage --> Model
    Comp --> Hooks
    Comp --> Model
    Hooks --> Service
    Hooks --> Model
    Service --> API
    Service --> Model
    API --> Model
  end

  ReqSrv["shared/request/server.ts (server-only)"] -->|"주입"| RSCPage
  ReqCli["shared/request/client.ts"] -->|"주입"| Hooks
  SharedUI["shared/ui + @repo/core/ui"] --> Comp
```

- **순수 TS 코어 계층 (`service/`, `api/`, `model/`)**: ESLint로 `react`, `react-dom`, `next`, `@repo/core`, `@repo/headless/ui` import를 전면 금지해 비즈니스 로직·DTO 매핑·URL 쿼리 정규화(`userQuery.ts`)를 프레임워크 없이 Vitest로 단독 테스트 가능하게 유지.
- **콘솔 UX 고도화 (`/users` + `POST /api/users/bulk`)**: Next.js `searchParams` ↔ 클라이언트 URL(`?role=&q=&page=&sort=`) 양방향 동기화, React 19 `useOptimistic` 기반 낙관적 변경/자동 롤백, 다중 선택 일괄 작업 바(`/api/users/bulk` + Zod discriminatedUnion + RBAC), 컬럼 가시성 설정 제공.
- **실시간 SSE 데모 (`/demo` · `/api/demo/events`)**: `product-demo` 슬라이스가 `Stageshow` 워크플로우 시연과 함께 `@repo/headless/http` `subscribeSse()` 기반 실시간 감사 로그 스트림(`Last-Event-ID` 이어받기, 시작/중단/초기화)을 제공.
- **App Router 경계 화면 & RSC 일관성**: `/users`, `/billing`, `/settings` 모두 `page/*.tsx` RSC에서 초기 데이터를 조회하며, [layout.tsx](./apps/project/src/app/layout.tsx), [loading.tsx](./apps/project/src/app/loading.tsx) (Skeleton), [not-found.tsx](./apps/project/src/app/not-found.tsx), [error.tsx](./apps/project/src/app/error.tsx), [global-error.tsx](./apps/project/src/app/global-error.tsx)로 스트리밍 로딩·404·런타임 오류 복구 경계를 일관되게 제공.

---

## 4. 런타임 요청 흐름 및 보안 아키텍처

```mermaid
sequenceDiagram
  autonumber
  actor Browser as "Browser (1280x800 / 390x844)"
  participant Layout as "RootLayout (layout.tsx SSR)"
  participant PageRSC as "Feature RSC (page/*.tsx)"
  participant Guard as "resolveServerApiBaseUrl"
  participant SrvHttp as "getServerRequest (HttpClient)"
  participant API as "Next.js API Route (app/api/**)"
  participant Client as "Feature Hook -> Service -> Client HttpClient"

  Browser->>Layout: "HTTP Request (Cookie: core-console-theme, access_token)"
  Layout->>Layout: "cookies()로 테마 판별 후 html data-theme SSR 주입 (Zero-FOUC)"
  Layout->>PageRSC: "요청 전달"
  PageRSC->>Guard: "envBaseUrl, host, x-forwarded-proto, Vercel/Allowed hosts 전달"
  Guard-->>PageRSC: "신뢰된 내부 Base URL 반환 (비신뢰 Host 차단 -> SSRF 방어)"
  PageRSC->>SrvHttp: "요청별 격리 HttpClient 생성 (Bearer + Cookie 주입)"
  SrvHttp->>API: "GET /api/users | /api/settings"
  API-->>SrvHttp: "DTO JSON 응답"
  SrvHttp-->>PageRSC: "Service에서 DTO -> Domain 변환 (HttpError 흡수)"
  PageRSC-->>Browser: "SSR HTML + 보안 헤더(X-Frame-Options, nosniff 등) 응답"

  Browser->>Client: "사용자 변경 액션 (초대 / 역할 / 정지 / 요금제 / CSV)"
  Client->>API: "POST / PATCH /api/** (credentials: same-origin)"
  API->>API: "parseJsonBody() 검증 + 길이/형식 검증"
  API-->>Client: "200/201 JSON 또는 통일된 400/404/409 { code, message }"
```

### 적용된 보안 및 복원력 계층

| 계층 | 구현 위치 | 방어 메커니즘 |
| :--- | :--- | :--- |
| SSRF / Host Header Injection 방어 | [resolveServerApiBaseUrl.ts](./apps/project/src/shared/lib/resolveServerApiBaseUrl.ts) · [server.ts](./apps/project/src/shared/request/server.ts) | `API_BASE_URL` 스킴(`http:`/`https:`) 검증, 비신뢰 `Host`/`@`/경로 문자/임의 `x-forwarded-proto` 거부 후 서버 신뢰 호스트(`VERCEL_*`·loopback)로 fallback |
| HTTP 응답 보안 헤더 | [next.config.ts](./apps/project/next.config.ts) | `poweredByHeader: false`, `Content-Security-Policy`, `Strict-Transport-Security`(프로덕션), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` |
| API 입력·Zod 스키마·Repository | [schemas.ts](./apps/project/src/app/api/_lib/schemas.ts) · [request.ts](./apps/project/src/app/api/_lib/request.ts) · [repositories.ts](./apps/project/src/app/api/_lib/repositories.ts) | `parseValidatedBody()` + Zod 스키마로 요청 검증/오류 코드(`{ code, message }`) 단일화, `UserRepository`·`BillingRepository`·`SettingsRepository`·`AuditLogRepository`로 라우트와 저장소 분리 |
| 듀얼 Drizzle 영속성 (`node:sqlite` · PostgreSQL) | [client.ts](./apps/project/src/app/api/_db/client.ts) · [schema.sqlite.ts](./apps/project/src/app/api/_db/schema.sqlite.ts) · [schema.pg.ts](./apps/project/src/app/api/_db/schema.pg.ts) | `DATABASE_URL` 기준으로 Memory Mock ↔ `drizzle-orm/sqlite-proxy` + Node 26 내장 `node:sqlite`(`file:`) ↔ `drizzle-orm/postgres-js`(`postgres://`) 자동 분기, 멱등 부트스트랩·시드 및 `/api/health` DB `SELECT 1` readiness 검증 |
| 감사 로그 & 실시간 SSE 브로드캐스트 | [auditBus.ts](./apps/project/src/app/api/_db/auditBus.ts) · [audit-logs/route.ts](./apps/project/src/app/api/audit-logs/route.ts) · [demo/events/route.ts](./apps/project/src/app/api/demo/events/route.ts) | 모든 변경 API 성공 시 `audit_logs`에 `actor`·`actorRole`·`requestId` 영속 기록 후 `publishAuditEvent()` 발행, `/api/demo/events?mode=live`로 실시간 SSE 푸시·하트비트·연결 해제 정리 |
| CSRF & Rate Limiting | [security.ts](./apps/project/src/app/api/_lib/security.ts) | 변경 API(`POST`/`PATCH`/`DELETE`)에 `verifySameOrigin()`(`Origin`/`Referer` 검증 → `403 CSRF_ORIGIN_MISMATCH`) 및 슬라이딩 윈도우 `checkRateLimit()`(`429 RATE_LIMITED` + `Retry-After`) 강제 |
| HMAC 세션 인증 & RBAC UI/API | [auth.ts](./apps/project/src/app/api/_lib/auth.ts) · [session/route.ts](./apps/project/src/app/api/auth/session/route.ts) · [SessionSwitcher.tsx](./apps/project/src/shared/ui/session-switcher/SessionSwitcher.tsx) | HMAC-SHA256 `iat`/`exp` 서명 쿠키(`timingSafeEqual`), 프로덕션 `REQUIRE_AUTH=true` 시 `SESSION_SECRET` Fail-fast 가드, `requireRole` RBAC 가드 및 `AppNav` 페르소나 스위처 연동 |
| 요청 추적 & 구조화 JSON 로깅 | [proxy.ts](./apps/project/src/proxy.ts) · [observability.ts](./apps/project/src/app/api/_lib/observability.ts) · [server.ts](./apps/project/src/shared/request/server.ts) | `proxy.ts`에서 `x-request-id` 발급·응답 주입(SSR→BFF 전파 포함), `withApiObservability()`로 라우트별 JSON 로그(`requestId`, `method`, `route`, `status`, `durationMs`) 출력 |
| HTTP 클라이언트 예외 격리 | [HttpClient.ts](./packages/headless/src/http/HttpClient.ts) | `application/json`·`+json` 파싱 실패 시에도 raw `SyntaxError` 대신 상태 코드와 원문 본문을 포함한 `HttpError` throw |
| 테마 Zero-FOUC 동기화 | [layout.tsx](./apps/project/src/app/layout.tsx) · [AppNav.tsx](./apps/project/src/shared/ui/app-nav/AppNav.tsx) | SSR `cookies()`로 `<html data-theme>`를 최초 HTML에 주입하고 클라이언트 토글 시 쿠키와 `localStorage` 동시 갱신 |

---

## 5. 빌드·번들링 파이프라인

[turbo.json](./turbo.json)의 태스크 그래프는 하위 패키지 빌드가 선행(`"dependsOn": ["^build"]`)되도록 구성되어 있습니다.

```mermaid
flowchart LR
  HeadlessSrc["packages/headless/src/**"] -->|"tsdown (unbundle ESM + .d.mts + .d.mts.map) + publint --strict"| HeadlessDist["packages/headless/dist/**"]
  CoreSrc["packages/core/src/ui/**"] -->|"tsdown (ESM + .d.mts)"| CoreDistJS["packages/core/dist/*.mjs & .d.mts"]
  CoreCSS["packages/core/src/ui/**/*.module.css"] -->|"@tsdown/css + Lightning CSS (hashPrefix: core, minify)"| CoreDistCSS["packages/core/dist/styles.css (~54KB)"]
  CoreTokens["packages/core/src/styles/tokens.css"] -->|"tsdown hook (lightningcss bundleAsync)"| CoreDistTokens["packages/core/dist/tokens.css (~2.3KB)"]

  HeadlessDist -->|"@repo/headless/*"| CoreDistJS
  CoreDistJS -->|"publint --pack false --strict"| NextBuild["apps/project: next typegen -> next build (standalone)"]
  CoreDistCSS -->|"@repo/core/styles.css (layout.tsx)"| NextBuild
  CoreDistTokens -->|"@repo/core/tokens.css (layout.tsx)"| NextBuild
  NextBuild --> Standalone[".next/standalone (apps/project/server.js)"]
```

- **빌드 노이즈 제어**: `tsdown.config.ts`의 `inputOptions.onwarn`이 Rolldown의 `'use client'` `MODULE_LEVEL_DIRECTIVE` 경고를 필터링해 실제 번들 오류만 노출합니다.
- **CSS `@layer` & 캐스케이드 순서**: `tokens.css`는 `@layer core.tokens`, `styles.css`는 `@layer core.components`로 감싸며, [layout.tsx](./apps/project/src/app/layout.tsx)에서 `@repo/core/tokens.css` → `@repo/core/styles.css` → `@/shared/styles/theme.css`(unlayered) 순으로 1회 로드해 `!important` 없는 테마 오버라이드가 보장됩니다.

---

## 6. 품질 게이트 및 CI/CD 배포 구성도

```mermaid
flowchart LR
  Trigger["Git Push (main) / PR / workflow_dispatch"] --> J1["Job 1a: check-static"]
  Trigger --> J2["Job 1b: build-and-e2e"]
  Trigger --> J3["Job 1c: storybook-build"]

  subgraph ParallelChecks["병렬 검증 게이트 (ci.yml)"]
    direction TB
    C1["check-static: Dockerfile 동기화 · audit · check:tokens · typecheck · lint · test:coverage · test:storybook · CLI 스캐폴더"]
    C2["build-and-e2e: build · check:bundle · check:packages (attw) · Playwright E2E (테마 시각 계약 · axe WCAG AA)"]
    C3["storybook-build: @repo/headless build · build-storybook · Pages artifact"]
  end

  J1 --> Verify["Job 2: verify (Required Gate)"]
  J2 --> Verify
  J3 --> Verify
  Verify -->|"main push / dispatch 성공 시 병렬 배포"| Pages["Job 3: deploy-storybook (GitHub Pages)"]
  Verify -->|"main push / dispatch 성공 시 병렬 배포"| GHCR["Job 4: publish-docker (Trivy + GHCR + SLSA Attest)"]
  Verify -->|"main push / 주간 스케줄 / dispatch"| XBrowser["Job 5: cross-browser-e2e (WebKit · Firefox)"]
  Trigger -->|"Root Directory: apps/project (apps/project/vercel.json)"| Vercel["Vercel Production / PR Preview"]
```

- **컨테이너 런타임 ([Dockerfile](./Dockerfile) · [compose.yaml](./compose.yaml))**: `base` → `deps` → `builder` (`pnpm --filter @repo/project... build`) → `runner` (비루트 `nextjs:nodejs` UID 1001, SQLite 볼륨 `/app/data`, `HEALTHCHECK` `/api/health`)의 4단계 멀티 스테이지 빌드 + `compose.yaml` (`core_console_data` 영속 볼륨 및 `--profile postgres` 지원).
- **CI 공급망 보안 ([ci.yml](./.github/workflows/ci.yml))**: `publish-docker` 잡에서 이미지를 먼저 로컬 빌드한 뒤 `aquasecurity/trivy-action@v0.36.0`으로 취약점 스캔(GitHub Security SARIF 업로드 + 수정 가능한 `CRITICAL` 취약점 시 푸시 차단)하고, GHCR 푸시 후 `actions/attest-build-provenance@v4`로 불변 `digest` 대상 SLSA 빌드 출처 증명을 첨부.
- **토큰 SSOT · 번들 예산 · 패키지 계약 · 로컬 디자인 게이트**: [check-design-tokens.mjs](./scripts/check-design-tokens.mjs)(`DESIGN.md` ↔ `tokens.css` 1:1 정합성·hex 리터럴 금지), [check-bundle-size.mjs](./scripts/check-bundle-size.mjs)(CSS/MJS raw·gzip 예산 검사), [check-package-exports.mjs](./scripts/check-package-exports.mjs)(`@arethetypeswrong/cli` ESM/DTS 해석 및 타르볼 위생 검사), `pnpm design:detect`로 회귀를 차단.
- **시각 회귀 · 크로스 브라우저 E2E & 커버리지 임계치**: [theme-visual-contract.spec.ts](./apps/project/e2e/theme-visual-contract.spec.ts)(라이트/다크·프리셋 토큰/오버플로 불변식) 및 [visual.spec.ts](./apps/project/e2e/visual.spec.ts)(`toHaveScreenshot()`), 주간/`main` [ci.yml](./.github/workflows/ci.yml) `cross-browser-e2e`(WebKit/Firefox), 3개 워크스페이스 Vitest V8 커버리지 임계치(`pnpm test:coverage`) 적용.
- **규약 스캐폴더 & 로컬 Git 훅**: [generate.mjs](./scripts/generate.mjs)(`pnpm gen:feature` · `pnpm gen:component`)가 Vertical Slice·`exports`·CSS 토큰 규약을 준수해 보일러플레이트를 생성하고, [lefthook.yml](./lefthook.yml) `pre-commit`이 커밋 전 `check:tokens`·변경 패키지 ESLint를 실행.
- **자동 접근성(WCAG 2.1 AA) 감사**: [accessibility.spec.ts](./apps/project/e2e/accessibility.spec.ts)가 `@axe-core/playwright`로 `/users`, `/billing`, `/settings`, `/demo`의 라이트·다크 테마 위반 0건을 검증.
- **의존성 자동 관리 ([dependabot.yml](./.github/dependabot.yml))**: `github-actions` 및 `npm` 패키지 주간 업데이트 PR 생성.

---

## 7. 핵심 문서 인덱스

| 문서 | 역할 |
| :--- | :--- |
| [README.md](./README.md) | 프로젝트 개요, 라이브 URL, 실행 스크립트, 빠른 시작 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 3계층 모노레포 아키텍처, 요청/보안 흐름, 빌드·CI/CD 구성도 (현재 문서) |
| [DESIGN.md](./DESIGN.md) | 디자인 토큰·타이포·레이어·컴포넌트 규약 단일 진실 공급원(SSOT) |
| [AGENTS.md](./AGENTS.md) | 워크스페이스별 스킬 매핑, `../` 금지 규칙, PR 품질 게이트 |
| [packages/headless/CONVENTIONS.md](./packages/headless/CONVENTIONS.md) | Headless/Core 컴포넌트 파일 구조, `exports`, `asChild`, ARIA/키보드 규약 |
