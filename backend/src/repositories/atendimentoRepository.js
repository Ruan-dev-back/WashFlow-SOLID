/**
 * Camada de Persistencia -- atendimentos.
 *
 * A consulta listarEmAndamento e a que materializa a "fila": atendimentos
 * ainda no patio, na ordem de chegada.
 */
const { Op } = require('sequelize');
const { Atendimento, Veiculo, Cliente, Servico } = require('../models');
const { STATUS_EM_ANDAMENTO } = require('../config/constants');

/** Traz sempre veiculo, dono e servico -- o painel precisa dos tres. */
const INCLUDES = [
  {
    model: Veiculo,
    as: 'veiculo',
    include: [{ model: Cliente, as: 'cliente' }],
  },
  { model: Servico, as: 'servico' },
];

const listarEmAndamento = (opcoes = {}) =>
  Atendimento.findAll({
    where: { status: { [Op.in]: STATUS_EM_ANDAMENTO } },
    include: INCLUDES,
    order: [['horaEntrada', 'ASC'], ['id', 'ASC']],
    ...opcoes,
  });

const buscarPorId = (id, opcoes = {}) => Atendimento.findByPk(id, { include: INCLUDES, ...opcoes });

/** Impede que o mesmo veiculo seja colocado duas vezes na fila. */
const buscarEmAndamentoPorVeiculo = (veiculoId, opcoes = {}) =>
  Atendimento.findOne({
    where: { veiculoId, status: { [Op.in]: STATUS_EM_ANDAMENTO } },
    ...opcoes,
  });

const listarFinalizadosEntre = (inicio, fim) =>
  Atendimento.findAll({
    where: {
      status: 'FINALIZADO',
      horaFim: { [Op.gte]: inicio, [Op.lt]: fim },
    },
    include: INCLUDES,
    order: [['horaFim', 'DESC']],
  });

const criar = (dados, opcoes = {}) => Atendimento.create(dados, opcoes);

const salvar = (atendimento, opcoes = {}) => atendimento.save(opcoes);

module.exports = {
  listarEmAndamento,
  listarFinalizadosEntre,
  buscarPorId,
  buscarEmAndamentoPorVeiculo,
  criar,
  salvar,
};
