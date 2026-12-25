# Saio agora?

Diz a hora de sair de casa pra chegar no horário e lembra o que vai na mochila.

- Abra `index.html` no navegador. Não precisa instalar nada.
- Endereços e viagens ficam só no navegador (localStorage). **Nunca coloque endereço no código**: o repositório pode ser público.
- Com 5 viagens registradas, a reserva passa a ser o tempo que cobriu 9 de cada 10. Antes disso, é o tempo do Maps mais 15%.
- Feriados nacionais, do estado e da cidade de São Paulo são pulados; dá pra dizer "vou sim" ou "não vou" em cada dia.
- Chuva: Open-Meteo, sem chave.
- Testes: `node teste.js`

## Próximas fases
1. Rota ao vivo e aviso "sai agora" (Routes API, chave guardada fora do site).
2. Ônibus em tempo real (Olho Vivo, SPTrans).
