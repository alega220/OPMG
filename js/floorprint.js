/* ==========================================================
   OPMG v2 — printable floor layout (racks with customer names, cages outlined,
   consecutive same-customer racks merged into one "Customer · N racks" tile)
   ========================================================== */
'use strict';

function buildFloorPrintHtml(site) {
  const cust = r => customerName(r);
  const col = r => { const c = cust(r); return c ? `hsl(${hashStr(c.toLowerCase()) % 360} 62% 52%)` : '#cbd5e1'; };
  const tile = r => {
    const c = cust(r); const empty = !c && !r.devices.length;
    return `<div class="rk ${empty ? 'e' : ''}" style="--tc:${col(r)}"><span class="rid">${esc(shortRackName(site, r))}</span><span class="rc">${c ? esc(c) : '<i>empty</i>'}</span></div>`;
  };
  const groupTile = (rs, c) => {
    const n = rs.length, w = n * 92 + (n - 1) * 6;
    return `<div class="rk g" style="--tc:${col(rs[0])};width:${w}px"><span class="rid">${esc(shortRackName(site, rs[0]))} – ${esc(shortRackName(site, rs[n - 1]))}</span><span class="rc">${esc(c)} · ${n} racks</span></div>`;
  };
  const tiles = rs => {
    const out = []; let run = null;
    const flush = () => { if (run) { out.push(run.rs.length > 1 ? groupTile(run.rs, run.c) : tile(run.rs[0])); run = null; } };
    rs.forEach(r => {
      const c = cust(r);
      if (c && run && run.c === c) run.rs.push(r);
      else { flush(); if (c) run = { c, rs: [r] }; else out.push(tile(r)); }
    });
    flush();
    return out.join('');
  };
  const items = racks => {
    const out = []; let curr = null; let solo = [];
    const flushSolo = () => { if (solo.length) { out.push({ html: tiles(solo) }); solo = []; } };
    racks.slice().sort((a, b) => a.position - b.position).forEach(r => {
      const cg = r.cageId && site.cages.find(c => c.id === r.cageId);
      if (cg) { flushSolo(); if (curr && curr.cage === cg) curr.racks.push(r); else { curr = { cage: cg, racks: [r] }; out.push(curr); } }
      else { curr = null; solo.push(r); }
    });
    flushSolo();
    return out.map(it => it.html ? it.html
      : `<div class="cg" style="--cc:${esc(it.cage.color || '#6366f1')}"><div class="cgh"><b>${esc(it.cage.name)}</b>${it.cage.customer ? ' · ' + esc(it.cage.customer) : ''}<small>${esc(CAGE_TYPES[it.cage.type] || it.cage.type || '')}</small></div><div class="cgr">${tiles(it.racks)}</div></div>`).join('');
  };
  const names = Array.from(new Map(site.racks.filter(r => cust(r)).map(r => [cust(r).toLowerCase(), cust(r)])).values()).sort();
  const counts = new Map();
  site.racks.forEach(r => { const c = cust(r); if (c) counts.set(c.toLowerCase(), (counts.get(c.toLowerCase()) || 0) + 1); });
  const legend = names.map(n => { const k = counts.get(n.toLowerCase()); return `<span><i style="background:hsl(${hashStr(n.toLowerCase()) % 360} 62% 52%)"></i>${esc(n)} · ${k} rack${k === 1 ? '' : 's'}</span>`; }).join('');
  const HD = `<div class="hd"><div><h1>${esc(site.name)} · Floor layout</h1><small>${esc(site.location || '')} · ${site.racks.length} racks · ${site.cages.length} cages · dashed outline = cage</small></div><small>Generated ${esc(new Date().toLocaleString())}</small></div>`;
  const LG = () => `<div class="lg">${legend}</div>`;
  const floors = site.floors.length ? site.floors : [{ id: null, name: '' }];
  let body = '';
  floors.forEach(f => {
    const racks = site.racks.filter(r => !site.floors.length || String(r.floorId) === String(f.id));
    if (!racks.length) return;
    const rows = Array.from(new Set(racks.map(r => r.row || '—'))).sort(rowCompare);
    body += `<div class="pg">${HD}<div class="area"><div class="fit"><section>${f.name ? `<h2>${esc(f.name)}</h2>` : ''}${rows.map(k => `<div class="lane"><div class="lh">Row ${esc(k)}</div><div class="flow">${items(racks.filter(r => (r.row || '—') === k))}</div></div>`).join('')}</section></div></div>${LG()}</div>`;
  });
  const css = `@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{font:12px/1.35 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#0f172a;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #2E75B6;padding-bottom:8px;margin-bottom:10px}h1{font-size:22px;margin:0}small{color:#64748b}h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#fff;background:#1F4E78;padding:5px 10px;border-radius:5px;margin:12px 0 8px}.lane{display:flex;gap:10px;align-items:flex-start;margin:0 0 10px;break-inside:avoid}.lh{width:54px;flex:none;font-weight:700;color:#475569;padding-top:6px}.flow{display:flex;flex-wrap:wrap;gap:6px;align-items:stretch}.rk{width:92px;min-height:54px;border:1.5px solid var(--tc);border-left:6px solid var(--tc);border-radius:5px;padding:4px 6px;background:#fff;display:flex;flex-direction:column;justify-content:space-between}.rk.e{border-style:dashed;color:#94a3b8}.rk.g{justify-content:center;align-items:center;text-align:center;row-gap:4px}.rid{font-weight:700;font-size:11px}.rc{font-size:11px;font-weight:600;word-break:break-word}.rc i{font-weight:400}.cg{border:2px dashed var(--cc);border-radius:8px;padding:4px 6px 6px;background:rgba(0,0,0,.02)}.cgh{font-size:11px;margin-bottom:4px}.cgh small{margin-left:6px}.cgr{display:flex;flex-wrap:wrap;gap:6px}.lg{margin-top:12px;display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;border-top:1px solid #e2e8f0;padding-top:8px}.lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}.bt{position:fixed;right:16px;top:12px;padding:8px 14px;border:0;border-radius:6px;background:#2E75B6;color:#fff;cursor:pointer}body{width:1040px;margin:0 auto}.pg{width:1040px;height:710px;display:flex;flex-direction:column;overflow:hidden;page-break-after:always;break-after:page}.pg:last-of-type{page-break-after:auto;break-after:auto}.area{flex:1;position:relative;overflow:hidden}.fit{position:absolute;left:0;top:0;transform-origin:0 0}.fit h2{margin-top:0}@media print{.bt{display:none}}`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(site.name)} · Floor layout</title><style>${css}</style></head><body>
  <button class="bt" onclick="window.print()">Print / Save as PDF</button>
  ${body || '<p>No racks at this site.</p>'}
  <script>window.addEventListener('load',function(){document.querySelectorAll('.pg').forEach(function(pg){var ar=pg.querySelector('.area'),f=pg.querySelector('.fit'),AW=ar.clientWidth,AH=ar.clientHeight,best=0,bw=AW;[AW,1300,1700,2200,2800,3600].forEach(function(w){f.style.width=w+'px';var sc=Math.min(AW/w,AH/f.scrollHeight,1);if(sc>best){best=sc;bw=w}});f.style.width=bw+'px';f.style.transform='scale('+best+')'});setTimeout(function(){window.print()},400)})<\/script></body></html>`;
}
function printFloorLayout(site) {
  const url = URL.createObjectURL(new Blob([buildFloorPrintHtml(site)], { type: 'text/html' }));
  const w = window.open(url, '_blank');
  if (!w) toast('Pop-up blocked. Allow pop-ups for this page and try again.', true);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
ACTIONS['print-floor'] = () => printFloorLayout(routeSite());
