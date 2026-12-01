const test = require('node:test');
const assert = require('node:assert/strict');
const { criarTelegramClient } = require('../src/infrastructure/telegram/telegramClient');
const { criarNotificacaoService } = require('../src/services/notificacaoService');
const { criarRelatorioService } = require('../src/services/relatorioService');

test('Telegram envia ao chat configurado usando Bot API', async () => {
  const chamadas = [];
  const telegram = criarTelegramClient({
    token: 'token-de-teste',
    fetchImpl: async (url, options) => {
      chamadas.push({ url, options });
      return { ok: true, status: 200, json: async () => ({ ok: true, result: { message_id: 7 } }) };
    },
  });
  await telegram.enviar('Teste de entrega', '1234');
  assert.equal(chamadas.length, 1);
  assert.equal(JSON.parse(chamadas[0].options.body).chat_id, '1234');
  assert.equal(JSON.parse(chamadas[0].options.body).text, 'Teste de entrega');
});

test('falha do Telegram fica pendente e nao derruba atendimento', async () => {
  const item = { id: 1, tentativas: 0, atendimento: { veiculo: { placa: 'ABC1D23', cliente: { nome:'Ana', telegramVinculo:{ chatId:'777' } } }, servico: { nome: 'Simples' } } };
  const chamadas = [];
  const notificacoes = {
    enfileirar: async (id) => { chamadas.push(['fila', id]); return { id }; },
    listarPendentes: async () => [item],
    marcarEnviado: async () => { chamadas.push(['enviado']); },
    marcarFalha: async (_item, erro) => { chamadas.push(['falhou', erro]); },
    listarRecentes: async () => [],
    adiarSemVinculo: async () => { chamadas.push(['sem-vinculo']); },
  };
  const telegram = { configurado: true, enviar: async () => { throw new Error('indisponivel'); } };
  const servico = criarNotificacaoService({ notificacoes, telegram });
  await servico.enfileirarFinalizacao({ id: 8 });
  assert.equal(await servico.processarPendentes(), 0);
  assert.deepEqual(chamadas, [['fila', 8], ['falhou', 'indisponivel']]);
});

test('relatorio agrega histórico e media das finalizacoes', async () => {
  const relatorio = criarRelatorioService({
    atendimentos: { listarFinalizadosEntre: async () => [
      { id: 1, veiculo: { placa: 'ABC1234', cliente: { nome: 'Ana' } },
        servico: { nome: 'Simples' }, horaEntrada: new Date('2026-10-26T12:00:00Z'),
        horaInicio: new Date('2026-10-26T12:00:00Z'), horaFim: new Date('2026-10-26T12:30:00Z') },
      { id: 2, veiculo: { placa: 'XYZ9876', cliente: { nome: 'Bia' } },
        servico: { nome: 'Simples' }, horaEntrada: new Date('2026-10-26T13:00:00Z'),
        horaInicio: new Date('2026-10-26T13:00:00Z'), horaFim: new Date('2026-10-26T14:00:00Z') },
    ] },
  });
  const dados = await relatorio.consultar('2026-10-26');
  assert.equal(dados.totalFinalizados, 2);
  assert.equal(dados.tempoMedioMinutos, 45);
  assert.equal(dados.porServico.Simples, 2);
});


test('cada aviso vai somente ao Telegram do cliente correto; sem vinculo permanece pendente', async () => {
  const criarItem = (id, chatId) => ({
    id, tentativas: 0, atendimento: {
      veiculo: {
        placa: 'ABC' + id + '234',
        cliente: { nome: 'Cliente ' + id, telegramVinculo: chatId ? { chatId } : null },
      },
      servico: { nome: 'Lavagem' },
    },
  });
  const enviados = [];
  const pendentes = [];
  const notificacoes = {
    listarPendentes: async () => [criarItem(1, 'chat-A'), criarItem(2, 'chat-B'), criarItem(3, null)],
    marcarEnviado: async (item) => enviados.push('finalizado-' + item.id),
    adiarSemVinculo: async (item) => pendentes.push(item.id),
    marcarFalha: async () => assert.fail('Nao deveria falhar'),
  };
  const telegram = {
    configurado: true,
    enviar: async (mensagem, chatId) => enviados.push({ chatId, mensagem }),
  };
  const svc = criarNotificacaoService({ notificacoes, telegram });
  assert.equal(await svc.processarPendentes(), 2);
  assert.deepEqual(enviados.filter((x) => typeof x === 'object').map((x) => x.chatId), ['chat-A', 'chat-B']);
  assert.deepEqual(pendentes, [3]);
});

 test('relatorio rejeita datas inexistentes', async () => {
  const svc = criarRelatorioService({ atendimentos: { listarFinalizadosEntre: async () => assert.fail('data invalida') } });
  await assert.rejects(svc.consultar('2026-02-30'), { status: 400 });
  await assert.rejects(svc.consultar('2026-13-01'), { status: 400 });
});
