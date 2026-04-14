import 'dotenv/config';

import { fileURLToPath } from 'node:url';

import { generateOccasionsConfig } from './seedWardrobe.mjs';

const isMain = process.argv[1] === fileURLToPath(import.meta.url);

if (isMain) {
  generateOccasionsConfig().catch((error) => {
    console.error(error.message || error);
    process.exit(1);
  });
}
