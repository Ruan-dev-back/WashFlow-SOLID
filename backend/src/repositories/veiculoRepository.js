/**
 * Camada de Persistencia -- veiculos.
 */
const { Veiculo, Cliente } = require('../models');

const listar = () =>
  Veiculo.findAll({
    include: [{ model: Cliente, as: 'cliente' }],
    order: [['placa', 'ASC']],
  });

const buscarPorPlaca = (placa, opcoes = {}) =>
  Veiculo.findOne({
    where: { placa },
    ...opcoes,
    include: [{ model: Cliente, as: 'cliente' }],
  });

const criar = (dados, opcoes = {}) => Veiculo.create(dados, opcoes);

module.exports = { listar, buscarPorPlaca, criar };
