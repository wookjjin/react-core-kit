'use client';

import { useState } from 'react';
import {
  Accordion,
  Badge,
  Button,
  CopyButton,
  Drawer,
  Field,
  Select,
  Separator,
  type BadgeVariant,
  type CoreSelectOption,
} from '@repo/core/ui';
import type {
  BillingAccount,
  BillingPlan,
  PaymentStatus,
} from '@/features/billing-management/model/billing.types';
import styles from './BillingDetailDrawer.module.css';

const PLAN_OPTIONS: ReadonlyArray<CoreSelectOption<BillingPlan>> = [
  { value: 'Starter', label: 'Starter ($29/mo)' },
  { value: 'Pro', label: 'Pro ($79/mo)' },
  { value: 'Enterprise', label: 'Enterprise ($490/mo)' },
];

const STATUS_META: Record<PaymentStatus, { label: string; variant: BadgeVariant }> = {
  paid: { label: '결제 완료', variant: 'success' },
  pending: { label: '결제 대기', variant: 'warning' },
  overdue: { label: '연체', variant: 'danger' },
};

export interface BillingOwnerButtonProps {
  name: string;
  onClick: () => void;
}

/** Accessible row trigger opening the billing account detail Drawer. */
export function BillingOwnerButton({ name, onClick }: BillingOwnerButtonProps) {
  return (
    <button type="button" className={styles.ownerBtn} onClick={onClick}>
      {name}
    </button>
  );
}

interface PlanEditorProps {
  account: BillingAccount;
  updating: boolean;
  readOnly?: boolean;
  onApply: (nextPlan: BillingPlan) => Promise<void>;
}

function PlanEditor({ account, updating, readOnly = false, onApply }: PlanEditorProps) {
  const [selectedPlan, setSelectedPlan] = useState<BillingPlan>(account.plan);

  return (
    <div className={styles.planRow}>
      <div className={styles.planField}>
        <Field label="구독 요금제">
          <Select<BillingPlan>
            options={PLAN_OPTIONS}
            value={selectedPlan}
            disabled={updating || readOnly}
            ariaLabel={`${account.ownerDisplayName} 구독 요금제`}
            onValueChange={(next) => setSelectedPlan(next as BillingPlan)}
          />
        </Field>
      </div>
      <Button
        variant="primary"
        loading={updating}
        disabled={readOnly || selectedPlan === account.plan}
        onClick={() => {
          void onApply(selectedPlan);
        }}
      >
        요금제 적용
      </Button>
    </div>
  );
}

export interface BillingDetailDrawerProps {
  account: BillingAccount | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  updating: boolean;
  readOnly?: boolean;
  onChangePlan: (accountId: string, nextPlan: BillingPlan) => Promise<void>;
}

/** Slide-over Drawer showing billing summary, BFF plan change control, and invoice history. */
export function BillingDetailDrawer({
  account,
  open,
  onOpenChange,
  updating,
  readOnly = false,
  onChangePlan,
}: BillingDetailDrawerProps) {
  const statusMeta = account ? STATUS_META[account.paymentStatus] : null;

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={account ? `${account.ownerDisplayName} 청구 상세` : '청구 상세'}
      description={account ? `${account.plan} · ${account.formattedMonthlyAmount}` : undefined}
      closeLabel="청구 상세 닫기"
      footer={
        <Button variant="secondary" onClick={() => onOpenChange(false)}>
          닫기
        </Button>
      }
    >
      {account && statusMeta ? (
        <div>
          <div className={styles.profileHeader}>
            <strong className={styles.ownerTitle}>{account.ownerDisplayName}</strong>
            <div className={styles.emailRow}>
              <span className={styles.emailText}>{account.billingEmail || '-'}</span>
              {account.billingEmail ? (
                <CopyButton
                  value={account.billingEmail}
                  label="청구 이메일 복사"
                  copiedLabel="복사됨"
                />
              ) : null}
            </div>
          </div>

          <dl className={styles.detailList}>
            <dt className={styles.detailTerm}>결제 상태</dt>
            <dd className={styles.detailValue}>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            </dd>
            <dt className={styles.detailTerm}>월 청구액</dt>
            <dd className={styles.detailValue}>{account.formattedMonthlyAmount}</dd>
            <dt className={styles.detailTerm}>결제 수단</dt>
            <dd className={styles.detailValue}>{account.paymentMethod}</dd>
            <dt className={styles.detailTerm}>다음 결제일</dt>
            <dd className={styles.detailValue}>{account.nextBillingDate}</dd>
          </dl>

          <div className={styles.section}>
            <Separator label="요금제 변경" />
            <PlanEditor
              key={`${account.accountId}-${account.plan}`}
              account={account}
              updating={updating}
              readOnly={readOnly}
              onApply={(nextPlan) => onChangePlan(account.accountId, nextPlan)}
            />
          </div>

          <div className={styles.section}>
            <Separator label="최근 청구서" />
            {account.invoices.length === 0 ? (
              <p className={styles.emptyInvoices}>발행된 청구서가 없습니다.</p>
            ) : (
              <Accordion
                variant="flush"
                defaultValue={account.invoices[0]?.invoiceId}
                items={account.invoices.map((invoice) => {
                  const invBadge = STATUS_META[invoice.status];
                  return {
                    value: invoice.invoiceId,
                    title: `${invoice.invoiceId} · ${invoice.formattedAmount}`,
                    content: (
                      <div className={styles.invoiceDetail}>
                        <div className={styles.invoiceIdRow}>
                          <span className={styles.invoiceId}>{invoice.invoiceId}</span>
                          <CopyButton
                            value={invoice.invoiceId}
                            label="영수증 번호 복사"
                            copiedLabel="복사됨"
                          />
                        </div>
                        <div className={styles.invoiceMeta}>
                          <span>발행일 {invoice.issuedAt}</span>
                          <Badge variant={invBadge.variant}>{invBadge.label}</Badge>
                        </div>
                      </div>
                    ),
                  };
                })}
              />
            )}
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
