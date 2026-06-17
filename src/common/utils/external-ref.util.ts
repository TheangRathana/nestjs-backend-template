import { randomUUID } from 'crypto';

export function generateExternalRef(userId: string): string {
  const shortUserId = userId.slice(-6).toUpperCase();
  const timestamp = Date.now();
  const random = randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `SUB-${shortUserId}-${timestamp}-${random}`;
}
