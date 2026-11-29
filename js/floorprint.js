/* ==========================================================
 OPMG v2 - printable floor plan (racks in rows with ID underneath, customer names in racks,
 cages as colored boxes, ACU units along the walls, one page per floor)
 ========================================================== */
'use strict';

function buildFloorPrintHtml(site) {
 const cust = r => customerName(r);
 const hue = c => hashStr(c.toLowerCase()) % 360;
 const stOf = r => (r.devices && r.devices.length) ? 'o' : (cust(r) ? 'b' : 'e');
 const COL = { o: ['#bfdbfe', '#2563eb'], b: ['#ddd6fe', '#7c3aed'], e: ['#ffffff', '#94a3b8'] };
 const fillOf = r => COL[stOf(r)][0];
 const edgeOf = r => COL[stOf(r)][1];
 const tile = (r, ln) => {
 const c = cust(r); const empty = stOf(r) === 'e';
 return `<div class="u" data-ln="${ln}"${r.cageId && site.cages.some(c => c.id === r.cageId) ? ' data-cg="' + esc(String(r.cageId)) + '"' : ''}><div class="rk${empty ? ' e' : ''}" style="background:${fillOf(r)};border-color:${edgeOf(r)}"><span>${c ? esc(c) : ''}</span></div><div class="id">${esc(shortRackName(site, r))}</div></div>`;
 };
 const cageColor = cg => cg.color || '#16a34a';
 const posOf = r => { const n = Number(r.position); return isFinite(n) ? n : null; };
 const items = (racks, ln, cols) => {
 const slots = cols.map(() => null), extra = [];
 racks.slice().sort((a, b) => (posOf(b) ?? 1e9) - (posOf(a) ?? 1e9)).forEach(r => { const i = posOf(r) === null ? -1 : cols.indexOf(posOf(r)); if (i >= 0 && !slots[i]) slots[i] = r; else extra.push(r); });
 return slots.concat(extra).map(r => r ? tile(r, ln) : '<div class="u g"></div>').join('');
 };
 const nAcu = Math.max(0, parseInt(site.hvacUnits, 10) || 0);
 const acuRow = (from, to) => { let h = ''; for (let i = from; i <= to; i++) h += `<div class="acu">ACU - ${i}</div>`; return h ? `<div class="acus">${h}</div>` : ''; };
 const topN = Math.ceil(nAcu / 2);
 const floors = site.floors.length ? site.floors : [{ id: null, name: '' }];
 let body = '';
 floors.forEach(f => {
 const racks = site.racks.filter(r => !site.floors.length || String(r.floorId) === String(f.id));
 if (!racks.length) return;
 const rows = Array.from(new Set(racks.map(r => r.row || '-'))).sort(rowCompare).reverse();
 const cgs = site.cages.filter(c => racks.some(r => r.cageId === c.id));
 const cols = Array.from(new Set(racks.map(posOf).filter(n => n !== null))).sort((a, b) => b - a);
 const HD = `<div class="hd"><div><h1>${esc(site.name)}${f.name ? ' - ' + esc(f.name) : ''}</h1><small>${esc(site.location || '')} &middot; ${racks.length} racks &middot; ${cgs.length} cages</small></div><small>Generated ${esc(new Date().toLocaleString())}</small></div>`;
 const defs = cgs.map(cg => `<div class="cgd" hidden data-id="${esc(String(cg.id))}" data-c="${esc(cageColor(cg))}" data-t="${esc(cg.name + (cg.customer ? ' - ' + cg.customer : ''))}"></div>`).join('');
 const room = `<div class="room">${defs}${acuRow(1, topN)}${rows.map((k, ln) => `<div class="lane"><div class="rl">${esc(k)}</div>${items(racks.filter(r => (r.row || '-') === k), ln, cols)}</div>`).join('')}${acuRow(topN + 1, nAcu)}</div>`;
 body += `<div class="pg">${HD}<div class="area"><div class="fit">${room}</div></div></div>`;
 });
 const css = `@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}html,body{margin:0;padding:0}body{font:11px/1.2 'Segoe UI',Roboto,Arial,Helvetica,sans-serif;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact;width:1100px;margin:0 auto}.hd{display:flex;justify-content:space-between;align-items:center;background:#1F4E78;color:#fff;border-radius:6px;padding:7px 14px;margin-bottom:8px}.hd small{color:#cfe0f1}h1{font-size:19px;margin:0;letter-spacing:.3px}small{color:#64748b;font-size:10px}.pg{width:1100px;height:730px;display:flex;flex-direction:column;overflow:hidden;page-break-after:always;break-after:page}.pg:last-of-type{page-break-after:auto;break-after:auto}.area{flex:1;position:relative;overflow:hidden}.fit{position:absolute;left:0;top:0;transform-origin:0 0;display:inline-block}.room{position:relative;display:inline-block;border:3px solid #1e293b;border-radius:6px;padding:16px 20px;background-color:#fff;background-image:linear-gradient(#eef2f7 1px,transparent 1px),linear-gradient(90deg,#eef2f7 1px,transparent 1px);background-size:18px 18px;box-shadow:0 0 0 5px #fff,0 0 0 6px #cbd5e1}.lane{display:flex;gap:6px;position:relative;padding-left:26px;align-items:flex-end;white-space:nowrap;margin:0 0 26px}.u.g{visibility:hidden;height:1px}.cgb.cn{border-top:0;border-bottom:0;border-radius:0}.u{width:30px;flex:none;text-align:center;position:relative;z-index:1}.cgb{position:absolute;z-index:0;border:2px solid;border-radius:6px}.cgb b{position:absolute;left:6px;top:2px;font-size:8.5px;text-transform:uppercase;letter-spacing:.3px;white-space:nowrap}.rl{position:absolute;left:0;bottom:12px;width:20px;height:20px;border-radius:50%;background:#1e293b;color:#fff;font:700 9px/20px Arial,sans-serif;text-align:center}.rk{width:30px;height:56px;border:1.6px solid;border-radius:3px;box-shadow:0 1px 2px rgba(15,23,42,.25);display:flex;align-items:center;justify-content:center;overflow:hidden}.rk.e{border-style:dashed}.rk span{writing-mode:vertical-rl;transform:rotate(180deg);font-size:8px;font-weight:700;line-height:1;max-height:52px;overflow:hidden;text-overflow:clip;white-space:nowrap}.id{font-size:7.5px;margin-top:2px;color:#0f172a;white-space:nowrap}.cg{border:2px solid;border-radius:6px;padding:3px 4px 3px;display:flex;flex-direction:column;flex:none}.cgh{font-size:8.5px;font-weight:700;margin-bottom:3px;text-transform:uppercase;letter-spacing:.3px;white-space:nowrap}.cgr{display:flex;gap:6px}.acus{display:flex;justify-content:space-around;gap:20px;margin:0 40px 22px}.acu{border:2px solid #16a34a;border-radius:4px;color:#15803d;font-size:9px;font-weight:700;padding:8px 40px;text-align:center;background:repeating-linear-gradient(135deg,#f0fdf4,#f0fdf4 6px,#dcfce7 6px,#dcfce7 12px);white-space:nowrap}.lane+.acus{margin:0 40px 0}.bt{position:fixed;right:16px;top:12px;padding:8px 14px;border:0;border-radius:6px;background:#2E75B6;color:#fff;cursor:pointer}@media print{.bt{display:none}}`;
 const js = `window.addEventListener('load',function(){document.querySelectorAll('.pg').forEach(function(pg){var rm=pg.querySelector('.room');if(rm){var rr=rm.getBoundingClientRect(),us=[].slice.call(rm.querySelectorAll('.u[data-cg]'));[].forEach.call(rm.querySelectorAll('.cgd'),function(d){var t=us.filter(function(u){return u.getAttribute('data-cg')===d.getAttribute('data-id')});if(!t.length)return;var c=d.getAttribute('data-c'),bg='color-mix(in srgb,'+c+' 12%,white)',L={};t.forEach(function(u){var q=u.getBoundingClientRect(),k=u.getAttribute('data-ln'),o=L[k]||(L[k]={l:1e9,t:1e9,r:-1e9,b:-1e9});o.l=Math.min(o.l,q.left);o.t=Math.min(o.t,q.top);o.r=Math.max(o.r,q.right);o.b=Math.max(o.b,q.bottom)});var ks=Object.keys(L).map(Number).sort(function(a,b){return a-b}),X=function(v){return v-rr.left-rm.clientLeft},Y=function(v){return v-rr.top-rm.clientTop},mk=function(l,tp,r,b,cls){var x=document.createElement('div');x.className=cls;x.style.cssText='left:'+l+'px;top:'+tp+'px;width:'+(r-l)+'px;height:'+(b-tp)+'px;border-color:'+c+';background:'+bg;rm.appendChild(x);return x};ks.forEach(function(k,i){var o=L[k],first=i===0||ks[i-1]!==k-1,x=mk(X(o.l)-5,Y(o.t)-(first?17:5),X(o.r)+5,Y(o.b)+5,'cgb');if(i===0){var h=document.createElement('b');h.style.color=c;h.textContent=d.getAttribute('data-t');x.appendChild(h)}if(i>0&&ks[i-1]===k-1){var p=L[k-1],l=Math.max(o.l,p.l)-5,r=Math.min(o.r,p.r)+5;if(r>l){var cn=mk(X(l),Y(p.b)+3,X(r),Y(o.t)-3,'cgb cn');cn.style.zIndex=0}}})});}var ar=pg.querySelector('.area'),f=pg.querySelector('.fit'),AW=ar.clientWidth,AH=ar.clientHeight,w=f.offsetWidth,h=f.offsetHeight,sc=Math.min(AW/w,AH/h,1.6);f.style.transform='scale('+sc+')';f.style.left=Math.max(0,(AW-w*sc)/2)+'px'});setTimeout(function(){window.print()},400)})`;
 return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(site.name)} - Floor layout</title><style>${css}</style></head><body><button class="bt" onclick="window.print()">Print / Save as PDF</button>${body || '<p>No racks at this site.</p>'}<script>${js}<\/script></body></html>`;
}
function printFloorLayout(site) {
 const url = URL.createObjectURL(new Blob([buildFloorPrintHtml(site)], { type: 'text/html' }));
 const w = window.open(url, '_blank');
 if (!w) toast('Pop-up blocked. Allow pop-ups for this page and try again.', true);
 setTimeout(() => URL.revokeObjectURL(url), 60000);
}
ACTIONS['print-floor'] = () => printFloorLayout(routeSite());

