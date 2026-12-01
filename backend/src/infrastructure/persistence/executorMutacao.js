const { Transaction } = require('sequelize');

// Serializa mutacoes do patio no processo e usa o bloqueio transacional
// do banco: SQLite IMMEDIATE / PostgreSQL advisory lock da aplicacao.
function criarExecutorMutacao(sequelize) {
  let ultima = Promise.resolve();
  return function executarMutacao(fn) {
    const executar = async () => {
      const sqlite = sequelize.getDialect() === 'sqlite';
      return sequelize.transaction(sqlite ? { type: Transaction.TYPES.IMMEDIATE } : {}, async (transaction) => {
        if (sequelize.getDialect() === 'postgres') {
          await sequelize.query('SELECT pg_advisory_xact_lock(804127)', { transaction });
        }
        return fn({ transaction });
      });
    };
    const tarefa = ultima.then(executar, executar);
    ultima = tarefa.catch(() => {});
    return tarefa;
  };
}
module.exports = { criarExecutorMutacao };
