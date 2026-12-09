import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { levels, copyWorld } from './levels.js';
import { ProgramError, runProgram } from './engine.js';

const app = express();
const port = Number(process.env.PORT) || 3000;
const webDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web');

app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.get('/api/levels', (_request, response) => {
  response.json(levels.map(({ id, name, story, world }) => ({
    id,
    name,
    story,
    world: copyWorld(world)
  })));
});

function validWorld(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (!Number.isInteger(value.karelX) || value.karelX < 0 || value.karelX > 9) return false;
  if (!Number.isInteger(value.karelY) || value.karelY < 0 || value.karelY > 9) return false;
  if (!Number.isInteger(value.direction) || value.direction < 0 || value.direction > 3) return false;
  if (!Array.isArray(value.beepers) || value.beepers.some((key) => !Number.isInteger(key) || key < 0 || key > 99)) return false;
  if (!Array.isArray(value.walls)) return false;
  return value.walls.every((wall) => {
    if (typeof wall !== 'string') return false;
    const match = /^(V|H):(\d+):(\d+)$/.exec(wall);
    if (!match) return false;
    const x = Number(match[2]);
    const y = Number(match[3]);
    return match[1] === 'V' ? x >= 0 && x <= 10 && y >= 0 && y <= 9 : x >= 0 && x <= 9 && y >= 0 && y <= 10;
  });
}

app.post('/api/run', (request, response) => {
  const { source, levelId, world } = request.body ?? {};
  const level = levels.find((candidate) => candidate.id === levelId);
  if (!level) {
    response.status(400).json({ error: 'Select a valid level.' });
    return;
  }
  if (world !== undefined && !validWorld(world)) {
    response.status(400).json({ error: 'The edited world contains invalid coordinates or walls.' });
    return;
  }
  try {
    response.json(runProgram(source, level, world ?? level.world));
  } catch (error) {
    const status = error instanceof ProgramError ? 400 : 422;
    response.status(status).json({
      error: error.message || 'Program execution failed.',
      frames: error.frames ?? [],
      steps: error.steps ?? 0
    });
  }
});

app.use(express.static(path.join(webDirectory, 'dist')));
app.get('*path', (_request, response) => {
  response.sendFile(path.join(webDirectory, 'dist', 'index.html'));
});

app.use((error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const status = error.type === 'entity.too.large' ? 413 : error.type === 'entity.parse.failed' ? 400 : 500;
  console.error(error);
  response.status(status).json({
    error: status === 500 ? 'The server could not complete the request.' : error.message
  });
});

app.listen(port, () => {
  console.log(`Karel server listening on http://localhost:${port}`);
});
