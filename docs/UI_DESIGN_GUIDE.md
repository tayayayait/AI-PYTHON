# UI Design Tokens & Component Guide

이 문서는 `components/ui.tsx`에 정의된 기본 UI 컴포넌트를 기준으로, 프로젝트 전반에서 일관된 UI를 구현하기 위한 디자인 토큰과 사용 규칙을 정리합니다.
소스 오브 트루스는 `index.html`의 Tailwind 설정과 `components/ui.tsx`입니다.

## 1) Design Tokens

### 1.1 Color
- brand.primary: `#1F4B99` (주요 버튼, 링크, 강조)
- brand.primaryHover: `#1A3F82` (hover 상태)
- brand.accent: `#0EA5A4` (보조 강조, 아이콘)
- neutral.bg: `#F6F7F9` (페이지 배경)
- neutral.surface: `#FFFFFF` (카드/모달 배경)
- neutral.border: `#E5E7EB` (기본 테두리)
- neutral.textStrong: `#111827` (제목/강조 텍스트)
- neutral.text: `#374151` (본문 텍스트)
- neutral.textMuted: `#6B7280` (보조 텍스트)
- status.success: `#16A34A`
- status.info: `#2563EB`
- status.warning: `#F59E0B`
- status.danger: `#DC2626`
- status.pending: `#9CA3AF`

사용 규칙
- Status 색상은 의미 전달용으로만 사용하고, 동일 의미는 동일 색상을 유지합니다.
- 텍스트 대비는 WCAG AA 기준(일반 텍스트 4.5:1)을 유지합니다.

### 1.2 Typography
- H1: 24px / 32px, 700
- H2: 20px / 28px, 700
- H3: 16px / 24px, 700
- Body: 14px / 20px, 400
- Caption: 12px / 16px, 400
- Font: `Inter`, `Noto Sans KR`

사용 규칙
- 카드 제목은 H3, 섹션 헤더는 H1/H2로 제한.
- 숫자 KPI는 굵기 700, Body 14 대신 20~24 범위를 사용.

### 1.3 Spacing
- 기본 스케일: 4 / 8 / 12 / 16 / 24 / 32 / 40 / 48
- 컴포넌트 내부 패딩: 12~16
- 섹션 간격: 24

### 1.4 Radius
- 입력/버튼: 6px
- 카드/모달: 8px
- Pill/Badge: 999px

### 1.5 Shadow
- card: `0 1px 2px rgba(0,0,0,0.06)`
- modal: `0 12px 24px rgba(0,0,0,0.16)`

### 1.6 Motion
- fast 120ms, normal 200ms, slow 280ms
- focus ring: 2px + offset 2px (brand.primary)

### 1.7 Layout Constants
- Sidebar width: 240px(확장) / 64px(축소)
- Header height: 64px(관리자) / 56px(고객)
- Button height: 40px (small 32px)
- Input height: 40px
- Modal max width: 520px, mobile width 92%
- Toast position: top-right, gap 12px

## 2) Base Components (components/ui.tsx)

### 2.1 Button
Variants
- `primary`: brand.primary 배경 + white 텍스트
- `secondary`: white 배경 + neutral.border
- `danger`: status.danger 배경
- `ghost`: 투명 배경

규칙
- 기본 높이 40, 인라인 작은 액션은 32 사용.
- `isLoading`일 때 spinner 표시, 클릭 불가.
- 아이콘은 텍스트 왼쪽, 16px 이하.
- `size`: `sm | md | lg`
- `fullWidth`: 전체 너비 버튼
- `iconOnly`: 아이콘 전용(텍스트 숨김)

예시
```tsx
<Button variant="primary" size="md">저장</Button>
<Button variant="secondary" size="sm" icon={<Download />}>다운로드</Button>
<Button variant="danger" isLoading>삭제</Button>
<Button iconOnly icon={<Plus />} aria-label="추가" />
```

### 2.2 Input
- Label은 14px, 입력은 14px
- `error`가 있으면 border `status.danger` + 12px 보조 문구
- placeholder는 `neutral.textMuted`
- `size`: `sm | md | lg`
- `helperText`: 에러가 없을 때 보조 설명 표시
- `requiredIndicator`: 라벨 옆 `*` 표시

예시
```tsx
<Input label="신청자명" placeholder="예: 홍길동" requiredIndicator />
<Input label="이메일" error="유효한 이메일을 입력하세요" />
<Input label="케이스 ID" helperText="자동 생성됩니다." size="sm" />
```

### 2.3 TextArea
- 기본 높이 4줄, padding 12px
- readOnly일 때 `bg-neutral-bg`
- `size`: `sm | md | lg`
- `helperText`: 에러가 없을 때 보조 설명 표시
- `requiredIndicator`: 라벨 옆 `*` 표시

예시
```tsx
<TextArea label="케이스 요약" rows={4} requiredIndicator />
```

### 2.4 Card
- 기본 배경 white, border `neutral.border`, shadow card
- title/actions 제공 시 헤더 영역 표시
- 헤더 배경 `neutral.bg`

예시
```tsx
<Card title="AI 요약" actions={<Badge variant="info">AI 생성</Badge>}>
  ...
</Card>
```

### 2.5 Badge
Variants
- `success`, `info`, `warning`, `danger`, `pending`
- `showIcon`은 상태를 강조해야 하는 경우에만 사용
- `appearance`: `soft | outline`

예시
```tsx
<Badge variant="warning" showIcon>주의</Badge>
<Badge variant="info" appearance="outline">안내</Badge>
```

### 2.6 Banner
- 페이지 상단 인라인 피드백
- `onClose` 제공 시 닫기 버튼 노출

예시
```tsx
<Banner variant="danger" title="오류">저장에 실패했습니다.</Banner>
```

### 2.7 Modal
- overlay 40% black
- CTA는 우측 정렬 (secondary, primary 순서)

예시
```tsx
<Modal
  isOpen={open}
  title="삭제 확인"
  description="삭제 후 복구할 수 없습니다."
  onConfirm={...}
  onCancel={...}
/>
```

### 2.8 Toast
- 상단 우측 고정, 3초 자동 닫힘
- 동일 이벤트 반복 시 마지막 메시지만 유지

예시
```tsx
<Toast variant="success" message="저장 완료" />
```

### 2.9 Skeleton
- 실제 콘텐츠 크기와 동일한 높이/폭으로 사용

예시
```tsx
<Skeleton className="h-6 w-1/2" />
```

### 2.10 SectionHeader
- 페이지 상단 섹션 제목/설명/액션을 일관되게 구성

예시
```tsx
<SectionHeader
  title="케이스 관리"
  description="접수된 케이스를 확인하세요."
  actions={<Button>신규 등록</Button>}
/>
```

### 2.11 EmptyState
- 빈 상태에 사용, 아이콘/설명/CTA 제공

예시
```tsx
<EmptyState
  icon={<Inbox className="h-6 w-6" />}
  title="케이스가 없습니다"
  description="필터를 초기화하거나 새 케이스를 등록하세요."
  action={<Button variant="secondary">필터 초기화</Button>}
/>
```

### 2.12 Tabs
- `underline`(기본), `pill` 2가지 변형
- 탭 변경 시 `onChange(value)` 호출

예시
```tsx
<Tabs
  value={activeTab}
  onChange={setActiveTab}
  tabs={[
    { value: 'all', label: '전체' },
    { value: 'pending', label: '대기' },
  ]}
/>
```

### 2.13 Table
- 기본 테이블 구조/스타일 일관화
- `TableCell`은 `align`과 `colSpan` 등 기본 TD 속성을 지원

예시
```tsx
<Table>
  <TableHead>
    <TableRow>
      <TableHeaderCell>케이스</TableHeaderCell>
      <TableHeaderCell align="right">상태</TableHeaderCell>
    </TableRow>
  </TableHead>
  <TableBody>
    <TableRow>
      <TableCell>NIW-2024-01</TableCell>
      <TableCell align="right">진행중</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

## 3) Component Extension Rules
- 새로운 variant 추가 시 `components/ui.tsx`에 타입과 클래스 매핑을 함께 추가.
- 새로운 색상은 `index.html` Tailwind config에만 추가하고, 하드코딩 금지.
- 모든 컴포넌트 확장 시 본 문서에 variant/usage 규칙 업데이트.

## 4) Accessibility
- 버튼/인풋/모달은 키보드 포커스가 명확히 보이도록 focus ring 유지.
- Toast/Modal은 스크린리더용 텍스트 제공을 권장.
- 긴 텍스트는 줄바꿈 허용, 레이아웃 깨짐 방지.

## 5) QA 체크리스트
- 모든 버튼 높이 40px 일관성 확인
- 카드 헤더/본문 패딩 12~16 일관성 확인
- 상태 색상 매핑 유지 (status.success/info/warning/danger/pending)
- 오류/로딩/빈 상태 메시지 표준 적용

