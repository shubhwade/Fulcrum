/** Where the site and the repository live. */
export const SITE_URL = 'https://fulccrum.vercel.app';
export const REPO_URL = 'https://github.com/shubhwade/fulcrum';

/** Latest released engine. A test keeps it equal to `packages/engine/package.json`. */
export const ENGINE_VERSION = '0.2.0';
export const INSTALL_COMMAND = `npm install ${REPO_URL}/releases/download/v${ENGINE_VERSION}/fulcrum-engine-${ENGINE_VERSION}.tgz`;
