export type DemoAuditTone = 'neutral' | 'success' | 'warning' | 'danger';

export type SseDemoMode = 'batch' | 'live';

export type SseDemoStatus =
  | 'idle'
  | 'connecting'
  | 'streaming'
  | 'completed'
  | 'stopped'
  | 'error';

export interface DemoAuditEventDto {
  id: number;
  event: string;
  actor: string;
  action: string;
  target: string;
  tone: string;
  timestamp: string;
}

export interface DemoAuditEvent {
  id: string;
  eventType: 'audit' | 'complete';
  eventLabel: string;
  actor: string;
  action: string;
  target: string;
  tone: DemoAuditTone;
  timeLabel: string;
}
