# react-core-kit (`@repo/headless` · `@repo/core` · `@repo/project`)

[![CI](https://github.com/wookjjin/react-core-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/wookjjin/react-core-kit/actions/workflows/ci.yml)

Headless UI 엔진과 순수 HTTP 클라이언트를 최하위 코어(`@repo/headless`)로 분리하고, 기본 디자인 시스템(`@repo/core`)과 Next.js App Router 기반 **Core Console**(`@repo/project`)이 독립적으로 조합되는 3계층 모노레포입니다.

> 기술 아키텍처 상세 및 Mermaid 구성도는 [ARCHITECTURE.md](./ARCHITECTURE.md)를 참고하세요.

## 라이브 데모

| 대상 | 채널 | 링크 |
| :--- | :--- | :--- |
| **Core Console (`apps/project`)** | Vercel (Production & PR Preview) | https://react-core-kit.vercel.app ([/api/health](https://react-core-kit.vercel.app/api/health)) |
| **Design System (`packages/core`)** | GitHub Pages (Storybook 11) | https://wookjjin.github.io/react-core-kit/ |
| **Container Image (`Dockerfile`)** | GitHub Container Registry | [ghcr.io/wookjjin/react-core-kit](https://github.com/wookjjin/react-core-kit/pkgs/container/react-core-kit) |

## 패키지 구조

- `packages/headless` (`@repo/headless`): 스타일 0 · 도메인 0 · 프레임워크 무의존 코어 (`tsdown` ESM + `.d.ts` 사전 번들)
  - `./http`: 순수 TypeScript `HttpClient` / `HttpError` (Server & Client 공용)
  - `./ui`: 통합 진입점 (`./ui/shared`, `./ui/dialog`, `./ui/popover`, `./ui/select`, `./ui/table` 등 컴포넌트 단위 subpath export 제공)
  - 공통 UI 컴포넌트 작성 규칙은 [packages/headless/CONVENTIONS.md](./packages/headless/CONVENTIONS.md) 참고
- `packages/core` (`@repo/core`): CSS Variables(`--core-*`) + CSS Modules 기반의 제로 런타임 기본 디자인 시스템 (`tsdown` ESM + Lightning CSS 단일 번들 `./styles.css` · `./tokens.css`, `@repo/headless`만 의존)
- `packages/config-typescript`, `packages/config-eslint`: 공통 TS 설정 및 `eslint-plugin-boundaries` 경계 강제 규칙
- `apps/project` (`@repo/project`): Next.js 16 App Router (Core Console) 비즈니스 애플리케이션
  - `src/app/`: 얇은 라우팅 껍데기 (각 `features/<slice>`의 `index.ts`만 import)
  - `src/shared/`: `request/server.ts`(`server-only`), `request/client.ts`, 프로젝트 전용 디자인 시스템(`shared/ui`), 토큰 오버라이드(`shared/styles/theme.css`), 범용 유틸(`shared/lib`)
  - `src/features/*`: Strict Vertical Slice (슬라이스 간 참조 100% 금지, 폴더 삭제 시 완전 제거)

## Vertical Slice 레이어 규칙

1. **기본 패턴 (RSC 진입 + Client View)**
   - `page/*.tsx` (RSC): `service` + `shared/request/server`로 초기/보안 조회 후 `components/*`에 전달
   - `components/*` (`'use client'`): `hooks` + `@repo/core/ui` / `@/shared/ui` 조합
   - `hooks/*` (`'use client'`): `service` + `shared/request/client` 조합
   - `service/*` (순수 TS): `api` + `model` 조합 (DTO 변환, 검증, 도메인 규칙)
   - `api/*` (순수 TS): `HttpClientInterface`를 주입받는 순수 팩토리
2. **예외 패턴 (인터랙션이 무거운 화면)**
   - `page/*.client.tsx` (`'use client'`): `hooks`만 참조해 클라이언트 5단계 단방향 흐름 유지

## 주요 명령어

```bash
pnpm dev             # 개발 서버 실행 모드 선택 (로컬 앱 / 스토리북 / 동시 실행)
pnpm dev:app         # Next.js 로컬 앱만 실행 (:3000)
pnpm dev:storybook   # @repo/core Storybook 카탈로그만 실행 (:6006)
pnpm dev:all         # Next.js 로컬 앱 + Storybook 동시 실행 (:3000 & :6006)
pnpm storybook       # @repo/core Storybook 카탈로그 실행 (:6006)
pnpm build-storybook # Storybook 정적 빌드 검증
pnpm test:storybook  # Portable Stories 인터랙션 테스트 실행
pnpm lint            # ESLint + 경계 규칙(eslint-plugin-boundaries) 검증
pnpm typecheck       # 전체 패키지 TypeScript 타입 검사
pnpm test            # Vitest 단위/컴포넌트 테스트 실행
pnpm test:coverage   # Vitest V8 커버리지 리포트 및 임계치 검증
pnpm test:e2e        # @repo/project Playwright E2E & WCAG 2.1 AA 접근성 테스트
pnpm test:e2e:ui     # Playwright UI 모드 실행
pnpm test:e2e:cross-browser # WebKit/Firefox 크로스 브라우저 E2E 실행
pnpm test:visual     # Chromium 픽셀 스냅샷 회귀 테스트 (visual-chromium)
pnpm build           # 프로덕션 빌드 검증
pnpm check:tokens    # DESIGN.md <-> tokens.css SSOT 일관성 및 미정의 토큰 검사
pnpm check:bundle    # @repo/headless & @repo/core 번들 용량 예산 검증
pnpm check:packages  # @repo/headless & @repo/core 타르볼 위생 및 attw ESM/DTS 검증
pnpm design:detect   # impeccable 안티패턴 및 DESIGN.md 토큰 드리프트 스캔
pnpm gen:feature     # apps/project Vertical Slice 6계층 보일러플레이트 생성
pnpm gen:component   # packages/core Atomic 컴포넌트·스토리·테스트·exports 생성
```

## 디자인 시스템 & 스킬 워크플로우

- **단일 진실 공급원**: [DESIGN.md](./DESIGN.md) (모든 워크스페이스 UI 작업의 최우선 참조 문서)
- **Headless (`packages/headless`)**: [CONVENTIONS.md](./packages/headless/CONVENTIONS.md) + `ui-ux-pro-max`(`--domain ux`, `react-performance`) + `impeccable`(`audit`/`harden` 상태 관점) — `design-taste-frontend`(`taste-skill`) 및 스타일 도메인 제외
- **공유 UI (`packages/core`)**: `impeccable` 안티패턴·접근성·포커스 링·브레이크포인트 규칙 적용 (`design-taste-frontend` 제외)
- **앱 화면 (`apps/project`)**: 업무용 콘솔(`Operate` 모드: `impeccable` + `ui-publishing`) / 랜딩·쇼케이스(`Persuade` 모드: `design-taste-frontend` + `impeccable`) 분리 적용
- **CI/PR 품질 게이트**: `pnpm design:detect` + `impeccable` `/critique` + 데스크톱(`1280×800`)·모바일(`390×844`) 렌더링 점검

## GitHub Actions CI / CD

- 워크플로우: [.github/workflows/ci.yml](./.github/workflows/ci.yml) (`main` 브랜치 push / PR / 주간 cron / 수동 `workflow_dispatch` 대상)
- 실행 환경: `.nvmrc`(`26.14.0`) + `pnpm` 캐시 + `.turbo` 캐시
- 병렬 검증 잡(`check-static`, `build-and-e2e`, `storybook-build` → `verify` 게이트):
  - `check-static`: `Dockerfile` 버전 동기화, `pnpm audit`, `pnpm check:tokens`, `pnpm typecheck`, `pnpm lint`, `pnpm test:coverage`, `pnpm test:storybook`, `scripts/dev.mjs`·`scripts/generate.mjs` CLI 검증
  - `build-and-e2e`: `pnpm build`, `pnpm check:bundle`, `pnpm check:packages`, `pnpm test:e2e` (Playwright Chromium `1280×800` / `390×844` 기능·시각 계약·반응형 + `@axe-core/playwright` 라이트·다크 WCAG 2.1 AA 감사)
  - `storybook-build`: `pnpm build-storybook` 및 Pages 아티팩트 업로드
- 크로스 브라우저 검증(`cross-browser-e2e` Job): `verify` 통과 후 `main` push / 주간 스케줄 / `workflow_dispatch` 시 `WebKit`·`Firefox` E2E 매트릭스 실행
- 배포 항목(`deploy-storybook` Job): `verify` 통과 후 `main` push 또는 `workflow_dispatch` 시 `packages/core/storybook-static`을 GitHub Pages(`https://wookjjin.github.io/react-core-kit/`)로 자동 배포
  - 최초 1회 저장소 설정 필요: **Settings → Pages → Build and deployment → Source: GitHub Actions**
- 컨테이너 배포(`publish-docker` Job): `verify` 통과 후 `main` push 또는 `workflow_dispatch` 시 Trivy 이미지 취약점 스캔(SARIF 업로드 + 수정 가능 `CRITICAL` 차단) 후 `ghcr.io/wookjjin/react-core-kit`에 푸시하고 SLSA Build Provenance 증명을 첨부
- 웹 호스팅(Vercel): `Root Directory: apps/project`로 연결되어 `main` 프로덕션 배포 및 PR Preview 배포 자동 수행
- 보안 · BFF 계층(`apps/project`): `/users`, `/billing`, `/settings` SSR/RSC 초기 데이터 일원화, `next.config.ts` CSP/HSTS 보안 헤더, Zod 스키마 기반 API 검증(`schemas.ts`), Repository 추상화(`repositories.ts`), HMAC-SHA256 `HttpOnly` 세션 쿠키(`/api/auth/session`) 및 RBAC(`requireRole`) 적용
- 참고: `pnpm design:detect`는 로컬 전용 `.agents/` 디렉터리 바이너리를 사용하므로 `AGENTS.md` 규칙에 따라 PR 전 로컬에서 실행합니다.

## Docker 실행 (Core Console Standalone)

`apps/project`는 `output: 'standalone'`과 `GET /api/health` 헬스체크를 포함하며, 루트 [Dockerfile](./Dockerfile)의 4단계 멀티 스테이지 빌드로 비루트(`nextjs`) 최소 런타임 이미지를 생성할 수 있습니다.

```bash
docker build -t core-console .
docker run --rm -p 3001:3000 core-console
curl http://localhost:3001/api/health
```

GHCR에 푸시된 이미지를 직접 받아 실행할 수도 있습니다:

```bash
docker pull ghcr.io/wookjjin/react-core-kit:latest
docker run --rm -p 3001:3000 ghcr.io/wookjjin/react-core-kit:latest
```
