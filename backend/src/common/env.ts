import { config } from 'dotenv';
import { resolve } from 'path';

/** Carga el .env de la raíz  (backend/src/common -> backend/.env). */
export function loadEnv(): void {
  config({ path: resolve(__dirname, '../../.env') });
}
