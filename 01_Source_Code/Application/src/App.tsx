import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AxiomApiClient } from './api/client';
import { ApiError } from './api/errors';
import { getCurrentNetworkState, subscribeNetworkState, type NetworkState } from './api/network';
import {
  DEV_EMULATOR_DEFAULT_URL,
  DEV_USB_DEFAULT_URL,
  getConfiguredExtensionFlags,
  getDefaultBaseUrl,
  validateEndpointUrl,
} from './config/env';
import { CitizenApp } from './citizen/CitizenApp';
import {
  bindAndroidBackButton,
  popRoute,
  pushRoute,
  type FoundationRoute,
} from './navigation/router';
import {
  getSavedDevServerUrl,
  initSecureStorage,
  listSavedTicketIds,
  purgeOriginState,
  saveDevServerUrl,
  type SecureStorageBackendMode,
} from './storage/secureStorage';

function formatError(err: unknown): string {
  if (err instanceof ApiError) {
    const code = err.status !== undefined ? `HTTP ${err.status}` : err.kind.toUpperCase();
    const extNote = err.extensionDisabled ? ' (extension disabled)' : '';
    const reqNote = err.requestId ? ` [req:${err.requestId}]` : '';
    return `${code}${extNote}: ${err.message}${reqNote}`;
  }
  return err instanceof Error ? err.message : 'Unexpected error.';
}

export function App() {
  const isNative = Capacitor.isNativePlatform();
  const [routeStack, setRouteStack] = useState<FoundationRoute[]>(['home']);
  const currentRoute = routeStack[routeStack.length - 1] ?? 'home';

  const [network, setNetwork] = useState<NetworkState>({ connected: true, connectionType: 'unknown' });
  const [storageMode, setStorageMode] = useState<SecureStorageBackendMode>('memory-only');
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const [baseUrl, setBaseUrl] = useState<string>(() => getDefaultBaseUrl(isNative, import.meta.env.MODE !== 'production'));
  const [urlInput, setUrlInput] = useState<string>(() => getDefaultBaseUrl(isNative, import.meta.env.MODE !== 'production'));
  const [urlMessage, setUrlMessage] = useState<string | null>(null);

  const [savedTicketIds, setSavedTicketIds] = useState<string[]>([]);

  const extFlags = useMemo(() => getConfiguredExtensionFlags(), []);
  const client = useMemo(
    () => new AxiomApiClient({ baseUrl, devMode: import.meta.env.MODE !== 'production', extensionFlags: extFlags }),
    [baseUrl, extFlags]
  );

  const stackRef = useRef<FoundationRoute[]>(routeStack);
  stackRef.current = routeStack;

  const refreshStored = async (activeUrl: string) => {
    const ids = await listSavedTicketIds(activeUrl);
    setSavedTicketIds(ids);
  };

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const storage = await initSecureStorage();
      if (!mounted) return;
      setStorageMode(storage.mode);
      setStorageWarning(storage.warning);

      let activeUrl = getDefaultBaseUrl(isNative, import.meta.env.MODE !== 'production');
      if (import.meta.env.MODE !== 'production') {
        const storedUrl = await getSavedDevServerUrl();
        if (storedUrl !== null) {
          try {
            activeUrl = validateEndpointUrl(storedUrl, true);
          } catch {
            // Keep default if invalid
          }
        }
      }
      if (!mounted) return;
      setBaseUrl(activeUrl);
      setUrlInput(activeUrl);
      await refreshStored(activeUrl);

      const net = await getCurrentNetworkState();
      if (mounted) setNetwork(net);
    })();

    const unsubNet = subscribeNetworkState((state) => setNetwork(state));
    const unsubBack = bindAndroidBackButton(() => {
      const { nextStack, handled } = popRoute(stackRef.current);
      if (handled) {
        setRouteStack(nextStack);
        return true;
      }
      return false;
    });

    return () => {
      mounted = false;
      unsubNet();
      unsubBack();
    };
  }, [isNative]);

  const navigate = (next: FoundationRoute) => {
    setRouteStack((prev) => pushRoute(prev, next));
  };

  const handleSaveEndpoint = async (raw: string) => {
    if (import.meta.env.MODE === 'production') return;
    setUrlMessage(null);
    try {
      const validated = validateEndpointUrl(raw, true);
      if (validated !== baseUrl) {
        // Isolate citizen credentials and cached data on origin change
        await purgeOriginState(baseUrl);
      }
      await saveDevServerUrl(validated);
      setBaseUrl(validated);
      setUrlInput(validated);
      await refreshStored(validated);
      setUrlMessage('Endpoint updated. Previous origin session cleared for isolation.');
    } catch (err) {
      setUrlMessage(formatError(err));
    }
  };

  // Production citizen shell (default route `'home'`).
  if (currentRoute === 'home' || import.meta.env.MODE === 'production') {
    return (
      <CitizenApp
        client={client}
        connected={network.connected}
        storageMode={storageMode}
        savedTicketIds={savedTicketIds}
        onTicketsChanged={() => void refreshStored(baseUrl)}
        {...(import.meta.env.MODE !== 'production'
          ? { onOpenDevTool: () => navigate('settings') }
          : {})}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#eef3f7] text-[#0f1f30]">
      <header className="safe-top bg-[#0f1f30] text-white sticky top-0 z-20 border-b border-white/10">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M16 3L29 27H22.5L16 14.5L9.5 27H3L16 3Z" fill="#ffffff" />
              <path d="M16 19L20.5 27H11.5L16 19Z" fill="#34d399" />
            </svg>
            <span className="text-sm font-bold tracking-[0.08em]">AXIOM ZERO</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium ${
                network.connected ? 'bg-emerald-500/20 text-emerald-200' : 'bg-red-500/25 text-red-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${network.connected ? 'bg-emerald-300' : 'bg-red-300'}`}
              />
              {network.connected ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-5 pb-24 space-y-4">
        {storageWarning && (
          <div
            role="alert"
            className="rounded-xl border border-[#c26d09]/30 bg-[#fef3dc] px-4 py-3 text-xs text-[#7c4605]"
          >
            <strong className="font-semibold">Storage Notice:</strong> {storageWarning}
          </div>
        )}

        {import.meta.env.MODE !== 'production' && currentRoute === 'settings' && (
          <section className="space-y-4">
            <div className="rounded-2xl bg-white border border-[#dce5ee] p-4 space-y-3">
              <h2 className="text-sm font-bold">Development Server Endpoint</h2>
              <p className="text-xs text-[#5f7185]">
                Only available in dev builds. Changing destination isolates saved citizen
                credentials per origin.
              </p>
              <input
                aria-label="Development server URL"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="http://127.0.0.1:5050"
                className="w-full rounded-xl border border-[#dce5ee] px-3 py-2 text-sm font-mono"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleSaveEndpoint(urlInput)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#1f6b56] text-white text-xs font-semibold"
                >
                  Save Endpoint
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveEndpoint(DEV_USB_DEFAULT_URL)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#dce5ee] text-xs font-semibold"
                >
                  USB (127.0.0.1)
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveEndpoint(DEV_EMULATOR_DEFAULT_URL)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#dce5ee] text-xs font-semibold"
                >
                  Emulator (10.0.2.2)
                </button>
              </div>
              {urlMessage && <p className="text-xs text-[#0f1f30]">{urlMessage}</p>}
            </div>

            <div className="rounded-2xl bg-white border border-[#dce5ee] p-4 space-y-2 text-xs">
              <h2 className="text-sm font-bold">Configured Dev Feature Flags</h2>
              <div className="grid grid-cols-4 gap-2 font-mono">
                {Object.entries(extFlags).map(([code, enabled]) => (
                  <div
                    key={code}
                    className={`rounded-lg px-2 py-1.5 text-center font-semibold ${
                      enabled ? 'bg-[#e6f4ee] text-[#1f6b56]' : 'bg-[#f4f7fa] text-[#5f7185]'
                    }`}
                  >
                    {code}: {enabled ? 'ON' : 'OFF'}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <nav
        aria-label="Primary navigation"
        className="safe-bottom fixed bottom-0 inset-x-0 bg-white border-t border-[#dce5ee] z-20"
      >
        <div className="max-w-xl mx-auto flex">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex-1 min-h-[56px] text-xs font-semibold text-[#526579]"
          >
            Home
          </button>
          {import.meta.env.MODE !== 'production' && (
            <>
              <button
                type="button"
                onClick={() => navigate('settings')}
                className={`flex-1 min-h-[56px] text-xs font-semibold ${
                  currentRoute === 'settings' ? 'text-[#1f6b56]' : 'text-[#526579]'
                }`}
              >
                Settings
              </button>
            </>
          )}
        </div>
      </nav>
    </div>
  );
}
