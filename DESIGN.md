---
name: Core Console
description: 팀·청구를 관리하는 B2B SaaS 관리 콘솔. 조용하고 정확한 Operate 모드 디자인 시스템.
colors:
  primary: "#2563eb"
  primary-hover: "#1d4ed8"
  primary-soft: "rgba(37, 99, 235, 0.1)"
  primary-foreground: "#ffffff"
  canvas: "#f8fafc"
  surface: "#ffffff"
  surface-hover: "#f1f5f9"
  raised: "#ffffff"
  border: "#e2e8f0"
  border-subtle: "#f1f5f9"
  text-strong: "#0f172a"
  text: "#0f172a"
  text-muted: "#64748b"
  text-faint: "#94a3b8"
  icon: "#475569"
  danger: "#dc2626"
  danger-hover: "#b91c1c"
  danger-bg: "#fee2e2"
  danger-text: "#991b1b"
  info-bg: "#dbeafe"
  info-text: "#1e40af"
  success-bg: "#dcfce7"
  success-text: "#166534"
  warning-bg: "#fef9c3"
  warning-text: "#854d0e"
  overlay: "rgba(15, 23, 42, 0.45)"
  scroll-shadow: "rgba(15, 23, 42, 0.1)"
typography:
  display:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.25
  heading:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.3
  caption:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "12px"
  pill: "9999px"
spacing:
  "2xs": "2px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "6px 14px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: "34px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.sm}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: "34px"
    padding: "6px 12px"
  dialog:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.lg}"
  popover-content:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.md}"
    padding: "4px"
---

# Design System: Core Console

> **단일 진실 공급원(SSOT) 규칙**
> - 이 문서는 모노레포 전체 UI 작업의 **최우선 컨텍스트**다. 모든 워크스페이스(`packages/*`, `apps/*`)에서 UI를 만들거나 고치기 전에 먼저 읽는다.
> - **실제 값의 원본은 [`packages/core/src/styles/tokens.css`](packages/core/src/styles/tokens.css)** 이다. 이 문서의 frontmatter는 그 값을 기계가 읽을 수 있게 옮겨 둔 사본이다. 토큰을 바꿀 때는 `tokens.css` → 이 문서 순서로 **같은 PR 안에서** 함께 갱신한다.
> - 코드에서는 hex 값을 쓰지 않고 반드시 `var(--core-*)` / `var(--project-*)` 토큰을 참조한다.
> - 초기 방향은 `ui-ux-pro-max`의 `--design-system` 추천(B2B SaaS 관리 대시보드 → App Shell + Flat Design, Trust Blue `#2563EB`)으로 검증했으며, 기존 토큰과 일치한다.

## Overview

**Creative North Star: "The Quiet Ledger"**

Core Console은 매일 반복해서 쓰는 업무 도구다(impeccable 기준 **Operate 모드**). 사용자가 원하는 건 멤버 권한을 바꾸고 청구 내역을 확인하는 일을 빠르고 틀림없이 끝내는 것이다. 그래서 표현보다 스캔 속도, 일관성, 키보드 조작이 우선이다. 브랜드는 큰 장식이 아니라 정확한 정렬, 숫자 표기, 포커스 링 같은 작은 디테일에서 드러난다.

밀도는 중간 정도로 유지한다. 컨트롤 높이 34px, 테이블 행 높이 44px, 13px 본문 기준이다. 표면은 평평하게 두고 깊이는 테두리와 톤 차이로 만든다. 그림자는 화면 위에 떠야 하는 레이어(Popover, Select 목록, Dialog)에만 쓴다.

**Key Characteristics:**
- 액센트 색은 하나(`primary`)만 쓰고, 화면에서 차지하는 면적을 작게 유지한다.
- Flat 표면 + 1px 테두리 구조. 상자 안에 상자를 겹치지 않는다(Box-in-Box 금지).
- 숫자·날짜는 `tabular-nums`로 정렬한다.
- 라이트 기본, 다크(`:root[data-theme='dark']`)는 토큰 전환만으로 지원한다.

## Colors

차분한 Slate 계열 중립색 위에 Trust Blue 액센트 하나를 얹은 팔레트다.

### Primary
- **Trust Blue** (`#2563eb`, `--core-primary`): 주요 CTA(멤버 초대, 저장), 선택 상태, 포커스 링, 체크된 Checkbox/Switch. hover는 `#1d4ed8`, 옅은 강조 배경은 `--core-primary-soft`.

### Neutral
- **Slate Canvas** (`#f8fafc`, `--core-canvas`): 페이지 배경.
- **Paper Surface** (`#ffffff`, `--core-surface` / `--core-raised`): 패널, 입력, 떠 있는 레이어.
- **Mist Hover** (`#f1f5f9`, `--core-surface-hover`): hover 배경, 열린 트리거 배경.
- **Hairline** (`#e2e8f0`, `--core-border`) / **Faint Hairline** (`#f1f5f9`, `--core-border-subtle`): 컨트롤 테두리 / 섹션 구분선.
- **Ink** (`#0f172a`, `--core-text-strong`, `--core-text`): 본문·제목.
- **Slate Muted** (`#64748b`, `--core-text-muted`): 설명, 보조 텍스트. **Slate Faint** (`#94a3b8`, `--core-text-faint`): placeholder 전용(본문에 쓰지 않음, 대비 부족).

### Status
- **Danger** (`#dc2626` / bg `#fee2e2` / text `#991b1b`): 파괴적 액션, 검증 에러, 정지 상태.
- **Info** (bg `#dbeafe` / text `#1e40af`), **Success** (bg `#dcfce7` / text `#166534`), **Warning** (bg `#fef9c3` / text `#854d0e`): Alert, Toast, Badge 상태 표기.

### Named Rules
**The One Voice Rule.** 한 화면의 채색 액센트는 `primary` 하나다. 오렌지 CTA처럼 두 번째 액센트를 추가하지 않는다(ui-ux-pro-max가 제안한 `#EA580C` Accent는 의도적으로 채택하지 않음).

**The No Raw Hex Rule.** `*.module.css`와 TSX에 hex/rgb 값을 직접 쓰지 않는다. 새 색이 필요하면 `tokens.css`에 시맨틱 토큰을 먼저 추가한다.

**The Color Is Not Alone Rule.** 상태는 색만으로 전달하지 않는다. Badge 라벨, 에러 문구, `aria-invalid`를 함께 쓴다.

## Typography

**Body Font:** 시스템 sans 스택(`--core-font-sans`) · **Mono:** `--core-font-mono`

**Character:** OS 기본 서체를 그대로 써서 웹폰트 로딩 비용과 FOUT가 없다. 업무 도구에 맞는 중립적이고 익숙한 인상을 준다.

### Hierarchy
- **Display** (700, 24px, 1.25): 데모 쇼케이스 히어로 제목.
- **Heading** (700, 20px, 1.3): 모바일 히어로 제목.
- **Title** (700, 16px, 1.3): Dialog 제목, 패널 제목.
- **Body** (400–500, 13px, 1.4): 테이블 셀, 입력값, 버튼 라벨.
- **Label** (600, 12.5px, 1.3): Field 라벨.
- **Caption** (400, 12px, 1.4): 설명, 에러 메시지, 이메일 같은 보조 줄.

### Named Rules
**The Sentence Case Rule.** 테이블 헤더와 버튼에 `text-transform: uppercase`를 쓰지 않는다.

**The Tabular Rule.** 금액·날짜 컬럼은 `font-variant-numeric: tabular-nums; white-space: nowrap;`.

## Layout

- **App Shell 패턴:** 상단 `AppNav` + 본문 `ProjectPanel`(헤더 actions + 본문). 테이블은 `ProjectPanel bleed` + `Table borderless`로 가장자리까지 채운다.
- **간격 리듬:** 2 / 4 / 8 / 12 / 16 / 20px. 폼 필드 사이 14px, 라벨과 컨트롤 사이 6px, 2줄 셀 스택 2px.
- **브레이크포인트 (검증 뷰포트):** 모바일 `390px`(최소 `375px`), 태블릿 `768px`, 데스크톱 `1280px`, 와이드 `1440px`. 현재 코드의 미디어 쿼리는 `max-width: 480px` 하나뿐이다. 새 반응형 규칙도 이 축을 따른다.
- **가로 넘침 금지:** 페이지 전체에 가로 스크롤이 생기면 안 된다. 넓은 테이블만 자체 래퍼 안에서 가로 스크롤하고, 스크롤 그림자 힌트를 보여 준다.
- **오버레이 클램핑:** Portal 레이어는 `[8, innerWidth - width - 8]` 범위로 좌표를 고정한다.

## Elevation & Depth

평평한 시스템이다. 기본 표면에는 그림자를 쓰지 않고, 깊이는 `canvas → surface` 톤 차이와 1px 테두리로 표현한다.

### Shadow Vocabulary
- **sm** (`--core-shadow-sm`): Switch thumb 같은 작은 돌출 요소.
- **md** (`--core-shadow-md`): 예약(현재 사용처 최소화).
- **float** (`--core-shadow-float`): Popover, Select 목록, Dialog.
- **scroll** (`--core-scroll-shadow`): 넓은 테이블 가로 스크롤 가장자리 힌트.

### Layering
- `Dialog` / `Drawer` / `CommandPalette` overlay & content: `z-index: 60` (`--core-overlay` 백드롭)
- `AlertDialog` overlay & content: `z-index: 65` (`Drawer`/`Dialog` 내부에서 열린 파괴적 확인 다이얼로그가 위로 오도록)
- `Select` / `Combobox` / `DatePicker` / `Popover` / `DropdownMenu` content: `z-index: 70` (Dialog/Drawer 안에 중첩된 목록이 위로 오도록)
- `Tooltip` content: `z-index: 75`
- `Toast` viewport: `z-index: 80` (`Dialog/Drawer 60 < AlertDialog 65 < Select/Combobox/DatePicker/Popover/DropdownMenu 70 < Tooltip 75 < Toast 80`)

## Shapes

- 반경: `xs 4px`(Checkbox), `sm 6px`(버튼·입력·목록 아이템), `md 10px`(Popover/Select 목록), `lg 12px`(Dialog, 패널), `pill`(Switch, Pill Select).
- **중첩 라운드 공식:** `outer radius = inner radius + padding` (예: `.content` 10px / padding 4px → `.item` 6px).
- 아이콘: `viewBox="0 0 16 16"` 기반 14×14 단일 스트로크 SVG, `flex: none`. 유니코드 기호(`▾ ▲ ✓`)나 이모지를 아이콘으로 쓰지 않는다.

## Components

공유 컴포넌트는 `@repo/core/ui`(스타일)와 `@repo/headless/ui`(상태·ARIA)에 있다. 화면에서 직접 만들기 전에 이 목록을 먼저 확인한다.

- **Button** (`primary` / `secondary` / `ghost` / `danger`, `sm 28px` / `md 34px`): `loading` 상태에서는 비활성화 + `aria-busy` + 스피너.
- **Field + Input / Textarea / Select**: `Field`가 `label[for]`, `aria-describedby`(설명 + 에러), `aria-invalid`, `aria-required`를 자동으로 연결한다. 에러는 `role="alert"`.
- **Checkbox / Switch**: `<button role="checkbox|switch">` + 형제 `<label htmlFor>`. Checkbox는 `indeterminate`(`aria-checked="mixed"`)를 지원한다.
- **Dialog**: 포커스 트랩, 닫은 뒤 포커스 복원, `Escape`·바깥 클릭 닫힘, 중첩 레이어는 맨 위 레이어부터 닫힌다.
- **Select / Popover**: Portal + `position="popper"` + 뷰포트 클램핑.
- **Table**: 정렬(`aria-sort`, `data-sort`, 제어/비제어), 다중 행 선택(`selectable`, `Shift` 범위 선택, `data-selected`), 컬럼 가시성(`hiddenColumnIds`), opt-in 가상 스크롤(`virtualized`, sticky 헤더), `numeric` 컬럼, 가로 스크롤 그림자.
- **Badge**: 상태 라벨(`neutral` / `success` / `warning` / `danger`), RSC 호환.
- **Alert**: 인라인·플러시 상태 배너(`info` / `success` / `warning` / `danger`), 아이콘 + `role="alert" | "status"`, RSC 호환.
- **Tabs**: Roving focus·화살표 키보드 내비게이션 지원 탭 전환(`underline` / `pill`), `flush`·모바일 가로 스크롤 허용.
- **Toast**: 비차단 알림 스택(`info` / `success` / `warning` / `danger`, 최대 3개, 호버 시 일시 정지, `Escape` 닫힘).
- **DropdownMenu**: 테이블 행·툴바 액션 메뉴 (`Portal`, 화살표 키보드 내비게이션, `separatorBefore`, `danger` 항목).
- **Tooltip**: 지연 호버 및 포커스 보조 설명 (`aria-describedby`, `Escape` 닫힘, 뷰포트 클램핑).
- **RadioGroup**: WAI-ARIA 방향키 선택 및 Roving focus 지원 단일 선택 그룹 (`Field` 컨텍스트 연동).
- **Skeleton**: 로딩 자리표시자(`text` / `rect` / `circle`, `lines` 스택, `prefers-reduced-motion` 대응, RSC 호환).
- **EmptyState**: 빈 목록·검색 결과 없음 안내(아이콘 + 제목 + 설명 + 선택적 액션 슬롯, `compact` 모드, RSC 호환).
- **Pagination**: 말줄임(`…`) 계산·이전/다음 이동·요약 문구·`flush` 푸터 정렬(`tabular-nums`).
- **AlertDialog**: `role="alertdialog"`, 바깥 클릭 닫힘 기본 차단(`closeOnOutsideClick=false`), `Cancel` 버튼 초기 포커스, 파괴적 액션 확인(`danger` / `primary`).
- **Drawer**: 좌/우/상/하 슬라이드 상세 패널(`side`, `sm`/`md`/`lg`), `Portal` + `useFocusTrap` + `useDismissableLayer` 재사용.
- **SearchInput**: `SearchIcon` + 입력 초기화(`×`) 버튼 + `Escape` 클리어 내장 검색 입력.
- **Combobox**: `role="combobox"` 검색 필터링·단일/다중 선택(`multiple`)·키보드 내비게이션(`↑`/`↓`/`Home`/`End`/`Enter`/`Escape`), `Field` 연동.
- **Avatar**: 프로필 이미지(`img`) + 로드 실패/미지정 시 이니셜 폴백, `xs`/`sm`/`md`/`lg`, `pill` 반경.
- **Breadcrumb**: 순수 RSC 내비게이션(`nav > ol > li`), `aria-current="page"`, `/` 구분자.
- **Accordion**: `single` / `multiple` 접기·펼치기, `ArrowUp`/`ArrowDown`/`Home`/`End` 키보드 내비게이션, `bordered`/`flush` 변형.
- **DatePicker / DateRangePicker**: `Popover` 기반 7×6 키보드 캘린더 그리드(`YYYY-MM-DD`), 단일 날짜·범위 선택, `DateRangePicker` 빠른 기간 `presets` 단축 선택, `Field` 연동.
- **Tag**: 제거 가능한(`×`) 활성 필터 칩(`neutral` / `primary` / `success` / `warning` / `danger`, `sm` / `md`).
- **Progress**: `role="progressbar"` 사용률 바(`primary` / `success` / `warning` / `danger`, `indeterminate`, `tabular-nums`, 순수 RSC).
- **Spinner**: `role="status"` 인라인 로딩 스피너(`sm` / `md` / `lg`, `prefers-reduced-motion` 대응, 순수 RSC).
- **Separator**: `role="separator"` / `decorative` 수평·수직 구분선(선택적 라벨, 순수 RSC).
- **CommandPalette**: `Dialog` + `role="combobox"` 기반 전역 빠른 검색·이동(`⌘K` / `Ctrl+K`), 그룹 필터링, `↑`/`↓`/`Home`/`End`/`Enter`/`Escape` 내비게이션.
- **FileUpload**: 드래그 앤 드롭(`data-dragging`), `accept`·`maxSize`·`maxFiles` 검증 및 거부 사유, `Field` 연동.
- **Slider**: `role="slider"`, 포인터 드래그 + 방향키/`PageUp`/`PageDown`/`Home`/`End` 수치 범위 조절, `Field` 연동.
- **Stepper**: 순수 RSC 다단계 진행 표시(`<ol> > <li>`, `aria-current="step"`, 수평/수직).
- **CopyButton**: 클립보드 복사 + `CheckIcon`·`Tooltip` 피드백(`ghost`/`secondary`, `sm`/`md`).

### 상태 계약 (CSS 선택자)
`[data-state='open'|'closed'|'checked'|'unchecked'|'indeterminate']`, `[data-selected]`, `[data-highlighted]`, `[data-disabled]`, `[data-invalid]`. 불리언 속성은 값 없이 존재 여부로만 판단한다(`[data-selected="true"]` 금지).

## Do's and Don'ts

**Do**
- 모든 인터랙티브 요소에 `:focus-visible` 링을 준다(`outline: 2px solid var(--core-primary); outline-offset: 2px;`, 에러 상태는 `--core-danger`).
- 클릭 가능한 요소는 `<button type="button">` / `<a>` 시맨틱 태그를 쓴다.
- 아이콘만 있는 버튼에는 `aria-label`을 단다.
- 트랜지션은 150ms 안팎으로 짧게 쓰고, `prefers-reduced-motion: reduce`에서는 움직임을 끈다.
- 390px와 1280px 두 뷰포트에서 렌더링을 확인한다.

**Don't**
- `outline: none`으로 포커스 링을 지우지 않는다.
- hex 값, 인라인 시각 스타일(`style={{ color: ... }}`), `!important`를 쓰지 않는다. 인라인 스타일은 Portal 좌표와 CSS 변수 전달에만 허용한다.
- 두 번째 액센트 색, 그라디언트 배경, 장식용 그림자를 넣지 않는다.
- `ProjectPanel` 안의 `Table`에 테두리를 하나 더 두르지 않는다(`bleed` + `borderless`).
- 슬라이스 전용 스타일을 `shared/styles`나 `features/*/page/`에 두지 않는다.
