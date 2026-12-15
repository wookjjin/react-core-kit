# Headless & Core UI 공통 컴포넌트 컨벤션

`@repo/headless`와 `@repo/core`에 공통 UI 컴포넌트를 추가·유지보수할 때 따라야 하는 표준 규칙입니다.

---

## 1. 폴더 및 파일 구조 (컴포넌트 응집형)

### `@repo/headless/src/ui/`
모든 파일은 **스타일 0 · 도메인 0 · 프레임워크 무의존**을 유지하며, 컴포넌트 단위로 훅·프리미티브·타입·테스트를 한 폴더에 응집시킵니다.

```text
packages/headless/src/ui/
├── index.ts                       # 통합 배럴 (@repo/headless/ui)
├── shared/                        # 컴포넌트 공통 프리미티브 & 접근성 훅 (@repo/headless/ui/shared)
│   ├── Slot.tsx                   # asChild prop 병합
│   ├── Portal.tsx                 # SSR hydration 안전 createPortal
│   ├── composeRefs.ts             # 다중 ref 병합
│   ├── composeEventHandlers.ts    # defaultPrevented 존중 이벤트 합성
│   ├── createStrictContext.tsx    # Provider 외부 사용 시 명시적 에러 발생
│   ├── useControllableState.ts    # 제어/비제어 통합 상태
│   ├── useDismissableLayer.ts     # 외부 클릭 & Escape 닫힘
│   ├── useFloatingPosition.ts     # 뷰포트 클램핑·플립·ResizeObserver 위치 동기화
│   ├── useFocusTrap.ts            # Tab / Shift+Tab 포커스 트랩 & 포커스 복원
│   ├── useVirtualList.ts          # O(1) 고정 높이 윈도윙 & scrollToIndex
│   ├── shared.test.tsx
│   └── index.ts
└── components/
    └── <component-kebab-case>/    # 예: select, table, dialog, tabs
        ├── <component>.types.ts   # 공개 Props / Option / Return 타입
        ├── use<Component>.ts      # Prop-getter & 상태/키보드/ARIA 훅
        ├── <Component>.tsx        # Unstyled Compound Primitive (Slot/Portal 조합)
        ├── <Component>.test.tsx   # Vitest + Testing Library 단위/접근성 테스트
        └── index.ts               # 해당 컴포넌트의 유일한 공개 진입점
```

### `@repo/core/src/ui/`
`@repo/headless/ui/<component>`를 감싸 CSS Variables(`--core-*`) + CSS Modules로 기본 디자인 시스템을 제공합니다.

```text
packages/core/src/ui/
├── index.ts
└── <component-kebab-case>/        # 예: badge, select, table
    ├── <Component>.tsx
    ├── <Component>.module.css
    ├── <Component>.test.tsx
    └── index.ts
```

---

## 2. 패키지 `exports` 및 경로 별칭(`@headless/*`) · Subpath Import 규칙

- 패키지 내부 상위 폴더 참조에는 `../` 상대 경로 대신 `@headless/*` 별칭(`@headless/ui/shared/*`, `@headless/ui/components/*`, `@headless/http/*`)만 사용한다. 같은 폴더 내부 파일만 `./`를 허용한다.
- 외부 소비자의 내부 경로(`@repo/headless/src/*`, `@repo/core/src/*`, `@headless/*`, `@core/*`) 직접 import는 ESLint(`no-restricted-imports`)로 금지합니다.
- 새 컴포넌트를 추가할 때는 반드시 `tsdown` 빌드 산출물(`./dist/*`) 기준으로 `package.json`의 `exports`에 subpath를 등록합니다.
  - `@repo/headless`: `"./ui/<name>": { "types": "./dist/ui/components/<name>/index.d.mts", "default": "./dist/ui/components/<name>/index.mjs" }`
  - `@repo/core`: `"./ui/<name>": { "types": "./dist/<name>/index.d.mts", "default": "./dist/<name>/index.mjs" }` (전역 토큰·스타일 엔트리는 `"./tokens.css": "./dist/tokens.css"`, `"./styles.css": "./dist/styles.css"`)
- `@repo/core/ui`는 `@repo/headless/ui*`만 참조할 수 있으며, `@repo/headless/http` 및 `@headless/*` 직접 import는 금지됩니다.
- `@repo/headless/ui/shared`는 `@headless/ui/components/*`를 참조할 수 없으며, `@repo/headless/ui` 전체는 `.css` import 및 `@headless/http/*` 참조가 금지됩니다.

---

## 3. Prop 네이밍 컨벤션 (Controlled / Uncontrolled)

모든 상태성 컴포넌트·훅은 `useControllableState`를 통해 **제어/비제어 양쪽을 동일하게 지원**하며, 아래 네이밍을 따릅니다.

| 상태 성격 | Controlled | Uncontrolled 초기값 | 변경 콜백 |
| :--- | :--- | :--- | :--- |
| 열림/닫힘 (Select, Dialog, Popover 등) | `open` | `defaultOpen` | `onOpenChange` |
| 단일 값 선택 (Select, Tabs, RadioGroup 등) | `value` | `defaultValue` | `onValueChange` |
| 불리언 토글 (Checkbox, Switch 등) | `checked` | `defaultChecked` | `onCheckedChange` |

---

## 4. `data-*` 스타일링 계약

Headless 컴포넌트는 클래스나 스타일을 직접 주입하지 않고, `@repo/core`나 앱(`apps/project/src/shared/ui`)이 CSS 선택자(`[data-*]`)로 스타일링할 수 있도록 일관된 속성을 노출합니다.

- `data-state`: `'open' | 'closed'` 또는 `'active' | 'inactive'` / `'checked' | 'unchecked'`
- `data-disabled`: 비활성 시 빈 문자열 `""`, 활성 시 `undefined`
- `data-selected`: 선택된 항목에 `""` (미선택 시 `undefined`)
- `data-highlighted`: 키보드/포인터로 강조된 항목에 `""`
- `data-orientation`: `'horizontal' | 'vertical'` (방향성이 있는 Tabs, Slider 등)
- `data-sort`: `'asc' | 'desc' | 'none'` (정렬 가능한 Table 헤더)
- `@repo/core` CSS 격리: `tsdown` 빌드 시 `tokens.css`는 `@layer core.tokens`, `styles.css`는 `@layer core.components`로 캡슐화하여 소비자 앱(Tailwind 등)의 unlayered CSS가 `!important` 없이 우선 적용되도록 보장합니다.

---

## 5. 합성(Composition) 및 Context 규칙

1. **`asChild` 지원**: 트리거·아이템·컨테이너 프리미티브는 `asChild?: boolean`을 받고, 활성화 시 `Slot`을 통해 자식 엘리먼트에 `className`, `style`, 이벤트, `ref`를 안전하게 병합합니다.
2. **이벤트 합성**: 내부 이벤트 핸들러(`onClick`, `onKeyDown`, `onMouseEnter` 등)는 반드시 `composeEventHandlers(userProps.onX, ourHandler)`로 연결해 소비자가 `event.preventDefault()`를 호출하면 내부 동작을 중단할 수 있게 합니다.
3. **Strict Context**: Compound 컴포넌트 간 상태 공유는 `createStrictContext('<Component>.Root')`를 사용해 루트 외부 사용 시 명확한 에러를 발생시킵니다.
4. **오버레이 프리미티브**: 외부 클릭/`Escape` 닫힘은 `useDismissableLayer`, 포커스 가둠/복원은 `useFocusTrap`, 고정 좌표 클램핑·플립·`ResizeObserver` 추적은 `useFloatingPosition`, 포탈 렌더링은 `Portal`을 재사용합니다.

---

## 6. `'use client'` & RSC 경계 규칙

- `@repo/headless/src/ui/**`의 모든 파일(배럴 `index.ts` 포함) 최상단에는 `'use client';`를 선언합니다.
- `@repo/headless/src/http/**`에는 `'use client';` 및 React/Next import를 절대 넣지 않습니다.
- `@repo/core/src/ui/`는 훅/상태가 없는 순수 마크업 컴포넌트(예: `Badge`)에는 `'use client'`를 생략해 RSC 호환성을 유지하고, 상태·인터랙션이 있는 컴포넌트(`Select`, `Table`)에만 선언합니다. 통합 배럴(`src/ui/index.ts`)에는 `'use client'`를 두지 않습니다.

---

## 7. 신규 컴포넌트 추가 체크리스트 (Dialog, Tabs, Checkbox 등)

1. `packages/headless/src/ui/components/<name>/` 폴더 생성 (`<name>.types.ts`, `use<Name>.ts`, `<Name>.tsx`, `<Name>.test.tsx`, `index.ts`).
2. `packages/headless/package.json` `exports`에 `"./ui/<name>"` 추가 및 `src/ui/index.ts` 재노출.
3. WAI-ARIA 역할/속성(`role`, `aria-expanded`, `aria-controls`, `aria-selected`, `aria-sort` 등)과 키보드 인터랙션(화살표/Home/End/Enter/Space/Escape/Tab) 구현.
4. Testing Library + `userEvent`로 제어/비제어, 키보드 내비게이션, `asChild`, `data-*`, Strict Context 에러 테스트 작성.
5. 필요 시 `packages/core/src/ui/<name>/`에 CSS Modules 스타일 래퍼, 테스트, `exports` 추가 후 `pnpm turbo typecheck lint test build --force`로 검증.
