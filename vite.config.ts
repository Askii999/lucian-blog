import tailwindcss from '@tailwindcss/postcss';
import vinext from 'vinext';
import {defineConfig, type Connect} from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { cloudflare } from '@cloudflare/vite-plugin';

// The preview soundtrack stays outside public/ and the Cloudflare build.
function localMusic({ middlewares }: { middlewares: Connect.Server }) {
  const file = '.local/seabed-bgm30.ogg';
  let packed: Buffer | undefined;
  middlewares.use('/__local/score', (req, res) => {
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '');
    if (!local || !existsSync(file) || !['GET', 'HEAD'].includes(req.method ?? '')) {
      res.writeHead(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Content-Type', 'application/octet-stream');
    if (req.method === 'HEAD') res.end();
    else res.end(packed ??= gzipSync(readFileSync(file), { level: 1 }));
  });
}

export default defineConfig({
  css:{postcss:{plugins:[tailwindcss()]}},
  plugins:[
    { name: 'local-music', enforce: 'pre', configureServer: localMusic, configurePreviewServer: localMusic },
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
  server:{host:'127.0.0.1',port:3000,fs:{deny:['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**']}}
});
