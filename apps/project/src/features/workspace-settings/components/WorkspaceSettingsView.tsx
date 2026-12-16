'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Combobox,
  Field,
  FileUpload,
  Separator,
  Slider,
  Stepper,
  useToast,
  type CoreComboboxOption,
  type CoreStepItem,
} from '@repo/core/ui';
import { ProjectPanel, useConsoleSession } from '@/shared/ui';
import { useWorkspaceSettings } from '@/features/workspace-settings/hooks/useWorkspaceSettings';
import type {
  WorkspaceSettings,
  WorkspaceTeamId,
} from '@/features/workspace-settings/model/settings.types';
import styles from './WorkspaceSettingsView.module.css';

const TEAM_OPTIONS: ReadonlyArray<CoreComboboxOption<WorkspaceTeamId>> = [
  { value: 'platform', label: '플랫폼 엔지니어링' },
  { value: 'product', label: '프로덕트 기획' },
  { value: 'design', label: '프로덕트 디자인' },
  { value: 'security', label: '보안 · 컴플라이언스' },
  { value: 'finance', label: '재무 · 청구 관리' },
];

const TEAM_LABEL_MAP = new Map(TEAM_OPTIONS.map((opt) => [opt.value, opt.label]));

const WIZARD_STEPS: ReadonlyArray<CoreStepItem> = [
  { id: 'upload', title: 'CSV 파일 업로드', description: '멤버 명단 선택' },
  { id: 'review', title: '배정 팀 확인', description: '기본 팀 정책 검토' },
  { id: 'complete', title: '가져오기 완료', description: '일괄 초대 발송' },
];

function estimateCsvRowCount(file: File | undefined): number {
  if (!file) return 0;
  return Math.max(3, Math.min(500, Math.round(file.size / 64) || 5));
}

export interface WorkspaceSettingsViewProps {
  initialSettings: WorkspaceSettings;
  initialError?: string | null;
}

export function WorkspaceSettingsView({
  initialSettings,
  initialError = null,
}: WorkspaceSettingsViewProps) {
  const { canManageSettings } = useConsoleSession();
  const { settings, saving, importing, error, saveSettings, runBulkImport } =
    useWorkspaceSettings(initialSettings);
  const { toast } = useToast();

  const [seatLimit, setSeatLimit] = useState(settings.seatLimit);
  const [alertThresholdPct, setAlertThresholdPct] = useState(settings.alertThresholdPct);
  const [defaultTeams, setDefaultTeams] = useState<WorkspaceTeamId[]>(settings.defaultTeams);

  const [wizardStep, setWizardStep] = useState(0);
  const [csvFiles, setCsvFiles] = useState<File[]>([]);

  const isDirty =
    seatLimit !== settings.seatLimit ||
    alertThresholdPct !== settings.alertThresholdPct ||
    defaultTeams.length !== settings.defaultTeams.length ||
    defaultTeams.some((team, index) => team !== settings.defaultTeams[index]);

  const handleResetPolicy = () => {
    setSeatLimit(settings.seatLimit);
    setAlertThresholdPct(settings.alertThresholdPct);
    setDefaultTeams(settings.defaultTeams);
  };

  const handleSavePolicy = async () => {
    const saved = await saveSettings({
      seatLimit,
      alertThresholdPct,
      defaultTeams,
    });
    if (saved) {
      setSeatLimit(saved.seatLimit);
      setAlertThresholdPct(saved.alertThresholdPct);
      setDefaultTeams(saved.defaultTeams);
      toast({
        variant: 'success',
        title: '워크스페이스 정책을 저장했습니다.',
        description: `최대 ${saved.seatLimit}석 · 경고 임계값 ${saved.alertThresholdPct}%`,
      });
    }
  };

  const activeFile = csvFiles[0];
  const estimatedRows = estimateCsvRowCount(activeFile);

  const handleBulkImport = async () => {
    if (!activeFile) return;
    const updated = await runBulkImport({
      fileName: activeFile.name,
      rowCount: estimatedRows,
    });
    if (updated) {
      setWizardStep(2);
      toast({
        variant: 'success',
        title: 'CSV 멤버 일괄 초대를 완료했습니다.',
        description: `${activeFile.name}에서 ${estimatedRows}명의 초대 일괄 작업을 등록했습니다.`,
      });
    }
  };

  const displayError = error ?? initialError;

  return (
    <div className={styles.container}>
      <Breadcrumb
        ariaLabel="현재 경로"
        linkComponent={Link}
        items={[
          { label: '관리 콘솔', href: '/users' },
          { label: '워크스페이스 설정' },
        ]}
      />

      {!canManageSettings ? (
        <Alert variant="info">
          읽기 전용 권한: 좌석·팀 정책 저장 및 CSV 일괄 초대는 관리자(Admin) 세션에서만 실행할 수 있습니다.
        </Alert>
      ) : null}

      {displayError ? <Alert variant="danger">{displayError}</Alert> : null}

      <ProjectPanel
        title="좌석 및 기본 팀 정책"
        description={`${settings.workspaceName} 워크스페이스의 좌석 한도, 경고 임계값 및 신규 멤버 기본 배정 팀을 관리합니다.`}
      >
        <div className={styles.formGrid}>
          <div className={styles.sliderGrid}>
            <Slider
              label="워크스페이스 최대 좌석 수"
              min={10}
              max={100}
              step={5}
              showMinMax
              value={seatLimit}
              disabled={saving || !canManageSettings}
              onValueChange={setSeatLimit}
              formatValue={(value) => `${value}석`}
            />
            <Slider
              label="좌석 사용률 경고 임계값"
              min={50}
              max={95}
              step={5}
              showMinMax
              value={alertThresholdPct}
              disabled={saving || !canManageSettings}
              onValueChange={setAlertThresholdPct}
              formatValue={(value) => `${value}%`}
            />
          </div>

          <Field
            label="신규 멤버 기본 배정 팀"
            description="초대 수락 시 자동으로 배정할 팀을 검색해 여러 개 선택합니다."
          >
            <Combobox<WorkspaceTeamId>
              multiple
              options={TEAM_OPTIONS}
              value={defaultTeams}
              disabled={saving || !canManageSettings}
              placeholder="팀 검색 또는 선택..."
              emptyMessage="일치하는 팀이 없습니다."
              onValueChange={(next) => setDefaultTeams(Array.isArray(next) ? next : [next])}
            />
          </Field>

          <div className={styles.panelFooter}>
            <span className={styles.updatedMeta}>최근 업데이트 · {settings.updatedAtLabel}</span>
            <div className={styles.actionRow}>
              <Button
                variant="secondary"
                disabled={!canManageSettings || !isDirty || saving}
                onClick={handleResetPolicy}
              >
                원래대로
              </Button>
              <Button
                variant="primary"
                loading={saving}
                disabled={!canManageSettings || !isDirty || defaultTeams.length === 0}
                onClick={() => {
                  void handleSavePolicy();
                }}
              >
                변경 사항 저장
              </Button>
            </div>
          </div>
        </div>
      </ProjectPanel>

      <ProjectPanel
        title="CSV 멤버 일괄 초대"
        description="CSV 명단 파일을 업로드하고 기본 배정 팀을 검토한 뒤 일괄 초대를 실행합니다."
      >
        <div className={styles.wizardStack}>
          <Stepper currentStep={wizardStep} steps={WIZARD_STEPS} />
          <Separator decorative />

          {wizardStep === 0 ? (
            <div className={styles.stepBody}>
              {settings.lastBulkImport ? (
                <Alert variant="info">
                  최근 일괄 초대: {settings.lastBulkImport.fileName} (
                  {settings.lastBulkImport.importedCount}명 ·{' '}
                  {settings.lastBulkImport.importedAtLabel})
                </Alert>
              ) : null}
              <Field
                label="멤버 명단 CSV 파일"
                labelAs="span"
                description="최대 1MB, .csv 파일 1개만 첨부할 수 있습니다."
              >
                <FileUpload
                  accept=".csv"
                  maxSize={1024 * 1024}
                  maxFiles={1}
                  multiple={false}
                  disabled={!canManageSettings}
                  files={csvFiles}
                  onFilesChange={setCsvFiles}
                />
              </Field>
              <div className={styles.actionRow}>
                <Button
                  variant="primary"
                  disabled={!canManageSettings || csvFiles.length === 0}
                  onClick={() => setWizardStep(1)}
                >
                  다음 단계
                </Button>
              </div>
            </div>
          ) : null}

          {wizardStep === 1 ? (
            <div className={styles.stepBody}>
              <div className={styles.summaryCard}>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>업로드 파일</span>
                  <strong>{activeFile?.name ?? '-'}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>예상 초대 인원</span>
                  <span>{estimatedRows}명</span>
                </div>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>기본 배정 팀</span>
                  <div className={styles.teamBadges}>
                    {defaultTeams.map((team) => (
                      <Badge key={team} variant="neutral">
                        {TEAM_LABEL_MAP.get(team) ?? team}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
              <div className={styles.actionRow}>
                <Button
                  variant="secondary"
                  disabled={importing}
                  onClick={() => setWizardStep(0)}
                >
                  이전
                </Button>
                <Button
                  variant="primary"
                  loading={importing}
                  disabled={!canManageSettings || !activeFile}
                  onClick={() => {
                    void handleBulkImport();
                  }}
                >
                  일괄 초대 실행
                </Button>
              </div>
            </div>
          ) : null}

          {wizardStep === 2 ? (
            <div className={styles.stepBody}>
              <Alert variant="success">
                {settings.lastBulkImport
                  ? `${settings.lastBulkImport.fileName} (${settings.lastBulkImport.importedCount}명) 일괄 초대 등록이 완료되었습니다.`
                  : 'CSV 멤버 일괄 초대가 완료되었습니다.'}
              </Alert>
              <div className={styles.actionRow}>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setCsvFiles([]);
                    setWizardStep(0);
                  }}
                >
                  새 CSV 업로드
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </ProjectPanel>
    </div>
  );
}
