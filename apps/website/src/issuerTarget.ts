import { demoOrigin } from './demoEnvironment';

// Frontend prototype handoff only. A production session must come from the auth service.
export function issuerHomeUrl(): string {
  const demo = demoOrigin(import.meta.env.VITE_DEMO_ISSUER_PORT);
  if (demo) return demo + '/issuer?closureDemo=normal';
  const configured = import.meta.env.VITE_ISSUER_ORIGIN?.trim();
  const origin = configured || 'http://127.0.0.1:5174';
  return new URL('/', origin).href;
}
