const a = require('node:assert'), L = require('./logica.js');
const t = { nome: 'Aula', de: 'Rua A, 1', para: 'Escola B', hora: '08:00', dias: [1, 2, 3, 4, 5], folga: 10, maps: 60 };
const v = m => m.map(min => ({ min }));
const seg = (h, m = 0) => new Date(2026, 11, 28, h, m); // segunda

a.equal(L.diaDe(L.proximo(t, new Date(2026, 11, 25, 9))), '2026-12-28');   // sexta depois da aula pula o fim de semana
a.equal(L.diaDe(L.proximo(t, seg(7))), '2026-12-28');
a.equal(L.diaDe(L.proximo(t, seg(8))), '2026-12-29');                      // na hora exata já é o próximo
a.equal(L.diaDe(L.proximo({ ...t, dias: [1] }, seg(9))), '2027-01-04');    // uma vez por semana, virando o ano
a.equal(L.proximo({ ...t, dias: [] }, seg(7)), null);

const f = (y, m, d) => L.feriado(new Date(y, m - 1, d));
a.equal(f(2026, 12, 25), 'Natal'); a.equal(f(2026, 12, 28), undefined);
a.equal(f(2026, 4, 3), 'Sexta-feira Santa'); a.equal(f(2027, 2, 9), 'Carnaval'); a.equal(f(2027, 5, 27), 'Corpus Christi'); a.equal(f(2025, 4, 18), 'Sexta-feira Santa');
a.equal(L.diaDe(L.proximo(t, new Date(2026, 11, 24, 21), L.feriado)), '2026-12-28');                 // véspera de Natal cai na segunda
a.equal(L.diaDe(L.plano({ ...t, dias: [5] }, [], new Date(2026, 11, 24, 21), { pula: L.feriado }).aula), '2027-01-08'); // pula Natal e Ano-Novo

a.deepEqual(L.reserva(v([50, 50]), 60), { min: 69, fonte: 'maps' });
a.equal(L.reserva(v([71, 38, 41, 42, 44, 45, 47, 48, 52, 58]), 60).min, 58);

let p = L.plano(t, [], seg(6));
a.equal(L.horaDe(p.sai), '6h41'); a.equal(p.falta, 41);
p = L.plano(t, [], seg(7), { chuva: true, linha: true });
a.equal(L.horaDe(p.sai), '6h13'); a.equal(p.falta, -47);

const prev = { time: ['2026-12-28T05:00', '2026-12-28T06:00', '2026-12-28T07:00'], precipitation_probability: [99, 20, 70] };
a.equal(L.chanceChuva(prev, seg(8)), 70);
a.equal(L.chanceChuva(null, seg(8)), null);
a.ok(L.linkMaps(t, seg(8)).endsWith('8j1798444800!3e3'));
a.ok(L.linkMaps(t, seg(8), true).includes('travelmode=transit'));
a.ok(!L.linkAgenda(t, p).includes('Rua'));                                 // endereço não vai pra Agenda
a.deepEqual(L.mediaPorLinha([{ min: 60, linha: 'x' }, { min: 50, linha: 'y' }, { min: 70, linha: 'x' }, { min: 9 }])[0], { linha: 'y', n: 1, media: 50 });

const vivo = [{ linha: 'A', cl: 1, cp: 9, pe: 5 }, { linha: 'B', cl: 2, cp: 8, pe: 3 }];
const q = L.fila(vivo, [{ cl: 1, cp: 9, chegam: [{ t: '07:04' }, { t: '07:20' }] }, { cl: 2, cp: 8, chegam: [{ t: '07:10' }, { t: '06:58' }] }, { cl: 7, cp: 7, chegam: [{ t: '07:01' }] }], seg(7));
a.deepEqual(q.map(x => [x.linha, x.em, x.folga]), [['A', 4, -1], ['B', 10, 7], ['A', 20, 15]]);
a.equal(L.fila(vivo, [{ cl: 1, cp: 9, chegam: [{ t: '00:05' }] }], seg(23, 50))[0].em, 15);
a.ok(Math.abs(L.metros({ lat: -23.5, lng: -46.6 }, { lat: -23.501, lng: -46.6 }) - 111) < 2); a.equal(L.aPe(150), 3);

// Rota reta de 3 km pro sul, ponto aos 2 km, 200 m por minuto
const g = { linha: 'G', pe: 3, mpm: 200, ponto: 2, rota: [0, 1, 2, 3].map(i => [-23.5 - i / 111.195, -46.6]) };
const bus = (km, seg = 0, lng = -46.6) => ({ lat: -23.5 - km / 111.195, lng, ta: new Date(+new Date(2026, 11, 28, 7) - seg * 1000).toISOString() });
const r = L.peloGps(g, [bus(1), bus(1, 120), bus(0.02), bus(2.03), bus(2.5), bus(1, 0, -46.61), bus(1, 600)], seg(7));
a.deepEqual(r.map(x => [x.em, x.max, x.inicio]), [[1, 5, false], [0, 3, false], [3, 10, true], [0, 0, false]]); // já passou, fora da rota e GPS velho somem
a.equal(r[0].resta, 1000); a.equal(r[0].folga, -2);
const [m1] = L.peloGps(g, [{ ...bus(1), id: 'x' }], seg(7), { x: [{ ta: +seg(7) - 2 * 60000, resta: 1800 }] }); // andou 800 m em 2 min
a.deepEqual([m1.em, m1.max], [1, 5]);
console.log('tudo certo');
