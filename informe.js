// Informe de evidencias en PDF
const PDFDocument = require('pdfkit');

const EJES = ['Inteligencia artificial', 'Producción de materiales', 'Trabajo colaborativo', 'Ciudadanía digital'];
const CASOS = ['En Lengua, el curso graba un podcast recomendando cuentos.',
  'En ETyCC, analizan cómo una plataforma decide qué video mostrar después.',
  'En Matemática, usan GeoGebra para explorar cómo cambia una función.',
  'En un proyecto, investigan qué datos recolecta una app que usan y para qué.',
  'Programan una barrera automática con el kit de robótica para un paso a nivel.'];
const REC = { 1: 'Revisar una secuencia ya implementada', 2: 'Potenciar un evento institucional', 3: 'Enriquecer un proyecto interdisciplinario' };
const SINT = { s1: 'Experiencia significativa', s2: 'Capacidad instalada', s3: 'Oportunidad de mejora', s4: 'Desafío pedagógico' };
const PROP = { p1: 'Propuesta', p2: 'Punto de partida', p3: 'Espacios y objetivos', p4: 'Recursos y adaptaciones', p5: 'CON y SOBRE', p6: 'Competencias e impacto' };
const TK = ['Ya hacemos', 'Quiero probar', 'Me llevo la pregunta'];
const AZUL = '#0b3a5b';

// Las fuentes estándar del PDF no tienen emojis: se quitan para que no salgan símbolos raros
const limpio = s => String(s ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/→/g, '->').replace(/✓|✔/g, 'x')
  .replace(/[^\n\x20-\x7E\u00A1-\u00FF\u0152\u0153\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC]/g, '');

module.exports = (d, escuela) => new Promise((ok, no) => {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 60, left: 50, right: 50 }, bufferPages: true, info: { Title: 'Evidencias del taller Saber y hacer tecnológico' } });
  const partes = []; doc.on('data', b => partes.push(b)); doc.on('end', () => ok(Buffer.concat(partes))); doc.on('error', no);
  const W = 495, fin = () => doc.page.height - 60;
  const lugar = h => { if (doc.y + h > fin()) doc.addPage(); };
  const h2 = t => { doc.moveDown(0.9); lugar(70); doc.font('Helvetica-Bold').fontSize(15).fillColor(AZUL).text(t, 50); doc.moveDown(0.35); };
  const h3 = t => { doc.moveDown(0.5); lugar(45); doc.font('Helvetica-Bold').fontSize(12).fillColor('#111').text(t, 50); doc.moveDown(0.15); };
  const p = (t, o = {}) => doc.font(o.b ? 'Helvetica-Bold' : 'Helvetica').fontSize(o.s || 11).fillColor(o.c || '#111').text(limpio(t), 50, undefined, { width: W, paragraphGap: 3 });
  const aporte = a => { p(a.v); if (a.n) p('Aporte de ' + a.n, { s: 9.5, c: '#555' }); };
  const tabla = (filas, anchos) => {
    filas.forEach((f, i) => {
      doc.font(i ? 'Helvetica' : 'Helvetica-Bold').fontSize(10.5);
      const alto = Math.max(...f.map((c, j) => doc.heightOfString(limpio(c), { width: anchos[j] - 12 }))) + 10;
      lugar(alto); const y = doc.y; let x = 50;
      f.forEach((c, j) => { doc.rect(x, y, anchos[j], alto).lineWidth(0.6); if (i) doc.stroke('#999'); else doc.fillAndStroke('#e8f2f8', '#999'); doc.fillColor('#111').text(limpio(c), x + 6, y + 6, { width: anchos[j] - 12 }); x += anchos[j]; });
      doc.x = 50; doc.y = y + alto;
    });
  };
  const nada = () => p('Sin registros.', { c: '#555' });

  doc.font('Helvetica-Bold').fontSize(22).fillColor(AZUL).text('Evidencias del taller');
  doc.moveDown(0.3); p('Saber y hacer tecnológico · Formación Docente Situada 2027', { b: 1 });
  p('Escuela: ' + (limpio(escuela).trim() || '______________________________'));
  p('Informe generado: ' + new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Cordoba', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }));

  h2(`Autodiagnóstico (${d.diagN} ${d.diagN === 1 ? 'respuesta' : 'respuestas'})`);
  tabla([['Eje', 'Nivel 1', 'Nivel 2', 'Nivel 3'], ...EJES.map((e, i) => [e, ...d.diag[i]])], [255, 80, 80, 80]);
  h2('¿CON, SOBRE o ambas?');
  tabla([['Caso', 'CON', 'SOBRE', 'AMBAS'], ...CASOS.map((c, i) => [c, d.game[i].CON, d.game[i].SOBRE, d.game[i].AMBAS])], [315, 60, 60, 60]);

  h2('Trabajo de los grupos');
  const gs = Object.keys(d.groups).filter(g => d.groups[g].rec || ['sint', 'prop'].some(f => Object.keys(d.groups[g][f]).length)).sort((a, b) => a - b);
  if (!gs.length) nada();
  for (const g of gs) {
    const G = d.groups[g]; h3('Grupo ' + g);
    if (G.rec) p(`Recorrido ${G.rec}: ${REC[G.rec]}`);
    for (const [f, L, t] of [['sint', SINT, 'Síntesis'], ['prop', PROP, 'Propuesta interdisciplinaria']]) {
      const ks = Object.keys(L).filter(k => (G[f][k] || []).length); if (!ks.length) continue;
      h3(t); for (const k of ks) { lugar(35); p(L[k], { b: 1 }); G[f][k].forEach(aporte); }
    }
  }
  h2(`Prompts compartidos (${d.prompts.length})`); if (!d.prompts.length) nada();
  d.prompts.forEach(x => { h3('Grupo ' + x.g + (limpio(x.name) ? ' · ' + limpio(x.name) : '')); p(x.text); });
  h2(`Tickets de salida (${d.tickets.length})`); if (!d.tickets.length) nada();
  d.tickets.forEach((t, i) => { h3('Ticket ' + (i + 1)); t.k.forEach((x, j) => { if (x) { p(TK[j], { b: 1 }); p(x); } }); });

  const r = doc.bufferedPageRange();
  for (let i = 0; i < r.count; i++) { doc.switchToPage(i); doc.page.margins.bottom = 0; doc.font('Helvetica').fontSize(9).fillColor('#555').text(`Página ${i + 1} de ${r.count}`, 50, doc.page.height - 38, { width: W, align: 'center', lineBreak: false }); }
  doc.end();
});
