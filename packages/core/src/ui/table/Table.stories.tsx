import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '@core/ui/badge';
import { EmptyState } from '@core/ui/empty-state';
import { Table, type CoreTableColumn } from './Table';

interface SampleMember {
  id: string;
  name: string;
  role: string;
  status: 'active' | 'invited' | 'suspended';
  joinedAt: string;
}

const SAMPLE_ROWS: SampleMember[] = [
  { id: '1', name: '김서연', role: '관리자', status: 'active', joinedAt: '2026-01-12' },
  { id: '2', name: '이도현', role: '매니저', status: 'invited', joinedAt: '2026-02-04' },
  { id: '3', name: '박지민', role: '일반 멤버', status: 'suspended', joinedAt: '2026-03-19' },
];

const COLUMNS: CoreTableColumn<SampleMember>[] = [
  {
    id: 'name',
    header: '이름',
    sortable: true,
    accessor: (row) => row.name,
    cell: (row) => <strong>{row.name}</strong>,
  },
  {
    id: 'role',
    header: '역할',
    sortable: true,
    accessor: (row) => row.role,
    cell: (row) => row.role,
  },
  {
    id: 'status',
    header: '상태',
    sortable: true,
    accessor: (row) => row.status,
    cell: (row) => {
      const variant =
        row.status === 'active' ? 'success' : row.status === 'invited' ? 'warning' : 'danger';
      const label =
        row.status === 'active' ? '활성' : row.status === 'invited' ? '초대됨' : '정지';
      return <Badge variant={variant}>{label}</Badge>;
    },
  },
  {
    id: 'joinedAt',
    header: '가입일',
    sortable: true,
    numeric: true,
    accessor: (row) => row.joinedAt,
    cell: (row) => row.joinedAt,
  },
];

const meta = {
  title: 'Data & Navigation/Table',
  component: Table<SampleMember>,
  args: {
    data: SAMPLE_ROWS,
    columns: COLUMNS,
    getRowKey: (row) => row.id,
    initialSort: { key: 'name', direction: 'asc' },
    borderless: false,
  },
} satisfies Meta<typeof Table<SampleMember>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sortable: Story = {};

export const Borderless: Story = {
  args: {
    borderless: true,
  },
};

export const WithEmptyState: Story = {
  args: {
    data: [],
    emptyMessage: (
      <EmptyState
        compact
        title="조건에 해당하는 멤버가 없습니다."
        description="다른 필터를 선택하거나 새 멤버를 초대해 보세요."
      />
    ),
  },
};

export const Selectable: Story = {
  args: {
    selectable: true,
    defaultSelectedRowIds: ['1'],
    getRowSelectLabel: (row) => `${row.name} 선택`,
  },
};

const LARGE_ROWS: SampleMember[] = Array.from({ length: 500 }, (_, i) => ({
  id: String(i + 1),
  name: `멤버 ${String(i + 1).padStart(3, '0')}`,
  role: i % 5 === 0 ? '관리자' : i % 2 === 0 ? '매니저' : '일반 멤버',
  status: i % 7 === 0 ? 'suspended' : i % 3 === 0 ? 'invited' : 'active',
  joinedAt: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`,
}));

export const VirtualizedLargeList: Story = {
  args: {
    data: LARGE_ROWS,
    virtualized: {
      maxHeight: 320,
      rowHeight: 44,
      overscan: 4,
    },
  },
};
