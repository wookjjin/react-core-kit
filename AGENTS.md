# Monorepo Agent Guidelines (`react-core-kit`)

모든 워크스페이스(`packages/*`, `apps/*`)에서 UI·프론트엔드 작업을 수행할 때 아래 규칙과 스킬 워크플로우를 최우선으로 따른다.

## 1. 단일 진실 공급원 (Root SSOT: `DESIGN.md`)
- 모든 UI 작업 시작 전에 루트의 [DESIGN.md](./DESIGN.md)를 **최우선 컨텍스트**로 읽는다.
- 색상·타이포·반경·밀도·그림자 토큰의 실제 CSS 정의는 [packages/core/src/styles/tokens.css](./packages/core/src/styles/tokens.css)이며, 토큰 변경 시 `tokens.css`와 `DESIGN.md`를 같은 작업에서 함께 갱신한다.
- 코드(`.module.css`, `.tsx`)에 hex/rgb 색상값을 직접 쓰지 않고 `var(--core-*)` / `var(--project-*)` 토큰만 참조한다.

## 2. 패키지별 역할 및 스킬 매핑
- **Headless UI 엔진 (`packages/headless`)**:
  - [packages/headless/CONVENTIONS.md](./packages/headless/CONVENTIONS.md)를 기준으로 상태·키보드·ARIA 계약을 설계한다.
  - 행동적 UX Slop(호버 전용 인터랙션, 포커스 소실, 중첩 레이어 충돌, 번들 비대화) 방지를 위해 **`ui-ux-pro-max`의 `--domain ux`·`react-performance` 항목**과 **`impeccable`의 `audit`/`harden`(상태·엣지 케이스)** 관점만 선별 참조한다.
  - **`design-taste-frontend` (`taste-skill`)과 `ui-ux-pro-max`의 스타일·색상·타이포 도메인은 사용하지 않는다.**
- **공유 디자인 시스템 (`packages/core`)**:
  - [DESIGN.md](./DESIGN.md)를 기준으로 **`impeccable`**(`reference/craft-floor.md`, `detect`)과 **`ui-publishing`**을 엄격히 적용한다.
  - 대비(4.5:1+), `:focus-visible` 포커스 링, 반응형 브레이크포인트(`390px`/`768px`/`1280px`/`1440px`), `prefers-reduced-motion`을 만족하는 원자(Atomic) 컴포넌트를 구축한다. **`design-taste-frontend` (`taste-skill`)은 사용하지 않는다.**
- **비즈니스 앱 — 업무용 콘솔·대시보드 (`apps/project`, Operate 모드: `/users`, `/billing` 등)**:
  - **`impeccable` (`Operate` 모드, `/critique`)** + **`ui-ux-pro-max` (`--domain ux`)** + **`ui-publishing`**을 적용해 스캔 속도·정보 위계·로딩/에러/빈 상태 완성도를 다듬는다(랜딩용 `design-taste-frontend` 과적용 금지).
- **비즈니스 앱 — 랜딩·마케팅·제품 쇼케이스 (`apps/project`, Persuade/Experience 모드: `/demo`, 외부 공개 페이지)**:
  - **`design-taste-frontend` (`taste-skill`)** + **`impeccable` (`Persuade` 모드, `/critique`)** + **`ui-publishing`**을 활성화해 시각적 위계, 여백 비율, 타이포 리듬, 카피 밀도, 연출 모먼트를 설계한다.
  - 신규 화면 방향이나 토큰 확장이 필요할 때는 **`ui-ux-pro-max`**(`scripts/search.py --design-system`)로 근거를 검증한 뒤 `DESIGN.md`에 반영한다.

## 3. Import 경로 별칭 컨벤션 (No `../` Rule)
- 모든 워크스페이스에서 상위 상대 경로(`../`) import를 금지하며 ESLint `no-restricted-imports`로 강제한다.
- **`apps/project`**: `@/*` → `./src/*` (`@/shared/*`, `@/features/{domain}/*` 사용, 타 패키지의 `@core/*`·`@headless/*` 직접 참조 금지)
- **`packages/core`**: `@core/*` → `./src/*` (`@core/ui/*`, `@core/_icons/*` 사용, `@headless/*` 직접 참조 금지)
- **`packages/headless`**: `@headless/*` → `./src/*` (`@headless/ui/*`, `@headless/http/*` 사용)
- **같은 폴더 내부 파일**(`Button.module.css`, `./useSelect`, `./user.service`)만 `./` 상대 경로를 사용한다.

## 4. CI/PR 단계의 시각적 회귀 및 품질 게이트
기능 구현을 마치면 머지/완료 전에 아래 게이트를 순서대로 통과해야 한다.
1. 정적·단위·빌드 검증: `pnpm turbo typecheck lint test build --force`
2. 안티패턴·토큰 드리프트 스캔: `pnpm design:detect` (`.agents/skills/impeccable/scripts/impeccable detect`)
3. `impeccable` **`/critique`** 리뷰 및 라이브 브라우저 뷰포트 점검:
   - 데스크톱(`1280×800`)과 모바일(`390×844`)에서 가로 넘침, 오버레이/드롭다운 클램핑, 포커스 링, 텍스트 잘림이 없는지 확인한다.
