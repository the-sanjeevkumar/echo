// Where Echo keeps everything: one visible folder, ~/Echo, with Agents/, Skills/ and Data/ (settings, memory,
// chats, logs, usage, jobs, MCP servers, sync state, catalogs). Sign-in stays in ~/.gg/auth.json (shared with GG Coder).
// ECHO_DATA_DIR (tests and benchmarks) stands in for the home folder, so they exercise the same paths.
import os from 'node:os';
import path from 'node:path';

export const baseDir = (env = process.env) => env.ECHO_DATA_DIR || os.homedir();
// The folder in use: ~/Echo.
export const echoDir = (env = process.env) => path.join(baseDir(env), 'Echo');

/** Every path: `base` holds Echo/, and `root`, when given, is the folder to use instead of <base>/Echo. */
export function layout(base, root = path.join(base, 'Echo')) {
  return { root, dir: path.join(root, 'Data'), config: path.join(root, 'Data', 'settings.json') };
}

const cache = new Map();
/** Paths for the current home (or ECHO_DATA_DIR), resolved once per folder. */
export function dataPaths(env = process.env) {
  const base = baseDir(env);
  if (!cache.has(base)) {
    const L = layout(base);
    cache.set(base, { root: L.root, dir: L.dir, config: L.config });
  }
  return cache.get(base);
}

const here = dataPaths();
export const ECHO_DIR = here.root;
export const DATA_DIR = here.dir;
export const CONFIG_PATH = here.config;
