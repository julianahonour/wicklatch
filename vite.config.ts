import { defineConfig, loadEnv } from 'vite';
import type { Plugin, PreviewServer, ViteDevServer } from 'vite';
import inspect from './api/inspect.ts';
import market from './api/market.ts';
import { loadPhoenixRecorded } from './src/server/phoenix-recorded.ts';
import { loadRecorded } from './src/server/recorded.ts';

function inspectionApi(): Plugin {
  const mount = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use('/api/market', (request, response) => { void market(request, response); });
    server.middlewares.use('/api/inspect', (request, response) => {
      void inspect(request, response);
    });
  };
  return { name: 'wicklatch-inspection-api', configureServer: mount, configurePreviewServer: mount };
}

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of ['HELIUS_API_KEY', 'HELIUS_RPC_URL', 'ORBITFLARE_RPC_URL']) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }
  return {
    define: { __RECORDED__: JSON.stringify(loadRecorded()), __PHOENIX_RECORDED__: JSON.stringify(await loadPhoenixRecorded()) },
    plugins: [
      inspectionApi(),
      {
        name: 'wicklatch-release-metadata',
        transformIndexHtml(html: string) {
          const hash = process.env.WICKLATCH_SOURCE_COMMIT || process.env.VERCEL_GIT_COMMIT_SHA || '';
          const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL || '';
          let output = html;
          if (/^[a-f0-9]{40}$/.test(hash)) {
            output = output.replace('</head>', `  <meta name="wicklatch-commit" content="${hash}">\n  </head>`);
          }
          if (/^[a-z0-9][a-z0-9.-]+$/i.test(domain)) {
            output = output.replace('content="/brand/social.png"', `content="https://${domain}/brand/social.png"`);
          }
          return output;
        },
      },
    ],
  };
});
