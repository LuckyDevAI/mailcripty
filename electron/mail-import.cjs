// Local-only, bounded SSD reader. No arbitrary renderer paths, symlinks or plaintext checkpoints.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const BLOCK = 5 * 1024 * 1024;
const MAX = 100 * 1024 * 1024;
const SEP = /^From \S+ (?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) /;

async function* walk(root, relative = '', depth = 0) {
  if (depth > 32) throw new Error('Troppe sottocartelle');
  const directory = await fs.opendir(path.join(root, relative));
  for await (const entry of directory) {
    if (entry.isSymbolicLink()) continue;
    const name = path.join(relative, entry.name);
    if (entry.isDirectory()) yield* walk(root, name, depth + 1);
    else if (entry.isFile() && /\.(eml|mbox)$/i.test(name)) yield name;
  }
}
async function* mboxRanges(file) {
  const handle = await fs.open(file, 'r');
  let position = 0, carry = Buffer.alloc(0), carryStart = 0, start = null;
  try {
    const buffer = Buffer.alloc(65536);
    while (true) {
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, position);
      if (!bytesRead) break;
      position += bytesRead;
      carry = Buffer.concat([carry, buffer.subarray(0, bytesRead)]);
      let newline;
      while ((newline = carry.indexOf(10)) >= 0) {
        const line = carry.subarray(0, newline + 1);
        if (SEP.test(line.toString('latin1'))) {
          if (start !== null && carryStart > start) yield { start, length: carryStart - start };
          start = carryStart + line.length;
        }
        carryStart += line.length;
        carry = carry.subarray(line.length);
      }
      // A pathological unbroken line must not cause unbounded RAM use.
      if (carry.length > 1024 * 1024) throw new Error('MBOX: riga oltre 1 MB; esporta in EML');
    }
    if (start !== null && position > start) yield { start, length: position - start };
    else if (start === null && position) throw new Error('MBOX non riconosciuto');
  } finally { await handle.close(); }
}
async function* descriptors(root) {
  for await (const relative of walk(root)) {
    const file = path.join(root, relative);
    const stat = await fs.stat(file);
    if (/\.eml$/i.test(file)) yield { relative, start: 0, length: stat.size, mbox: false, stamp: `${stat.size}:${stat.mtimeMs}:${stat.ino}` };
    else for await (const range of mboxRanges(file)) yield { relative, ...range, mbox: true, stamp: `${stat.size}:${stat.mtimeMs}:${stat.ino}` };
  }
}
async function readRange(root, descriptor, offset, length) {
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isInteger(length) || length < 1 || length > BLOCK || offset + length > descriptor.length) throw new Error('Blocco non valido');
  const file = path.join(root, descriptor.relative);
  const real = await fs.realpath(file);
  const relative = path.relative(root, real);
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Percorso non autorizzato');
  const handle = await fs.open(real, 'r');
  try {
    const stat = await handle.stat();
    if (descriptor.stamp && `${stat.size}:${stat.mtimeMs}:${stat.ino}` !== descriptor.stamp) throw new Error('Il file sul SSD è cambiato; seleziona nuovamente la cartella');
    const buffer = Buffer.alloc(length);
    let read = 0;
    while (read < length) {
      const { bytesRead } = await handle.read(buffer, read, length - read, descriptor.start + offset + read);
      if (!bytesRead) throw new Error('SSD scollegato o file incompleto');
      read += bytesRead;
    }
    return buffer;
  } finally { await handle.close(); }
}
async function identify(root, descriptor) {
  if (descriptor.length < 1 || descriptor.length > MAX) throw new Error(`Messaggio oltre 100 MB o vuoto: ${descriptor.relative}`);
  const stat = await fs.stat(path.join(root, descriptor.relative));
  const stamp = `${stat.size}:${stat.mtimeMs}:${stat.ino}`;
  if (descriptor.stamp && descriptor.stamp !== stamp) throw new Error('Il file sul SSD è cambiato');
  descriptor.stamp = stamp;
  const hash = crypto.createHash('sha256');
  for (let offset = 0; offset < descriptor.length; offset += BLOCK) hash.update(await readRange(root, descriptor, offset, Math.min(BLOCK, descriptor.length - offset)));
  return hash.digest('hex');
}
function trustedSender(event, contents, origin) {
  return event.sender === contents && event.senderFrame === contents.mainFrame && new URL(event.senderFrame.url).origin === origin;
}
function installMailImport({ ipcMain, dialog, safeStorage, app, getWindow, origin }) {
  const canEncrypt = () => safeStorage.isEncryptionAvailable() && (!safeStorage.getSelectedStorageBackend || safeStorage.getSelectedStorageBackend() !== "basic_text");
  let job = null;
  let busy = false;
  const reset = async () => { const old = job; job = null; if (old) { await old.iterator.return().catch(() => undefined); await old.browseIterator.return().catch(() => undefined); } };
  const guard = (event) => {
    const window = getWindow();
    if (!window || !trustedSender(event, window.webContents, origin)) throw new Error('Comando locale non autorizzato');
  };
  const invoke = (name, handler) => ipcMain.handle(`mail-import:${name}`, async (event, data) => {
    guard(event);
    if (busy) throw new Error('Operazione SSD in corso');
    busy = true;
    try { return await handler(data); } finally { busy = false; }
  });
  invoke('choose', async (data) => {
    if (!data || !/^[0-9a-f-]{36}$/i.test(data.ownerId)) throw new Error('Account non valido');
    await reset();
    const result = await dialog.showOpenDialog(getWindow(), { properties: ['openDirectory'] });
    if (result.canceled || !result.filePaths[0]) return null;
    const root = await fs.realpath(result.filePaths[0]);
    const checkpoint = path.join(app.getPath('userData'), `import-${crypto.createHash('sha256').update(data.ownerId+root).digest('hex')}.bin`);
    let saved = { completed: 0, folders: {}, lastHash: null };
    if (canEncrypt()) {
      try { saved = JSON.parse(safeStorage.decryptString(await fs.readFile(checkpoint))); } catch (error) { if (error.code !== 'ENOENT') throw new Error('Checkpoint non leggibile; nessun dato sovrascritto'); }
    }
    job = { root, iterator: descriptors(root), browseIterator: descriptors(root), current: null, browseCurrent: null, checkpoint, saved: { completed: 0, folders: {}, lastHash: null } };
    return { name: path.basename(root), checkpoint: saved, checkpointAvailable: canEncrypt() };
  });
  invoke('next', async () => {
    if (!job) throw new Error('Seleziona la cartella SSD');
    if (job.current) { const descriptor = job.current; const hash = descriptor.hash || await identify(job.root, descriptor); descriptor.hash = hash; return { hash, length: descriptor.length, folder: path.dirname(descriptor.relative), name: path.basename(descriptor.relative), mbox: descriptor.mbox }; }
    const result = await job.iterator.next();
    if (result.done) { job.current = null; return null; }
    const descriptor = result.value;
    // Keep a descriptor on failure, so the user can retry it without silently skipping mail.
    job.current = descriptor;
    const hash = await identify(job.root, descriptor);
    descriptor.hash = hash;
    return { hash, length: descriptor.length, folder: path.dirname(descriptor.relative), name: path.basename(descriptor.relative), mbox: descriptor.mbox };
  });
  invoke('browse-next', async () => {
    if (!job) throw new Error('Seleziona la cartella SSD');
    const result = await job.browseIterator.next();
    if (result.done) { job.browseCurrent = null; return null; }
    const descriptor = result.value;
    const hash = await identify(job.root, descriptor);
    descriptor.hash = hash;
    job.browseCurrent = descriptor;
    return { hash, length: descriptor.length, folder: path.dirname(descriptor.relative), name: path.basename(descriptor.relative), mbox: descriptor.mbox };
  });
  invoke('browse-read', async (data) => {
    if (!job?.browseCurrent || data?.hash !== job.browseCurrent.hash) throw new Error('Messaggio locale non autorizzato');
    return (await readRange(job.root, job.browseCurrent, data.offset, data.length)).toString('base64');
  });
  invoke('read', async (data) => {
    if (!job?.current || data?.hash !== job.current.hash) throw new Error('Messaggio locale non autorizzato');
    return (await readRange(job.root, job.current, data.offset, data.length)).toString('base64');
  });
  invoke('ack', async (data) => {
    if (!job?.current || data?.hash !== job.current.hash) throw new Error('Checkpoint non valido');
    const saved = { ...job.saved, completed: job.saved.completed + 1, folders: { ...job.saved.folders }, lastHash: data.hash };
    const folder = path.dirname(job.current.relative);
    saved.folders[folder] = (saved.folders[folder] || 0) + 1;
    if (canEncrypt()) {
      await fs.writeFile(`${job.checkpoint}.tmp`, safeStorage.encryptString(JSON.stringify(saved)), { mode: 0o600 });
      await fs.rename(`${job.checkpoint}.tmp`, job.checkpoint);
    }
    job.saved = saved;
    job.current = null;
    return saved;
  });
  invoke('close', async () => { await reset(); return null; });
  app.on('before-quit', () => { void reset(); });
  return { reset };
}
module.exports = { walk, mboxRanges, descriptors, identify, readRange, trustedSender, installMailImport };
