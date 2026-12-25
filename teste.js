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
console.log('tudo certo');
