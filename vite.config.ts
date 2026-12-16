import type { IncomingMessage, ServerResponse } from 'node:http';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

async function readRequestBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function atelierProviderProxyPlugin(): Plugin {
  return {
    name: 'atelier-provider-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';

        if (url === '/api/provider-status') {
          sendJson(res, 200, {
            google: Boolean(process.env.GEMINI_API_KEY),
            openai: Boolean(process.env.OPENAI_API_KEY),
            replicate: Boolean(process.env.REPLICATE_API_TOKEN),
          });
          return;
        }

        let targetUrl: string | null = null;
        const forwardHeaders: Record<string, string> = {};

        if (url.startsWith('/api/google/')) {
          const rest = url.slice('/api/google/'.length);
          targetUrl = `https://generativelanguage.googleapis.com/${rest}`;
          const clientKey = req.headers['x-goog-api-key'];
          const key =
            (typeof clientKey === 'string' && clientKey.trim()) ||
            process.env.GEMINI_API_KEY ||
            '';
          if (!key) {
            sendJson(res, 401, {
              error: {
                message:
                  'Missing Google Gemini API key. Save GEMINI_API_KEY via credential prompt or enter a key in Ledger & Guardrails.',
              },
            });
            return;
          }
          forwardHeaders['x-goog-api-key'] = key;
        } else if (url.startsWith('/api/openai/')) {
          const rest = url.slice('/api/openai/'.length);
          targetUrl = `https://api.openai.com/${rest}`;
          const clientAuth = req.headers.authorization;
          const auth =
            (typeof clientAuth === 'string' && clientAuth.trim()) ||
            (process.env.OPENAI_API_KEY ? `Bearer ${process.env.OPENAI_API_KEY}` : '');
          if (!auth) {
            sendJson(res, 401, {
              error: { message: 'Missing OpenAI API key.' },
            });
            return;
          }
          forwardHeaders.Authorization = auth;
        } else if (url.startsWith('/api/replicate/')) {
          const rest = url.slice('/api/replicate/'.length);
          targetUrl = `https://api.replicate.com/${rest}`;
          const clientAuth = req.headers.authorization;
          const auth =
            (typeof clientAuth === 'string' && clientAuth.trim()) ||
            (process.env.REPLICATE_API_TOKEN ? `Bearer ${process.env.REPLICATE_API_TOKEN}` : '');
          if (!auth) {
            sendJson(res, 401, {
              error: { message: 'Missing Replicate API token.' },
            });
            return;
          }
          forwardHeaders.Authorization = auth;
          if (typeof req.headers.prefer === 'string') {
            forwardHeaders.Prefer = req.headers.prefer;
          }
        }

        if (!targetUrl) {
          next();
          return;
        }

        try {
          const method = req.method || 'GET';
          const contentType = req.headers['content-type'];
          if (typeof contentType === 'string') {
            forwardHeaders['Content-Type'] = contentType;
          }
          const body =
            method === 'GET' || method === 'HEAD' ? undefined : await readRequestBody(req);

          const upstream = await fetch(targetUrl, {
            method,
            headers: forwardHeaders,
            body: body && body.length > 0 ? new Uint8Array(body) : undefined,
          });

          res.statusCode = upstream.status;
          const ct = upstream.headers.get('content-type');
          if (ct) res.setHeader('Content-Type', ct);
          const buf = Buffer.from(await upstream.arrayBuffer());
          res.end(buf);
        } catch (err) {
          sendJson(res, 502, {
            error: {
              message: err instanceof Error ? err.message : 'Upstream proxy request failed.',
            },
          });
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), atelierProviderProxyPlugin()],
});
