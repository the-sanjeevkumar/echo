// Where Echo keeps its data: ~/Echo/Data, or <ECHO_DATA_DIR>/Echo/Data in tests. A fresh start: nothing is moved
// from an older app's folder, and the folders are only made when something is first saved.
// Every case uses its own temp folders. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'echo-datadir-test-'));
process.env.ECHO_DATA_DIR = path.join(TMP, 'import');
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
const { baseDir, echoDir, layout, dataPaths, DATA_DIR, CONFIG_PATH, ECHO_DIR } = await import('../datadir.mjs');

assert.equal(ECHO_DIR, path.join(TMP, 'import', 'Echo'), 'ECHO_DATA_DIR stands in for the home folder');
assert.equal(DATA_DIR, path.join(TMP, 'import', 'Echo', 'Data'));
assert.equal(CONFIG_PATH, path.join(DATA_DIR, 'settings.json'));

// A fresh install: nothing is created just by asking where things go.
assert.ok(!fs.existsSync(ECHO_DIR), 'nothing is created until something is saved');
assert.equal(baseDir({}), os.homedir(), 'the home folder when ECHO_DATA_DIR is unset');
assert.equal(echoDir({}), path.join(os.homedir(), 'Echo'));
assert.deepEqual(layout('/home/me'), {
  root: path.join('/home/me', 'Echo'),
  dir: path.join('/home/me', 'Echo', 'Data'),
  config: path.join('/home/me', 'Echo', 'Data', 'settings.json'),
});

// dataPaths resolves once per folder.
const p = dataPaths({ ECHO_DATA_DIR: path.join(TMP, 'env') });
assert.equal(p.dir, path.join(TMP, 'env', 'Echo', 'Data'));
assert.equal(dataPaths({ ECHO_DATA_DIR: path.join(TMP, 'env') }), p, 'resolved once');

// An older app's folders are left alone: Echo never renames or copies them.
{
  const home = path.join(TMP, 'old');
  fs.mkdirSync(path.join(home, 'Jarvis', 'Data'), { recursive: true });
  fs.mkdirSync(path.join(home, 'Roamies', 'Data'), { recursive: true });
  fs.mkdirSync(path.join(home, '.gg', 'sidekick'), { recursive: true });
  const q = dataPaths({ ECHO_DATA_DIR: home });
  assert.equal(q.dir, path.join(home, 'Echo', 'Data'));
  assert.ok(fs.existsSync(path.join(home, 'Jarvis', 'Data')), 'the old Jarvis folder stays as it was');
  assert.ok(fs.existsSync(path.join(home, 'Roamies', 'Data')), 'the old Roamies folder stays as it was');
  assert.ok(fs.existsSync(path.join(home, '.gg', 'sidekick')), 'the old sidekick folder stays as it was');
  assert.ok(!fs.existsSync(path.join(home, 'Echo')), 'and nothing is made at ~/Echo yet');
}
console.log('datadir tests: passed');
