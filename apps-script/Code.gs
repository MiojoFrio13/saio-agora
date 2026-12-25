// Ponte entre o Saio agora? e a API Olho Vivo da SPTrans.
// A chave fica em Configurações do projeto > Propriedades do script, com o nome CHAVE. Nunca aqui.
const BASE = 'https://api.olhovivo.sptrans.com.br/v2.1';

function entrar_() {
  const chave = PropertiesService.getScriptProperties().getProperty('CHAVE');
  if (!chave) throw new Error('Falta a propriedade CHAVE');
  const r = UrlFetchApp.fetch(BASE + '/Login/Autenticar?token=' + chave.replace(/[^0-9a-z]/gi, ''), { method: 'post', payload: '', muteHttpExceptions: true });
  if (r.getContentText().trim() !== 'true') throw new Error('A SPTrans recusou a chave');
  const c = [].concat(r.getAllHeaders()['Set-Cookie'] || []).map(x => x.split(';')[0]).join('; ');
  CacheService.getScriptCache().put('sessao', c, 600);
  return c;
}

function buscar_(caminhos) {
  let c = CacheService.getScriptCache().get('sessao') || entrar_();
  const vai = () => UrlFetchApp.fetchAll(caminhos.map(p => ({ url: BASE + p, headers: { Cookie: c }, muteHttpExceptions: true })));
  let rs = vai();
  if (rs.some(r => r.getResponseCode() === 401)) { c = entrar_(); rs = vai(); }
  return rs.map(r => { if (r.getResponseCode() !== 200) throw new Error('A SPTrans respondeu ' + r.getResponseCode()); return JSON.parse(r.getContentText()); });
}

// Guarda a resposta por alguns segundos, pra não consultar a SPTrans à toa.
function comCache_(k, seg, f) {
  const c = CacheService.getScriptCache(), v = c.get(k);
  if (v) return JSON.parse(v);
  const r = f(), s = JSON.stringify(r);
  if (s.length < 90000) c.put(k, s, seg);
  return r;
}

function responder_(p) {
  if (p.q === 'linhas' && /^[0-9A-Z]{4}$/i.test(p.t || '')) return comCache_('l' + p.t, 21600, () =>
    buscar_(['/Linha/Buscar?termosBusca=' + p.t])[0].map(l => ({ cl: l.cl, linha: l.lt + '-' + l.tl, vai: l.sl === 1 ? l.tp : l.ts })));
  if (p.q === 'paradas' && /^\d{1,6}$/.test(p.cl || '')) return comCache_('p' + p.cl, 21600, () =>
    buscar_(['/Parada/BuscarParadasPorLinha?codigoLinha=' + p.cl])[0].map(x => ({ cp: x.cp, nome: x.np, rua: x.ed, lat: x.py, lng: x.px })));
  if (p.q === 'previsao' && /^\d{1,12}-\d{1,6}(,\d{1,12}-\d{1,6}){0,7}$/.test(p.pares || '')) return comCache_('v' + p.pares, 20, () => {
    const pares = p.pares.split(',').map(x => x.split('-'));
    return buscar_(pares.map(x => '/Previsao?codigoParada=' + x[0] + '&codigoLinha=' + x[1])).map((r, i) => {
      const l = ((r.p || {}).l || [])[0] || {};
      return { cp: +pares[i][0], cl: +pares[i][1], hora: r.hr, chegam: (l.vs || []).map(v => ({ t: v.t, ta: v.ta })) };
    });
  });
  if (p.q === 'linha' && /^\d{1,6}$/.test(p.cl || '')) return comCache_('g' + p.cl, 20, () => {
    const [prev, pos] = buscar_(['/Previsao/Linha?codigoLinha=' + p.cl, '/Posicao/Linha?codigoLinha=' + p.cl]);
    return { hora: pos.hr, onibus: (pos.vs || []).map(v => ({ id: v.p, lat: v.py, lng: v.px, ta: v.ta })),
      paradas: (prev.ps || []).map(x => ({ cp: x.cp, nome: x.np, lat: x.py, lng: x.px, chegam: (x.vs || []).map(v => v.t) })) };
  });
  throw new Error('Pedido inválido');
}

function doGet(e) {
  let r;
  try { r = { ok: true, dados: responder_(e.parameter) }; } catch (x) { r = { ok: false, erro: x.message }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
