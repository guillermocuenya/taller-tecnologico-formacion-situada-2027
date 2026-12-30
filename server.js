// Taller "Saber y hacer tecnológico" — servidor para Railway
// Sirve la plataforma, guarda lo que comparten los docentes y emite actualizaciones en vivo (SSE).
const http = require('http');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'coordinador';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'estado.json');
const PUBLIC = path.join(__dirname, 'public');
const GROUPS = 12;
const MODS = ['inicio', 'apertura', 'momento-1', 'momento-2', 'practica-ia', 'momento-3', 'cierre', 'ia-profes'];

const empty = () => ({ diag: {}, game: {}, groups: {}, prompts: [], tickets: [], mod: 'inicio' });
let S = empty();
try { S = Object.assign(empty(), JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))); } catch (e) { /* primer arranque */ }

let saveT = null;
const save = () => {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(DATA_FILE, JSON.stringify(S)); }
    catch (e) { console.error('No se pudo guardar:', e.message); }
  }, 400);
};

// ---- utilidades ----
const txt = (v, max = 2000) => (typeof v === 'string' ? v : '').slice(0, max);
const okCid = c => typeof c === 'string' && /^[a-z0-9]{6,24}$/i.test(c);
const okGroup = g => Number.isInteger(g) && g >= 1 && g <= GROUPS;
const grp = g => (S.groups[g] = S.groups[g] || { sint: {}, prop: {}, rec: '' });

// Grupos sin identificadores de dispositivo: cada campo es una lista de aportes {n, v, t}
const pubGroups = () => {
  const out = {};
  for (const [g, G] of Object.entries(S.groups)) {
    const o = { rec: G.rec || '', sint: {}, prop: {} };
    for (const f of ['sint', 'prop']) for (const [k, slot] of Object.entries(G[f] || {})) {
      const list = typeof slot === 'object' ? Object.values(slot) : [{ n: '', v: String(slot), t: 0 }];
      if (list.length) o[f][k] = list.sort((a, b) => a.t - b.t);
    }
    out[g] = o;
  }
  return out;
};

// Vista pública: agregados, sin identificadores de dispositivos
const view = () => {
  const diag = [0, 1, 2, 3].map(e => [0, 0, 0]);
  for (const lv of Object.values(S.diag)) lv.forEach((l, e) => { if (l >= 1 && l <= 3 && diag[e]) diag[e][l - 1]++; });
  const game = [0, 1, 2, 3, 4].map(() => ({ CON: 0, SOBRE: 0, AMBAS: 0 }));
  for (const a of Object.values(S.game)) for (const [i, o] of Object.entries(a)) if (game[i] && o in game[i]) game[i][o]++;
  return {
    diag, diagN: Object.keys(S.diag).length, game, groups: pubGroups(),
    prompts: S.prompts.slice(-60), tickets: S.tickets.slice(-120), mod: S.mod, online: clients.size
  };
};

// ---- tiempo real (Server-Sent Events) ----
const clients = new Set();
let pushT = null;
const push = () => {
  clearTimeout(pushT);
  pushT = setTimeout(() => {
    const data = `event: state\ndata: ${JSON.stringify(view())}\n\n`;
    for (const res of clients) res.write(data);
  }, 250);
};
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 25000);

const send = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};
const body = req => new Promise((ok, no) => {
  let b = '';
  req.on('data', c => { b += c; if (b.length > 30000) { no(new Error('grande')); req.destroy(); } });
  req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch (e) { no(e); } });
});

// ---- acciones ----
const actions = {
  diag(d) {
    if (!okCid(d.cid) || !Array.isArray(d.levels)) return 400;
    S.diag[d.cid] = d.levels.slice(0, 4).map(n => (Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0));
  },
  game(d) {
    const i = Number(d.i);
    if (!okCid(d.cid) || !(i >= 0 && i <= 4) || !['CON', 'SOBRE', 'AMBAS'].includes(d.o)) return 400;
    (S.game[d.cid] = S.game[d.cid] || {})[i] = d.o;
  },
  group(d) {
    if (!okGroup(d.g)) return 400;
    const G = grp(d.g);
    if (d.field === 'rec') { G.rec = ['1', '2', '3'].includes(d.value) ? d.value : ''; }
    else if (d.field === 'sint' || d.field === 'prop') {
      const keys = d.field === 'sint' ? ['s1', 's2', 's3', 's4'] : ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
      if (!keys.includes(d.key) || !okCid(d.cid)) return 400;
      // Cada persona tiene su propio aporte: nadie pisa lo que escribió otro
      let slot = G[d.field][d.key];
      if (!slot || typeof slot !== 'object') slot = G[d.field][d.key] = slot ? { anterior: { n: '', v: String(slot), t: Date.now() } } : {};
      const v = txt(d.value, 1500);
      if (v.trim()) slot[d.cid] = { n: txt(d.name, 40), v, t: Date.now() };
      else delete slot[d.cid];
    } else return 400;
    G.t = Date.now();
  },
  prompt(d) {
    const t = txt(d.text, 2500).trim();
    if (!t || !okGroup(d.g)) return 400;
    S.prompts.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), g: d.g, name: txt(d.name, 40), text: t, t: Date.now() });
    if (S.prompts.length > 300) S.prompts.shift();
  },
  ticket(d) {
    const k = [txt(d.k1, 600).trim(), txt(d.k2, 600).trim(), txt(d.k3, 600).trim()];
    if (!k.some(Boolean)) return 400;
    S.tickets.push({ k, t: Date.now() });
    if (S.tickets.length > 500) S.tickets.shift();
  },
  mod(d) {
    if (d.key !== ADMIN_KEY) return 403;
    if (!MODS.includes(d.mod)) return 400;
    S.mod = d.mod;
  },
  reset(d) {
    if (d.key !== ADMIN_KEY) return 403;
    const mod = S.mod; S = empty(); S.mod = mod;
  },
  check(d) { if (d.key !== ADMIN_KEY) return 403; }
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write(`event: state\ndata: ${JSON.stringify(view())}\n\n`);
      clients.add(res); push();
      req.on('close', () => { clients.delete(res); push(); });
      return;
    }
    if (p === '/api/state') return send(res, 200, view());
    if (p.startsWith('/api/') && req.method === 'POST') {
      if (req.method === 'POST' && (p === '/api/export' || p === '/api/informe')) {
        // Evidencias completas del taller (solo coordinación), sin identificadores de dispositivos
        const d = await body(req);
        if (d.key !== ADMIN_KEY) return send(res, 403, { error: 'clave incorrecta' });
        const v = view();
        const datos = { diag: v.diag, diagN: v.diagN, game: v.game, groups: v.groups, prompts: S.prompts, tickets: S.tickets };
        if (p === '/api/export') return send(res, 200, datos);
        const informe = require('./informe'); // se carga al usarlo: una falla acá no detiene el taller
        const pdf = await informe(datos, txt(d.escuela, 120));
        res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': pdf.length, 'Content-Disposition': 'attachment; filename="Evidencias-taller-Formacion-Situada-2027.pdf"', 'Cache-Control': 'no-store' });
        return res.end(pdf);
      }
      const fn = actions[p.slice(5)];
      if (!fn) return send(res, 404, { error: 'no existe' });
      const code = fn(await body(req));
      if (code) return send(res, code, { error: code === 403 ? 'clave incorrecta' : 'datos inválidos' });
      save(); push();
      return send(res, 200, { ok: true });
    }
    if (p === '/qr.svg') {
      const proto = req.headers['x-forwarded-proto'] || 'http';
      const target = url.searchParams.get('u') || `${proto}://${req.headers.host}/`;
      const svg = await QRCode.toString(target, { type: 'svg', margin: 1, color: { dark: '#070D1A', light: '#FFFFFF' } });
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' });
      return res.end(svg);
    }
    if (p === '/health') return send(res, 200, { ok: true });
    if (p === '/' || p === '/index.html' || p === '/coordinador') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      return fs.createReadStream(path.join(PUBLIC, 'index.html')).pipe(res);
    }
    const meme = /^\/memes\/([a-z-]+\.webp)$/.exec(p);
    if (meme && fs.existsSync(path.join(PUBLIC, 'memes', meme[1]))) {
      res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=86400' });
      return fs.createReadStream(path.join(PUBLIC, 'memes', meme[1])).pipe(res);
    }
    send(res, 404, { error: 'no encontrado' });
  } catch (e) {
    send(res, 400, { error: 'pedido inválido' });
  }
});

server.listen(PORT, '0.0.0.0', () => console.log(`Taller en marcha en el puerto ${PORT}`));
