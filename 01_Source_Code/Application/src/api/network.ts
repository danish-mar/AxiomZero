import { Network } from '@capacitor/network';

export interface NetworkState {
  connected: boolean;
  connectionType: string;
}

export async function getCurrentNetworkState(): Promise<NetworkState> {
  try {
    const status = await Network.getStatus();
    return {
      connected: status.connected,
      connectionType: status.connectionType,
    };
  } catch {
    return {
      connected: typeof navigator !== 'undefined' ? navigator.onLine : true,
      connectionType: 'unknown',
    };
  }
}

export const DEFAULT_OFFLINE_DEBOUNCE_MS = 800;

export function subscribeNetworkState(
  listener: (state: NetworkState) => void,
  options?: { offlineDebounceMs?: number }
): () => void {
  const debounceMs = options?.offlineDebounceMs ?? DEFAULT_OFFLINE_DEBOUNCE_MS;
  let removed = false;
  let handle: { remove: () => Promise<void> } | null = null;
  let offlineTimer: ReturnType<typeof setTimeout> | null = null;

  const clearOfflineTimer = () => {
    if (offlineTimer !== null) {
      clearTimeout(offlineTimer);
      offlineTimer = null;
    }
  };

  // UX-19: emit online transitions immediately, and debounce transient offline flickers
  // (e.g., USB re-enumeration or brief handoffs) while surfacing real disconnects promptly.
  const emit = (next: NetworkState) => {
    if (removed) return;
    if (next.connected) {
      clearOfflineTimer();
      listener(next);
      return;
    }
    if (debounceMs <= 0) {
      listener(next);
      return;
    }
    if (offlineTimer !== null) return;
    offlineTimer = setTimeout(() => {
      offlineTimer = null;
      if (!removed) {
        listener(next);
      }
    }, debounceMs);
  };

  void Network.addListener('networkStatusChange', (status) => {
    emit({
      connected: status.connected,
      connectionType: status.connectionType,
    });
  })
    .then((h) => {
      if (removed) {
        void h.remove();
      } else {
        handle = h;
      }
    })
    .catch(() => {
      // Fallback handled by window online/offline events below
    });

  const onOnline = () => emit({ connected: true, connectionType: 'browser' });
  const onOffline = () => emit({ connected: false, connectionType: 'none' });

  if (typeof window !== 'undefined') {
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
  }

  return () => {
    removed = true;
    clearOfflineTimer();
    if (handle) void handle.remove();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    }
  };
}
