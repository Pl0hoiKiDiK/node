import { ConfigService } from '@nestjs/config';
import { resolve } from 'node:path';

export function getMaxFileSize(config: ConfigService): number {
  const value = Number(config.get<string>('MAX_FILE_SIZE') || 10 * 1024 * 1024);
  if (!Number.isSafeInteger(value) || value < 1 || value > 50 * 1024 * 1024) {
    throw new Error('MAX_FILE_SIZE must be between 1 and 52428800 bytes');
  }
  return value;
}

export function getUploadPath(config: ConfigService): string {
  return resolve(config.get<string>('UPLOAD_PATH') || './uploads');
}
