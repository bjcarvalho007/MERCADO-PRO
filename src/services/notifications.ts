export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface SystemNotificationPayload {
  title: string;
  body: string;
  tag?: string;
  listId?: string;
  requireInteraction?: boolean;
}

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermissionState {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission as NotificationPermissionState;
}

export function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        return reg;
      })
      .catch(() => {
        swRegistrationPromise = null;
        return null;
      });
  }
  return swRegistrationPromise;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    await registerServiceWorker();
    const result = await Notification.requestPermission();
    return result as NotificationPermissionState;
  } catch {
    return getNotificationPermission();
  }
}

export function subscribeNotificationNavigation(
  onOpenList: (listId: string) => void
): () => void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }

  const handler = (event: MessageEvent) => {
    if (event.data?.type === 'OPEN_LIST' && typeof event.data.listId === 'string') {
      onOpenList(event.data.listId);
    }
  };

  navigator.serviceWorker.addEventListener('message', handler);
  return () => {
    navigator.serviceWorker.removeEventListener('message', handler);
  };
}

/**
 * Displays a native OS notification (shows on lock screen & plays OS alert sound + vibration
 * when the app is in background or the screen is off on Android Chrome/PWA and supported desktop browsers).
 */
export async function showSystemNotification(
  payload: SystemNotificationPayload
): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
    data?: Record<string, unknown>;
  } = {
    body: payload.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.tag || `mp-${Date.now()}`,
    renotify: true,
    silent: false,
    requireInteraction: Boolean(payload.requireInteraction),
    vibrate: [180, 90, 180, 90, 260],
    data: {
      listId: payload.listId,
      url: '/',
    },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg =
        (await navigator.serviceWorker.getRegistration()) ||
        (await registerServiceWorker());
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(payload.title, options);
        return true;
      }
    }
  } catch {
    // Fallback to window Notification below
  }

  try {
    const n = new Notification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      tag: options.tag,
      silent: false,
    });
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore
      }
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function isAppHiddenOrBackground(): boolean {
  if (typeof document === 'undefined') return false;
  return document.visibilityState === 'hidden' || !document.hasFocus();
}
