# Saio agora?

Diz a hora de sair de casa pra chegar no horário e lembra o que vai na mochila.

- Abra `index.html` no navegador. Não precisa instalar nada.
- Endereços e viagens ficam só no navegador (localStorage). **Nunca coloque endereço no código**: o repositório pode ser público.
- Com 5 viagens registradas, a reserva passa a ser o tempo que cobriu 9 de cada 10. Antes disso, é o tempo do Maps mais 15%.
- Feriados nacionais, do estado e da cidade de São Paulo são pulados; dá pra dizer "vou sim" ou "não vou" em cada dia.
- Chuva: Open-Meteo, sem chave.
- Testes: `node teste.js`

## Ônibus ao vivo (opcional)
O app pergunta a um script seu no Google Apps Script, que guarda a chave da SPTrans. A chave nunca passa pelo site.

1. Crie a chave na [área de desenvolvedores da SPTrans](https://www.sptrans.com.br/desenvolvedores/).
2. Crie um projeto no [Apps Script](https://script.google.com) e cole `apps-script/Code.gs`.
3. Em Configurações do projeto > Propriedades do script, crie `CHAVE` com a chave.
4. Implante como App da Web: executar como você, acesso para qualquer pessoa.
5. No app, em Trajetos, cole o endereço que termina em `/exec`. **Trate esse endereço como senha: não coloque no código.**

Como a chegada é calculada:
- Se a SPTrans prevê a chegada no ponto, o app mostra a previsão dela.
- Se não prevê (comum em linhas de bairro), estima pelo GPS: distância que falta no trajeto dividida pelo ritmo do ônibus. O trajeto vem do GTFS da SPTrans e fica no backup do usuário, no campo `vivo[].rota`.

## Próxima fase
Aviso "sai agora" sozinho, sem abrir o app.
