/**
 * Camada de Persistencia -- clientes.
 */
const { Cliente, Veiculo } = require('../models');

const listar = () =>
  Cliente.findAll({
    include: [{ model: Veiculo, as: 'veiculos' }],
    order: [['nome', 'ASC']],
  });

const buscarPorId = (id) =>
  Cliente.findByPk(id, { include: [{ model: Veiculo, as: 'veiculos' }] });

const buscarPorTelefone = (telefone, opcoes = {}) => Cliente.findOne({ where: { telefone }, ...opcoes });

const criar = (dados, opcoes = {}) => Cliente.create(dados, opcoes);

module.exports = { listar, buscarPorId, buscarPorTelefone, criar };
