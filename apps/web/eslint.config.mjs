// @ts-check
import nextVitals from 'eslint-config-next/core-web-vitals';
import root from '../../eslint.config.mjs';

// Root (typescript-eslint) config comes last so its parser and strict rules win.
const config = [...nextVitals, ...root, { ignores: ['.next/**', 'next-env.d.ts'] }];
export default config;
