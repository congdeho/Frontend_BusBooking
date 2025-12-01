import { Client as StompClient } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const API_BASE = (import.meta.env.VITE_API_BASE || 'http://localhost:8080').replace(/\/$/, '');
export const HOLD_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes (backend TTL)

function genUuid() {
  return 'tab-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export function getHolderId() {
  try {
    let id = sessionStorage.getItem('holderId');
    if (!id) {
      id = genUuid();
      sessionStorage.setItem('holderId', id);
    }
    return id;
  } catch (e) {
    return genUuid();
  }
}

/**
 * Create and activate a STOMP client using SockJS
 * opts:
 *  - token: optional JWT for Authorization header
 *  - onConnect(client)
 *  - onDisconnect(ev)
 *  - debug: boolean
 */
export function createStompClient(opts = {}) {
  const { token, onConnect, onDisconnect, debug = false } = opts;
  const socketUrl = `${API_BASE}/ws/seats`;
  const client = new StompClient({
    webSocketFactory: () => new SockJS(socketUrl),
    reconnectDelay: 5000,
    heartbeatIncoming: 0,
    heartbeatOutgoing: 20000,
    debug: debug ? (m) => console.debug('[STOMP]', m) : () => {},
  });

  client.onConnect = (frame) => {
    if (onConnect) onConnect(client);
  };
  client.onStompError = (frame) => {
    console.error('STOMP error', frame);
  };
  client.onWebSocketClose = (ev) => {
    if (onDisconnect) onDisconnect(ev);
    console.warn('WebSocket closed', ev);
  };
  client.onWebSocketError = (ev) => console.error('WebSocket error', ev);

  const connectHeaders = {};
  if (token) connectHeaders.Authorization = `Bearer ${token}`;

  client.activate({ connectHeaders });
  return client;
}

export function publishHold(client, scheduleId, seatId, holderId) {
  if (!client || !client.publish) {
    console.warn('STOMP client not ready - cannot publish hold');
    return;
  }
  const body = JSON.stringify({ scheduleId: Number(scheduleId), seatId: Number(seatId), holderId });
  try {
    client.publish({ destination: '/app/hold-seat', body, headers: { 'content-type': 'application/json' } });
  } catch (e) { console.error('publishHold error', e); }
}

export function publishRelease(client, scheduleId, seatId, holderId) {
  if (!client || !client.publish) return;
  const body = JSON.stringify({ scheduleId: Number(scheduleId), seatId: Number(seatId), holderId });
  try {
    client.publish({ destination: '/app/release-seat', body, headers: { 'content-type': 'application/json' } });
  } catch (e) { console.error('publishRelease error', e); }
}

export function publishBookedSeats(client, scheduleId, seatIds = []) {
  if (!client || !client.publish) return;
  const body = JSON.stringify({ scheduleId: Number(scheduleId), seatIds: seatIds.map(Number) });
  try {
    client.publish({ destination: '/app/booked-seats', body, headers: { 'content-type': 'application/json' } });
  } catch (e) { console.error('publishBookedSeats error', e); }
}

export default {
  createStompClient,
  getHolderId,
  publishHold,
  publishRelease,
  publishBookedSeats,
  HOLD_TIMEOUT_MS
};
