import type { NotificationSettings } from '../types';

export type NotificationKind = 'commute' | 'leave' | 'stock';

export interface NotificationLog {
  date: string;
  sent: NotificationKind[];
}

export interface NotificationMessage {
  kind: NotificationKind;
  title: string;
  body: string;
}

export interface AirSnapshot {
  locationName: string;
  value: number;
  levelLabel: string;
  mask: 'KF80' | 'KF94' | null;
}

export const NOTIFICATION_LOG_KEY = 'dust-notification-log';

export const NOTIFICATION_SLOTS: Record<'commute' | 'leave', { hour: number; minute: number }> = {
  commute: { hour: 8, minute: 0 },
  leave: { hour: 18, minute: 0 },
};

export const SLOT_WINDOW_MINUTES = 240;
export const STOCK_ALERT_THRESHOLD = 3;

const KINDS: NotificationKind[] = ['commute', 'leave', 'stock'];

export function dayKey(now: Date): string {
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isSlotDue(slot: { hour: number; minute: number }, now: Date, windowMinutes = SLOT_WINDOW_MINUTES): boolean {
  const elapsed = now.getHours() * 60 + now.getMinutes() - (slot.hour * 60 + slot.minute);
  return elapsed >= 0 && elapsed < windowMinutes;
}

export function readLog(raw: string | null, now: Date): NotificationLog {
  const empty: NotificationLog = { date: dayKey(now), sent: [] };
  if (!raw) return empty;
  try {
    const parsed = JSON.parse(raw) as Partial<NotificationLog>;
    if (parsed.date !== empty.date || !Array.isArray(parsed.sent)) return empty;
    const sent = parsed.sent.filter((kind): kind is NotificationKind => KINDS.includes(kind as NotificationKind));
    return { date: empty.date, sent };
  } catch {
    return empty;
  }
}

export function appendSent(log: NotificationLog, kinds: NotificationKind[], now: Date): NotificationLog {
  const sent = [...log.sent];
  for (const kind of kinds) {
    if (!sent.includes(kind)) sent.push(kind);
  }
  return { date: dayKey(now), sent };
}

function airBody(air: AirSnapshot): string {
  return air.mask ? `${air.levelLabel} · ${air.mask}` : air.levelLabel;
}

export function dueNotifications(input: {
  settings: NotificationSettings;
  log: NotificationLog;
  now: Date;
  inventory: number;
  air: AirSnapshot;
}): NotificationMessage[] {
  const { settings, log, now, inventory, air } = input;
  const due: NotificationMessage[] = [];

  if (settings.commute && !log.sent.includes('commute') && isSlotDue(NOTIFICATION_SLOTS.commute, now)) {
    due.push({ kind: 'commute', title: `${air.locationName} ${air.value}`, body: airBody(air) });
  }

  if (settings.leave && !log.sent.includes('leave') && isSlotDue(NOTIFICATION_SLOTS.leave, now)) {
    due.push({ kind: 'leave', title: `퇴근 ${air.value}`, body: airBody(air) });
  }

  if (settings.stock && !log.sent.includes('stock') && inventory <= STOCK_ALERT_THRESHOLD) {
    due.push({ kind: 'stock', title: `마스크 ${inventory}`, body: 'KF94 구매' });
  }

  return due;
}
