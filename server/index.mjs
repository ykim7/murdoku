import { createServer } from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, 'data', 'puzzles');
const PORT = Number(process.env.PORT || 3001);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function slugify(value) {
  return (
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'puzzle'
  );
}

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function listPuzzles() {
  await ensureDataDir();
  const entries = await fs.readdir(DATA_DIR);
  const puzzles = [];
  for (const entry of entries) {
    if (!entry.endsWith('.json')) continue;
    try {
      puzzles.push(JSON.parse(await fs.readFile(path.join(DATA_DIR, entry), 'utf8')));
    } catch {
      // skip unreadable files
    }
  }
  return puzzles.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
}

function sendJson(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', ...CORS });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : null;
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    res.end();
    return;
  }

  const pathname = new URL(req.url, 'http://localhost').pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/puzzles') {
      sendJson(res, 200, await listPuzzles());
      return;
    }

    if (req.method === 'POST' && pathname === '/api/puzzles') {
      const puzzle = await readBody(req);
      if (!puzzle || typeof puzzle !== 'object') {
        sendJson(res, 400, { error: 'Invalid puzzle body' });
        return;
      }
      await ensureDataDir();
      const filename = `${slugify(puzzle.id)}.json`;
      await fs.writeFile(path.join(DATA_DIR, filename), JSON.stringify(puzzle, null, 2), 'utf8');
      sendJson(res, 200, puzzle);
      return;
    }

    const match = pathname.match(/^\/api\/puzzles\/(.+)$/);
    if (req.method === 'DELETE' && match) {
      const filename = `${slugify(decodeURIComponent(match[1]))}.json`;
      try {
        await fs.unlink(path.join(DATA_DIR, filename));
        sendJson(res, 200, { ok: true });
      } catch {
        sendJson(res, 404, { error: 'Not found' });
      }
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, () => {
  console.log(`[murdoku] puzzle API ready at http://localhost:${PORT}`);
});
