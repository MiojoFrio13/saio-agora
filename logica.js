// Contas do app, sem tela. Testes: node teste.js
const DOIS = n => String(n).padStart(2, '0');
const diaDe = d => `${d.getFullYear()}-${DOIS(d.getMonth() + 1)}-${DOIS(d.getDate())}`;
const horaDe = d => `${d.getHours()}h${DOIS(d.getMinutes())}`;
const MIN = 60000;

// Próximo compromisso: hoje se ainda não passou, senão o próximo dia marcado.
function proximo(t, agora) {
  const [h, m] = t.hora.split(':').map(Number);
  for (let i = 0; i <= 7; i++) {
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i, h, m);
    if (t.dias.includes(d.getDay()) && d > agora) return d;
  }
  return null;
}

// Com 5 viagens ou mais, reserva o tempo que cobriu 9 de cada 10. Antes disso, Maps + 15%.
function reserva(viagens, maps) {
  if (viagens.length < 5) return { min: Math.ceil(maps * 1.15), fonte: 'maps' };
  const v = viagens.map(x => x.min).sort((a, b) => a - b);
  return { min: v[Math.ceil(v.length * 0.9) - 1], fonte: 'historico' };
}

const EXTRA = { chuva: 8, linha: 20 };
function plano(t, viagens, agora, { chuva, linha } = {}) {
  const aula = proximo(t, agora);
  if (!aula) return null;
  const r = reserva(viagens, t.maps);
  const viagem = r.min + (chuva ? EXTRA.chuva : 0) + (linha ? EXTRA.linha : 0);
  const chega = new Date(aula - t.folga * MIN);
  const sai = new Date(chega - viagem * MIN);
  return { aula, chega, sai, viagem, fonte: r.fonte, falta: Math.ceil((sai - agora) / MIN) };
}

// Maior chance de chuva entre 2 h antes e a hora do compromisso. null = sem previsão.
function chanceChuva(prev, aula) {
  if (!prev?.time) return null;
  const alvo = [2, 1, 0].map(h => { const d = new Date(aula - h * 60 * MIN); return `${diaDe(d)}T${DOIS(d.getHours())}:00`; });
  const v = alvo.map(a => prev.precipitation_probability[prev.time.indexOf(a)]).filter(x => x != null);
  return v.length ? Math.max(...v) : null;
}

function linkMaps(t, aula, celular) {
  const de = encodeURIComponent(t.de), para = encodeURIComponent(t.para);
  if (celular) return `https://www.google.com/maps/dir/?api=1&origin=${de}&destination=${para}&travelmode=transit`;
  // shortcut: o formato "data=" que marca a hora de chegada não é documentado; se parar, use o link do celular.
  const seg = Date.UTC(aula.getFullYear(), aula.getMonth(), aula.getDate(), aula.getHours(), aula.getMinutes()) / 1000;
  return `https://www.google.com/maps/dir/${de}/${para}/data=!4m6!4m5!2m3!6e1!7e2!8j${seg}!3e3`;
}

function linkAgenda(t, p) {
  const f = d => `${d.getFullYear()}${DOIS(d.getMonth() + 1)}${DOIS(d.getDate())}T${DOIS(d.getHours())}${DOIS(d.getMinutes())}00`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `Sair: ${t.nome}`, dates: `${f(p.sai)}/${f(p.chega)}`, ctz: 'America/Sao_Paulo' });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function mediaPorLinha(viagens) {
  const g = {};
  viagens.filter(v => v.linha).forEach(v => (g[v.linha] ??= []).push(v.min));
  return Object.entries(g).map(([linha, m]) => ({ linha, n: m.length, media: Math.round(m.reduce((a, b) => a + b) / m.length) })).sort((a, b) => a.media - b.media);
}

if (typeof module !== 'undefined') module.exports = { proximo, reserva, plano, chanceChuva, linkMaps, linkAgenda, mediaPorLinha, diaDe, horaDe };
