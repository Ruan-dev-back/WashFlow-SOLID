const test = require('node:test');
const assert = require('node:assert/strict');
process.env.DB_DIALECT = process.env.WASHFLOW_TEST_POSTGRES === '1' ? 'postgres' : 'sqlite';
process.env.DB_STORAGE = ':memory:';
if (process.env.WASHFLOW_TEST_POSTGRES === '1' && process.env.DB_NAME !== 'washflow_test') {
  throw new Error('Teste destrutivo permitido apenas no banco dedicado washflow_test.');
}
const { sequelize, Usuario, Servico, Atendimento, Cliente, Veiculo } = require('../src/models');
const { services } = require('../src/container');

test('entrada concorrente, rollback e ordem de atendimento', async () => {
  await sequelize.sync({ force: true });
  try {
    const usuario = await Usuario.create({ nome: 'Teste', login: 'teste', senhaHash: 'hash', perfil: 'FUNCIONARIO' });
    const servico = await Servico.create({ nome: 'Simples', preco: 40, duracaoEstimadaMinutos: 30 });
    const entrada = { placa: 'ABC1234', modelo: 'Gol', nomeCliente: 'Ana', telefone: '11999999999', servicoId: servico.id };
    const resultados = await Promise.allSettled([
      services.atendimento.registrarEntrada(entrada, usuario.id),
      services.atendimento.registrarEntrada(entrada, usuario.id),
    ]);
    assert.equal(resultados.filter(x => x.status === 'fulfilled').length, 1);
    assert.equal(resultados.find(x => x.status === 'rejected').reason.status, 409);
    assert.equal(await Atendimento.count(), 1);
    // O usuario inexistente provoca falha de FK apos criar cliente e veiculo.
    await assert.rejects(services.atendimento.registrarEntrada({ ...entrada, placa: 'DEF1234', telefone: '11888888888' }, usuario.id + 10000));
    assert.equal(await Cliente.count(), 1);
    assert.equal(await Veiculo.count(), 1);
    const primeiro = resultados.find(x => x.status === 'fulfilled').value;
    const segundo = await services.atendimento.registrarEntrada({ ...entrada, placa: 'XYZ1234' }, usuario.id);
    await assert.rejects(services.fila.avancarStatus(segundo.id), { status: 409 });
    await services.fila.avancarStatus(primeiro.id);
    await services.fila.avancarStatus(primeiro.id);
    await services.fila.avancarStatus(primeiro.id);
    assert.equal((await services.fila.avancarStatus(segundo.id)).status, 'EM_LAVAGEM');
    const retorno = await services.atendimento.registrarEntrada(entrada, usuario.id);
    assert.equal(retorno.posicao, 2);
  } finally { await sequelize.close(); }
});
