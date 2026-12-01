// The HUD as paper: small cardstock tags with torn edges, inked in serif small caps, a warm drop shadow; the results
// sheet slides up from below like a sheet of paper. Pure DOM over the canvas.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { DESIGNS, ORDER } from './cars.js';
import { ITEMS } from './items.js';
import { LAPS } from './game.js';

const INK = '#4a2e20';
function paperURL(color, seed) {
  const s = P2.paperSheet({ size: 256, color, seed, fibres: 1.2, mottle: 0.08 });
  const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(s, 0, 0);
  return c.toDataURL('image/png');
}
function tornClip(seed, n = 18, amp = 1.6) {   // a polygon clip with nibbled edges (percent + px jitter)
  const r = P2.rng(seed), pts = [];
  const j = () => ((r() - 0.5) * amp).toFixed(2);
  for (let i = 0; i <= n; i++) pts.push(`${(i / n * 100).toFixed(1)}% ${j() * 1 + 1.2}px`);
  for (let i = 0; i <= n / 3; i++) pts.push(`calc(100% - ${Math.abs(j()) + 0.6}px) ${(i / (n / 3) * 100).toFixed(1)}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(i / n * 100).toFixed(1)}% calc(100% - ${Math.abs(j()) + 1.2}px)`);
  for (let i = Math.floor(n / 3); i >= 0; i--) pts.push(`${Math.abs(j()) + 0.6}px ${(i / (n / 3) * 100).toFixed(1)}%`);
  return `polygon(${pts.join(',')})`;
}
const fmt = (t) => { if (t == null || !isFinite(t)) return '–:––.––'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');

export function createHUD(itemsEnabled, mobile) {
  const page = paperURL('#efe2c4', 5), pageWarm = paperURL('#f1dfbd', 9);
  document.body.style.setProperty('--paper', `url(${page})`);
  const css = document.createElement('style');
  css.textContent = `
  .pc { position: fixed; z-index: 10; color: ${INK}; font-family: Georgia, 'Times New Roman', serif; pointer-events: none; user-select: none; }
  .tag { background: url(${page}) #efe2c4; padding: 10px 18px 11px; filter: drop-shadow(2px 3px 0 rgba(90,50,20,.28)) drop-shadow(4px 7px 6px rgba(80,40,14,.25)); }
  .tag .lbl { font-weight: 600; letter-spacing: .16em; font-size: 11px; text-transform: uppercase; opacity: .72; }
  .tag .big { font-style: italic; font-size: 34px; line-height: 1.05; opacity: .9; }
  .tag .sm { font-style: italic; font-size: 16px; opacity: .86; }
  .tag .row { display: flex; gap: 18px; align-items: baseline; }
  .rule { border-top: 1.5px solid rgba(74,46,32,.45); margin: 6px 0 5px; }
  #pc-lap { left: 22px; top: 18px; transform: rotate(-1.2deg); }
  #pc-pos { right: 22px; top: 18px; transform: rotate(1.4deg); text-align: center; min-width: 92px; }
  #pc-pos .big { font-size: 48px; }
  #pc-pos .big sup { font-size: 20px; }
  #pc-hint { left: 50%; bottom: 14px; transform: translateX(-50%) rotate(-.4deg); font-size: 13px; letter-spacing: .08em; padding: 7px 16px; }
  #pc-hint b { font-weight: 600; letter-spacing: .14em; font-size: 11px; text-transform: uppercase; opacity: .75; }
  #pc-select { left: 50%; top: 18px; transform: translateX(-50%); display: flex; gap: 10px; transition: opacity .5s; }
  #pc-select .tag { padding: 6px 12px 7px; text-align: center; transform: rotate(var(--r)); opacity: .75; }
  #pc-select .tag.on { opacity: 1; transform: rotate(var(--r)) translateY(4px); background-image: url(${pageWarm}); }
  #pc-select .tag .sw { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; box-shadow: inset 0 0 0 1.5px rgba(74,46,32,.6); }
  #pc-sheet { left: 50%; top: 50%; width: 460px; transform: translate(-50%, 140vh) rotate(-4deg); transition: transform .75s cubic-bezier(.65,0,.35,1); padding: 26px 34px 24px; }
  #pc-sheet.open { transform: translate(-50%, -50%) rotate(-1deg); }
  #pc-sheet h1 { margin: 0 0 4px; font-size: 13px; letter-spacing: .3em; text-transform: uppercase; font-weight: 600; opacity: .75; text-align: center; }
  #pc-sheet h2 { margin: 0 0 12px; font-style: italic; font-weight: 400; font-size: 40px; text-align: center; }
  #pc-sheet table { width: 100%; border-collapse: collapse; font-size: 17px; }
  #pc-sheet td { padding: 5px 4px; border-bottom: 1px solid rgba(74,46,32,.25); }
  #pc-sheet td.n { font-style: italic; text-align: right; }
  #pc-sheet tr.me td { font-weight: 600; }
  #pc-sheet .foot { margin-top: 14px; text-align: center; font-size: 13px; letter-spacing: .12em; opacity: .8; }
  .frame { position: absolute; inset: 7px; border: 1.6px solid rgba(74,46,32,.55); pointer-events: none; }
  .frame:after { content: ''; position: absolute; inset: 3px; border: .8px solid rgba(74,46,32,.35); }
  `;
  document.head.appendChild(css);
  const el = (id, cls, html, seed) => { const d = document.createElement('div'); d.id = id; d.className = 'pc ' + cls; d.innerHTML = html; if (seed) d.style.clipPath = tornClip(seed); document.body.appendChild(d); return d; };
  const lap = el('pc-lap', 'tag', `<div class="lbl">Lap</div><div class="big" id="pc-lapn">1 / ${LAPS}</div><div class="rule"></div>
    <div class="row"><div><div class="lbl">Time</div><div class="sm" id="pc-time">0:00.00</div></div><div><div class="lbl">Best</div><div class="sm" id="pc-best">–:––.––</div></div></div>`, 11);
  const pos = el('pc-pos', 'tag', `<div class="lbl">Position</div><div class="big" id="pc-posn">4<sup>th</sup></div><div class="sm" style="opacity:.7">of 4</div>`, 23);
  const slot = itemsEnabled && el('pc-item', 'tag', '<div class="lbl"></div><div class="item-name"><span class="item-symbol"></span><span class="name"></span></div>', 67);
  if (slot) slot.setAttribute('aria-live', 'polite');
  let lastItem;
  el('pc-hint', 'tag', `<b>Drive</b> arrows / WASD &nbsp;·&nbsp; <b>Brake / reverse</b> ↓ / S &nbsp;·&nbsp; <b>Drift</b> space &nbsp;·&nbsp; ${itemsEnabled ? '<b>Item</b> E / Enter &nbsp;·&nbsp; ' : ''} <b>Car</b> 1–4 &nbsp;·&nbsp; <b>Restart</b> R &nbsp;·&nbsp; <b>Sound</b> M`, 31);
  const sel = el('pc-select', '', ORDER.map((k, i) => `<div class="tag" data-k="${k}" style="--r:${[-2, 1, -1, 2][i]}deg"><span class="sw" style="background:${DESIGNS[k].body}"></span><span class="lbl">${i + 1}</span> <span class="sm">${DESIGNS[k].name}</span></div>`).join(''));
  [...sel.children].forEach((c, i) => { c.style.clipPath = tornClip(40 + i, 10, 1.2); });
  const sheet = el('pc-sheet', 'tag', '', 0);
  const $ = (id) => document.getElementById(id);
  let shown = '';
  return {
    update(game, hidden = false) {
      const st = game.state, p = st.player;
      for (const d of [lap, pos]) d.style.opacity = hidden ? 0 : 1;
      if (slot) {
        const active = p.shield > 0 ? 'shield' : p.boost > 0 ? 'nitro' : null;
        const id = p.item || active || (p.useFlash > 0 && p.lastUsed);
        const item = ITEMS[id];
        const state = p.spin > 0 ? 'Spin-out!' : p.item ? item.role : active ? item.role + ' · Active' : item ? item.role + ' · Used' : 'Item slot';
        const key = id + state;
        slot.hidden = hidden || p.finished;
        if (key !== lastItem) {
          slot.querySelector('.lbl').textContent = state;
          slot.querySelector('.item-symbol').textContent = item?.icon ?? '◇';
          slot.querySelector('.name').textContent = item?.name ?? 'Empty';
          slot.dataset.role = item?.role ?? '';
          slot.title = p.item ? `${item.role} · ${mobile ? 'Use item' : 'E or Enter'}` : state;
          lastItem = key;
        }
      }
      const lapN = Math.max(1, Math.min(LAPS, p.lap || 1));
      $('pc-lapn').textContent = `${lapN} / ${LAPS}`;
      $('pc-time').textContent = fmt(st.phase === 'intro' ? 0 : p.finished ? p.finishTime : st.raceTime);
      $('pc-best').textContent = fmt(p.best);
      const order = game.positions(), place = order.indexOf(p) + 1;
      $('pc-posn').innerHTML = `${place}<sup>${ordinal(place).slice(-2)}</sup>`;
      sel.style.opacity = st.phase === 'intro' || st.phase === 'finished' ? 1 : 0;
      [...sel.children].forEach((c) => c.classList.toggle('on', c.dataset.k === p.key));
      const open = st.phase === 'finished';
      if (open) {
        const key = order.map((c) => c.key + c.finished + (c.best || 0).toFixed(1)).join();
        if (key !== shown) {
          shown = key;
          const rows = order.map((c, i) => `<tr class="${c === p ? 'me' : ''}"><td>${ordinal(i + 1)}</td><td>${DESIGNS[c.key].name}${c === p ? ' <span style="opacity:.6;font-style:italic">(you)</span>' : ''}</td>
            <td class="n">${c.finished ? fmt(c.finishTime) : '<span style="opacity:.55">racing…</span>'}</td><td class="n" style="opacity:.75">best ${fmt(c.best)}</td></tr>`).join('');
          sheet.innerHTML = `<div class="frame"></div><h1>Tabletop Grand Prix</h1><h2>${ordinal(place)} place</h2><table>${rows}</table><div class="foot">R to race again &nbsp;·&nbsp; 1–4 to pick a car</div>`;
        }
      } else shown = '';
      sheet.classList.toggle('open', open);
    },
  };
}
