import Link from 'next/link';
import { Button, EmptyState } from '@repo/core/ui';
import { ProjectPanel } from '@/shared/ui';
import styles from './status.module.css';

export default function AppNotFound() {
  return (
    <ProjectPanel
      title="페이지를 찾을 수 없습니다"
      description="요청하신 경로가 변경되었거나 존재하지 않습니다."
    >
      <EmptyState
        title="페이지를 찾을 수 없습니다"
        description="상단 내비게이션 또는 아래 버튼을 이용해 콘솔 화면으로 돌아가세요."
        action={
          <div className={styles.actions}>
            <Button asChild variant="primary">
              <Link href="/users">팀 멤버로 이동</Link>
            </Button>
          </div>
        }
      />
    </ProjectPanel>
  );
}
