import {
  NOTIFICATION_LOG_KEY,
  appendSent,
  dueNotifications,
  readLog,
  type AirSnapshot,
  type NotificationMessage,
} from './notificationSchedule';
import type { NotificationSettings } from '../types';

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission as NotificationPermissionState;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (getNotificationPermission() === 'unsupported') return 'unsupported';
  try {
    return (await Notification.requestPermission()) as NotificationPermissionState;
  } catch {
    return 'denied';
  }
}

async function showNotification(message: NotificationMessage): Promise<void> {
  const base = import.meta.env.BASE_URL;
  const options: NotificationOptions = {
    body: message.body,
    icon: `${base}icon.svg`,
    badge: `${base}icon.svg`,
    tag: `dust-${message.kind}`,
    data: { url: base },
  };

  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(message.title, options);
        return;
      }
    } catch {
      return;
    }
  }

  new Notification(message.title, options);
}

export async function checkAndNotify(input: {
  settings: NotificationSettings;
  inventory: number;
  air: AirSnapshot;
}): Promise<NotificationMessage[]> {
  if (getNotificationPermission() !== 'granted') return [];

  const now = new Date();
  const log = readLog(window.localStorage.getItem(NOTIFICATION_LOG_KEY), now);
  const messages = dueNotifications({ settings: input.settings, log, now, inventory: input.inventory, air: input.air });
  if (messages.length === 0) return [];

  for (const message of messages) {
    await showNotification(message);
  }

  try {
    window.localStorage.setItem(NOTIFICATION_LOG_KEY, JSON.stringify(appendSent(log, messages.map((message) => message.kind), now)));
  } catch {
    return messages;
  }

  return messages;
}
