import { defineConfig } from 'vite'
import path from 'path'
import fs from 'fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Connect, ViteDevServer } from 'vite'
import imageProxy from './api/image-proxy'
import { socialPostsPlugin } from './src/tools/social-media-post/dev-api'

/**
 * Per-person versions of video templates (dev server only, so their details never ship).
 * A project opts in with `"variants": { "dir": "output/hires", "renderName": "welcome-{id}" }` in its meta.json;
 * each JSON file in that dir is one variant's composition variables.
 *   GET /api/video/variants                                → { [projectId]: { dir, renderName, items: [{ id, variables }] } }
 *   GET /video-projects/<id>/index.html?variant=<variant>  → the composition with window.__hfVariables injected
 */
function videoVariantsPlugin() {
  const projectsDir = path.resolve(__dirname, 'public/video-projects');
  const SLUG = /^[a-z0-9][a-z0-9-]*$/i;

  type VariantConfig = { dir: string; renderName: string };
  const configFor = (id: string): VariantConfig | null => {
    try {
      const meta = JSON.parse(fs.readFileSync(path.join(projectsDir, id, 'meta.json'), 'utf8'));
      const v = typeof meta.variants === 'string' ? { dir: meta.variants } : meta.variants;
      if (!v?.dir) return null;
      return { dir: path.resolve(__dirname, v.dir), renderName: v.renderName ?? `${id}-{id}` };
    } catch {
      return null;
    }
  };
  const readVariables = (dir: string, variant: string) =>
    JSON.parse(fs.readFileSync(path.join(dir, `${variant}.json`), 'utf8')) as Record<string, unknown>;

  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');

    if (url.pathname === '/api/video/variants') {
      const out: Record<string, unknown> = {};
      for (const id of fs.readdirSync(projectsDir)) {
        const config = configFor(id);
        if (!config || !fs.existsSync(config.dir)) continue;
        const items = fs
          .readdirSync(config.dir)
          .filter((f) => f.endsWith('.json'))
          .map((f) => f.slice(0, -5))
          .filter((v) => SLUG.test(v))
          .sort()
          .flatMap((v) => {
            try {
              return [{ id: v, variables: readVariables(config.dir, v) }];
            } catch {
              return [];
            }
          });
        out[id] = { dir: path.relative(__dirname, config.dir), renderName: config.renderName, items };
      }
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(out));
      return;
    }

    const match = /^\/video-projects\/([^/]+)\/index\.html$/.exec(url.pathname);
    const variant = url.searchParams.get('variant');
    if (!match || !variant) return next();
    const config = configFor(match[1]);
    if (!config || !SLUG.test(variant)) return next();
    try {
      const vars = JSON.stringify(readVariables(config.dir, variant)).replace(/</g, '\\u003c');
      const html = fs
        .readFileSync(path.join(projectsDir, match[1], 'index.html'), 'utf8')
        .replace(/<head>/i, `<head>\n    <script>window.__hfVariables = ${vars};</script>`);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(html);
    } catch {
      res.statusCode = 404;
      res.end('Unknown variant');
    }
  };

  return {
    name: 'video-variants',
    configureServer(server) { server.middlewares.use(handler); },
  };
}

/**
 * Rendered videos for the Video tab's download button (dev server only: renders stay in the gitignored output/).
 *   HEAD /api/video/render/<name>.mp4             → 200 with Content-Length when output/video/<name>.mp4 exists, else 404
 *   GET  /api/video/render/<name>.mp4?download=1  → the file, as an attachment
 */
function videoRendersPlugin() {
  const rendersDir = path.resolve(__dirname, 'output/video');
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const match = /^\/api\/video\/render\/([a-z0-9][a-z0-9-]*)\.mp4$/i.exec(url.pathname);
    if (!match) return next();
    const file = path.join(rendersDir, `${match[1]}.mp4`);
    const stat = fs.existsSync(file) ? fs.statSync(file) : null;
    if (!stat?.isFile()) {
      res.statusCode = 404;
      res.end('Not rendered yet');
      return;
    }
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Length', String(stat.size));
    res.setHeader('Last-Modified', stat.mtime.toUTCString());
    res.setHeader('Cache-Control', 'no-store');
    if (url.searchParams.has('download')) res.setHeader('Content-Disposition', `attachment; filename="${match[1]}.mp4"`);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(file).pipe(res);
  };
  return {
    name: 'video-renders',
    configureServer(server: ViteDevServer) { server.middlewares.use(handler); },
  };
}

/**
 * Write-back for the Content tab (dev server only, so the deployed site stays read-only).
 * Both edit a markdown file under content/ in place; Vite then hot-reloads the tab from it.
 *   POST /api/content/checklist { path, line, source, checked } → ticks or unticks one `- [ ]` line
 *   POST /api/content/status    { path, status }                → sets `status:` in the frontmatter
 */
function contentWritePlugin() {
  const contentDir = path.resolve(__dirname, 'content');
  const STATUSES = ['draft', 'review', 'locked', 'done', 'blocked', 'archived'];

  const readBody = (req: Connect.IncomingMessage) =>
    new Promise<Record<string, unknown>>((resolve, reject) => {
      let data = '';
      req.on('data', (chunk) => (data += chunk));
      req.on('end', () => {
        try {
          resolve(JSON.parse(data || '{}'));
        } catch (err) {
          reject(err);
        }
      });
      req.on('error', reject);
    });

  /** The file, only if it's a .md inside content/. */
  const resolveDoc = (rel: unknown) => {
    if (typeof rel !== 'string' || !rel.endsWith('.md')) return null;
    const abs = path.resolve(__dirname, rel);
    return abs.startsWith(contentDir + path.sep) && fs.existsSync(abs) ? abs : null;
  };

  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/content/')) return next();
    const fail = (status: number, message: string) => {
      res.statusCode = status;
      res.end(message);
    };
    // GET /api/content/jpg?path=content/<campaign>/…: an image under public/content/ as a JPG download, made on the
    // fly. The campaigns keep their images as WebP; the Content tab's JPG links use this.
    if (url.pathname === '/api/content/jpg' && req.method === 'GET') {
      const contentPublic = path.resolve(__dirname, 'public', 'content');
      const image = path.resolve(__dirname, 'public', url.searchParams.get('path') ?? '');
      if (!image.startsWith(contentPublic + path.sep) || !/\.(webp|png|jpe?g)$/i.test(image) || !fs.existsSync(image)) {
        return fail(404, 'No such image');
      }
      const sharp = (await import('sharp')).default;
      const jpg = await sharp(image).flatten({ background: '#ffffff' }).jpeg({ quality: 92, mozjpeg: true }).toBuffer();
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', `attachment; filename="${path.basename(image).replace(/\.\w+$/, '')}.jpg"`);
      res.end(jpg);
      return;
    }
    if (req.method !== 'POST') return fail(405, 'POST only');

    let body: Record<string, unknown>;
    try {
      body = await readBody(req);
    } catch {
      return fail(400, 'Body is not JSON');
    }
    const file = resolveDoc(body.path);
    if (!file) return fail(400, 'Not a markdown file under content/');
    const text = fs.readFileSync(file, 'utf8');
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const lines = text.split(eol);

    if (url.pathname === '/api/content/checklist') {
      const i = Number(body.line) - 1;
      // The line must still be the one that was clicked, or the file changed underneath.
      if (!Number.isInteger(i) || lines[i] !== body.source) return fail(409, 'The file changed; try again');
      lines[i] = lines[i].replace(/\[( |x|X)\]/, body.checked ? '[x]' : '[ ]');
    } else if (url.pathname === '/api/content/take') {
      // Picks one of a photo's takes: its `Image:` line becomes one of the files on its `Takes:` line.
      const i = Number(body.line) - 1;
      if (!Number.isInteger(i) || lines[i] !== body.source) return fail(409, 'The file changed; try again');
      let end = i + 1;
      while (end < lines.length && /^(\s{2,}|\t)\S/.test(lines[end]) && !/^\s*[-*] \[/.test(lines[end])) end++;
      const block = lines.slice(i + 1, end);
      const takes = block.find((l) => /^\s*Takes:/i.test(l))?.replace(/^\s*Takes:/i, '').split(',').map((s) => s.trim()) ?? [];
      if (typeof body.file !== 'string' || !takes.includes(body.file)) return fail(400, 'Not one of its takes');
      const at = block.findIndex((l) => /^\s*Image:/i.test(l));
      if (at < 0) return fail(400, 'No Image: line');
      lines[i + 1 + at] = lines[i + 1 + at].replace(/(Image:\s*).*/i, `$1${body.file}`);
    } else if (url.pathname === '/api/content/status') {
      if (!STATUSES.includes(body.status as string)) return fail(400, 'Unknown status');
      const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
      if (end < 0) return fail(400, 'No frontmatter');
      const at = lines.slice(1, end).findIndex((l) => /^status:/.test(l));
      if (at >= 0) lines[at + 1] = `status: ${body.status}`;
      else lines.splice(end, 0, `status: ${body.status}`);
    } else {
      return fail(404, 'Unknown route');
    }

    fs.writeFileSync(file, lines.join(eol));
    res.setHeader('Content-Type', 'application/json');
    res.end('{"ok":true}');
  };

  return {
    name: 'content-write',
    configureServer(server) { server.middlewares.use(handler); },
  };
}

/**
 * The photos /trash shows: every `Image:` in content/<campaign>/trash.md, as paths under public/
 * (content/<campaign>/photos/<file>), read the same way as src/tools/trash/app/App.tsx.
 */
function trashPhotos(root: string): string[] {
  const contentDir = path.join(root, 'content');
  if (!fs.existsSync(contentDir)) return [];
  return fs.readdirSync(contentDir).flatMap((campaign) => {
    const file = path.join(contentDir, campaign, 'trash.md');
    if (!fs.existsSync(file)) return [];
    return [...fs.readFileSync(file, 'utf8').matchAll(/^\s+Image:\s*(\S+)/gm)].map((m) =>
      path.join('content', campaign, 'photos', m[1]),
    );
  });
}

/**
 * Keeps the local-only tools' files out of the deployed build. Vite copies all of public/ into dist/; this removes
 * the Video tab's projects, the Content tab's campaign media and the old storyboard pages once the build is
 * written. Their routes are dev-only too (src/router/index.tsx), so the dev server is the only place they exist.
 * /trash is live, so the photos it lists are put back after public/content goes.
 */
function localOnlyPublicDirs() {
  const dirs = ['video-projects', 'content', 'storyboards'];
  let root = '';
  let outDir = '';
  return {
    name: 'local-only-public-dirs',
    apply: 'build' as const,
    configResolved(config: { root: string; build: { outDir: string } }) {
      root = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      for (const dir of dirs) fs.rmSync(path.join(outDir, dir), { recursive: true, force: true });
      for (const photo of trashPhotos(root)) {
        const from = path.join(root, 'public', photo);
        if (!fs.existsSync(from)) continue;
        const to = path.join(outDir, photo);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
      }
    },
  };
}

/**
 * The image-by-link API in dev: GET /api/render/<id>.jpg?… and GET /api/images?q=…, the Vercel functions
 * themselves loaded through Vite's SSR loader, so Playwright stays out of the config bundle and `vite build`.
 * Not in preview; there, use `vercel dev`.
 */
function renderApiPlugin() {
  const routes: [RegExp, string][] = [
    [/^\/api\/render\//, path.resolve(__dirname, 'api/render/[id].ts')],
    [/^\/api\/images(\?|$)/, path.resolve(__dirname, 'api/images.ts')],
  ];
  return {
    name: 'render-api',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const file = routes.find(([pattern]) => pattern.test(req.url ?? ''))?.[1];
        if (!file) return next();
        try {
          const mod = await server.ssrLoadModule(file);
          await mod.default(req, res);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

/** api/image-proxy.ts itself, in dev and preview (it only needs Node, so it bundles into the config). */
function imageProxyPlugin() {
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url?.startsWith('/api/image-proxy')) return next();
    imageProxy(req, res);
  };

  return {
    name: 'image-proxy',
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), imageProxyPlugin(), renderApiPlugin(), videoVariantsPlugin(), videoRendersPlugin(), contentWritePlugin(), socialPostsPlugin(path.resolve(__dirname, 'output/social')), localOnlyPublicDirs()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router'],
          'vendor-dnd': ['react-dnd', 'react-dnd-html5-backend'],
          'vendor-export': ['html2canvas', 'dom-to-image-more', 'modern-screenshot'],
        },
      },
    },
  },
})
