// Contas do app, sem tela. Testes: node teste.js
const DOIS = n => String(n).padStart(2, '0');
const diaDe = d => `${d.getFullYear()}-${DOIS(d.getMonth() + 1)}-${DOIS(d.getDate())}`;
const horaDe = d => `${d.getHours()}h${DOIS(d.getMinutes())}`;
const MIN = 60000;

// Feriados nacionais, do estado e da cidade de São Paulo. Devolve o nome ou undefined.
const FIXOS = { '01-01': 'Ano-Novo', '01-25': 'aniversário de São Paulo', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '07-09': 'Revolução de 1932', '09-07': 'Independência', '10-12': 'Nossa Senhora Aparecida', '11-02': 'Finados', '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-25': 'Natal' };
function feriado(d) {
  const a = d.getFullYear(), g = a % 19, c = Math.floor(a / 100);
  const h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7;
  const pascoa = new Date(a, 2, 28 + i - j);
  const dist = Math.round((new Date(a, d.getMonth(), d.getDate()) - pascoa) / 864e5);
  return FIXOS[diaDe(d).slice(5)] ?? { '-48': 'Carnaval', '-47': 'Carnaval', '-2': 'Sexta-feira Santa', 60: 'Corpus Christi' }[dist];
}

// Próximo compromisso: hoje se ainda não passou, senão o próximo dia marcado que não foi pulado.
function proximo(t, agora, pula = () => false) {
  const [h, m] = t.hora.split(':').map(Number);
  for (let i = 0; i <= 30; i++) {
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i, h, m);
    if (t.dias.includes(d.getDay()) && d > agora && !pula(d)) return d;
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
function plano(t, viagens, agora, { chuva, linha, pula } = {}) {
  const aula = proximo(t, agora, pula);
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

// Distância em metros e minutos a pé (75 m por minuto, com 30% a mais pelas esquinas).
function metros(a, b) {
  const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r;
  return Math.round(Math.hypot(x, y) * 6371000);
}
const aPe = m => Math.max(1, Math.ceil(m * 1.3 / 75));

// Sem previsão da SPTrans, estima pelo GPS: quanto falta no trajeto até o ponto e em que ritmo o ônibus vem.
// v.rota = [[lat, lng]...], v.ponto = posição do ponto na rota, v.mpm = metros por minuto da tabela oficial.
function falta(v, o) {
  const pt = v.rota.map(([lat, lng]) => ({ lat, lng })), k = Math.cos(o.lat * Math.PI / 180);
  let perto = Infinity, s = 0, soma = 0, ate = 0;
  for (let i = 1; i < pt.length; i++) {
    const a = pt[i - 1], b = pt[i], dx = (b.lng - a.lng) * k, dy = b.lat - a.lat, L = dx * dx + dy * dy, t = metros(a, b);
    const u = L ? Math.max(0, Math.min(1, ((o.lng - a.lng) * k * dx + (o.lat - a.lat) * dy) / L)) : 0;
    const d = metros(o, { lat: a.lat + u * dy, lng: a.lng + u * (b.lng - a.lng) });
    if (d < perto) { perto = d; s = soma + u * t; }
    soma += t;
    if (i === v.ponto) ate = soma;
  }
  return perto > 120 || ate - s < -60 ? null : { resta: Math.max(0, Math.round(ate - s)), inicio: s < 150 };
}

// hist[id] = leituras anteriores [{ ta, resta }]. Com 1 min ou mais de histórico, usa o ritmo medido do próprio ônibus.
// Sem histórico, a faixa vai do ritmo da tabela até 3,3 vezes ele, o máximo medido na noite de 24/12/2026.
// shortcut: calibrado com três ônibus numa noite de feriado; refazer com uma manhã de dia útil.
function peloGps(v, onibus, agora, hist = {}) {
  return onibus.flatMap(o => {
    const f = falta(v, o), ta = +new Date(o.ta), idade = (agora - ta) / MIN;
    if (!f || idade > 6) return [];
    const h = (hist[o.id] ?? []).find(x => ta - x.ta <= 6 * MIN && ta - x.ta >= MIN);
    let rapido = v.mpm * 3.3, lento = v.mpm;
    if (h && !f.inicio) {
      const r = Math.max(v.mpm * 0.5, Math.min(v.mpm * 4, (h.resta - f.resta) / ((ta - h.ta) / MIN)));
      rapido = r * 1.5; lento = r * 0.6;
    }
    const min = x => Math.max(0, f.resta / x - (f.inicio ? 0 : idade));
    const em = Math.floor(min(rapido)), max = Math.ceil(min(lento));
    return [{ linha: v.linha, em, max, folga: em - v.pe, ...f }];
  });
}

// Junta as previsões da SPTrans numa fila só. vivo: [{ linha, cl, cp, pe }], pe = minutos até o ponto.
function fila(vivo, dados, agora) {
  return dados.flatMap(d => {
    const v = vivo.find(x => x.cl === d.cl && x.cp === d.cp);
    return !v ? [] : d.chegam.map(c => {
      const [h, m] = c.t.split(':').map(Number), q = new Date(agora);
      q.setHours(h, m, 0, 0);
      if (q - agora < -12 * 60 * MIN) q.setDate(q.getDate() + 1); // 23h50 olhando um ônibus das 0h05
      const em = Math.round((q - agora) / MIN);
      return { linha: v.linha, em, hora: q, folga: em - v.pe };
    });
  }).filter(x => x.em >= 0).sort((a, b) => a.em - b.em);
}

if (typeof module !== 'undefined') module.exports = { feriado, proximo, reserva, plano, chanceChuva, linkMaps, linkAgenda, mediaPorLinha, metros, aPe, falta, peloGps, fila, diaDe, horaDe };
