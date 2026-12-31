import { beforeEach, describe, expect, it } from 'vitest';
import {
  __resetStorageForTests,
  getTicketToken,
  initSecureStorage,
  listPendingSubmissions,
  listSavedTicketIds,
  purgeOriginState,
  removeTicketToken,
  savePendingSubmission,
  saveTicketToken,
} from '../secureStorage';

describe('secureStorage', () => {
  beforeEach(() => {
    __resetStorageForTests();
    localStorage.clear();
  });

  it('keeps sensitive data out of localStorage and uses memory-only outside native Keystore', async () => {
    const info = await initSecureStorage();
    expect(info.mode).toBe('memory-only');

    await saveTicketToken('http://127.0.0.1:5050', 'GRV-00801', 'secret-ticket-tok');
    expect(await getTicketToken('http://127.0.0.1:5050', 'GRV-00801')).toBe('secret-ticket-tok');
    expect(localStorage.length).toBe(0);
  });

  it('isolates ticket tokens and pending submissions per server origin', async () => {
    await saveTicketToken('http://127.0.0.1:5050', 'GRV-00801', 'tok-usb');
    await saveTicketToken('http://10.0.2.2:5050', 'GRV-00801', 'tok-emu');

    expect(await getTicketToken('http://127.0.0.1:5050', 'GRV-00801')).toBe('tok-usb');
    expect(await getTicketToken('http://10.0.2.2:5050', 'GRV-00801')).toBe('tok-emu');

    await savePendingSubmission('http://127.0.0.1:5050', {
      idempotencyKey: 'idem-1',
      recoveryNonce: 'nonce-1',
      payload: { raw_text: 'test', normalized_english: 'test' },
      createdAt: new Date().toISOString(),
      status: 'PENDING_SEND',
    });
    expect(await listPendingSubmissions('http://10.0.2.2:5050')).toHaveLength(0);

    await purgeOriginState('http://127.0.0.1:5050');
    expect(await getTicketToken('http://127.0.0.1:5050', 'GRV-00801')).toBeNull();
    expect(await getTicketToken('http://10.0.2.2:5050', 'GRV-00801')).toBe('tok-emu');
  });

  it('coalesces concurrent initSecureStorage() calls to a single shared promise', async () => {
    const [a, b, c] = await Promise.all([
      initSecureStorage(),
      initSecureStorage(),
      initSecureStorage(),
    ]);
    expect(a).toEqual(b);
    expect(b).toEqual(c);
  });

  it('retains all 30 saved ticket access tokens without silently deleting older credentials', async () => {
    const origin = 'http://127.0.0.1:5050';
    for (let i = 1; i <= 30; i += 1) {
      const gid = `GRV-${String(i).padStart(5, '0')}`;
      await saveTicketToken(origin, gid, `tok-${i}`);
    }
    const ids = await listSavedTicketIds(origin);
    expect(ids).toHaveLength(30);
    // Oldest & newest tokens must both remain intact
    expect(await getTicketToken(origin, 'GRV-00001')).toBe('tok-1');
    expect(await getTicketToken(origin, 'GRV-00005')).toBe('tok-5');
    expect(await getTicketToken(origin, 'GRV-00026')).toBe('tok-26');
    expect(await getTicketToken(origin, 'GRV-00030')).toBe('tok-30');

    // Explicit single-ticket removal removes only that ticket
    await removeTicketToken(origin, 'GRV-00015');
    expect(await listSavedTicketIds(origin)).toHaveLength(29);
    expect(await getTicketToken(origin, 'GRV-00001')).toBe('tok-1');
    expect(await getTicketToken(origin, 'GRV-00015')).toBeNull();
    expect(await getTicketToken(origin, 'GRV-00030')).toBe('tok-30');
  });
});
