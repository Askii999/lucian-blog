import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function writeGenerated(path, data) {
  const bytes = Buffer.from(data);
  if (existsSync(path) && readFileSync(path).equals(bytes)) return;
  mkdirSync(dirname(path), { recursive: true });
  const pending = path + '.' + randomUUID() + '.tmp';
  try {
    writeFileSync(pending, bytes);
    renameSync(pending, path);
  } finally {
    rmSync(pending, { force: true });
  }
}
