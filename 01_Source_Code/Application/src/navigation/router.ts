import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { dismissTopOverlay } from './overlayStack';

export type FoundationRoute = 'home' | 'settings';

export function pushRoute(stack: FoundationRoute[], next: FoundationRoute): FoundationRoute[] {
  if (stack[stack.length - 1] === next) return stack;
  return [...stack, next];
}

export function popRoute(stack: FoundationRoute[]): { nextStack: FoundationRoute[]; handled: boolean } {
  if (stack.length <= 1) {
    return { nextStack: stack, handled: false };
  }
  return { nextStack: stack.slice(0, -1), handled: true };
}

/**
 * Bind Android hardware back button.
 * Dismisses the topmost active overlay (sheet/dialog) first, then pops internal route stack.
 */
export function bindAndroidBackButton(onBack: () => boolean): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => undefined;
  }

  let disposed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  void App.addListener('backButton', ({ canGoBack }) => {
    if (dismissTopOverlay()) {
      return;
    }
    const handled = onBack();
    if (!handled && !canGoBack) {
      void App.minimizeApp();
    }
  })
    .then((h) => {
      if (disposed) {
        void h.remove();
      } else {
        listenerHandle = h;
      }
    })
    .catch(() => {
      // Ignore if platform listener unavailable
    });

  return () => {
    disposed = true;
    if (listenerHandle) void listenerHandle.remove();
  };
}
