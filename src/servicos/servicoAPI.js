

// O IP 10.0.2.2 é o padrão para o emulador Android (loopback para localhost).
const URL_BASE = 'http://10.0.2.2:8083';

/**
 * Cria um novo cliente no banco de dados (INSERT).
 * @param {Object} cliente - Objeto com nome e email.
 * @returns {Promise<Object>} O cliente criado.
 */
export const inserirCliente = async (cliente) => {
  const resposta = await fetch(`${URL_BASE}/clientes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cliente),
  });
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.message || 'Falha ao criar o cliente.');
  }
  return dados;
};

/**
 * Cria um novo pedido no banco de dados (INSERT).
 * @param {number} clienteId - ID do cliente.
 * @param {number} valor - Valor do pedido.
 * @returns {Promise<Object>} O resultado da criação.
 */
export const inserirPedido = async (clienteId, valor) => {
    const pedido = { clienteId, valor };
    const resposta = await fetch(`${URL_BASE}/pedidos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pedido),
    });
    const dados = await resposta.json();
    if (!resposta.ok) {
        throw new Error(dados.message || 'Falha ao criar o pedido.');
    }
    return dados;
};

/**
 * Obtém a lista de pedidos com dados do cliente (JOIN).
 * @returns {Promise<Array<Object>>} Lista de pedidos.
 */
export const obterListaPedidos = async () => {
  const resposta = await fetch(`${URL_BASE}/pedidos/lista`);
  if (!resposta.ok) {
    throw new Error('Falha ao buscar a lista de pedidos (JOIN).');
  }
  return resposta.json();
};

/**
 * Obtém o resumo de pedidos por cliente (GROUP BY).
 * @returns {Promise<Array<Object>>} Lista de resumos.
 */
export const obterResumoPedidos = async () => {
  const resposta = await fetch(`${URL_BASE}/pedidos/resumo`);
  if (!resposta.ok) {
    throw new Error('Falha ao buscar o resumo de pedidos (GROUP BY).');
  }
  return resposta.json();
};

// --- FUNÇÕES CRUD COMPLETAS PARA CLIENTES ---

/**
 * Obtém um cliente específico pelo ID.
 * @param {number} id - O ID do cliente.
 * @returns {Promise<Object>} O objeto do cliente.
 */
export const obterClientePorId = async (id) => {
  const resposta = await fetch(`${URL_BASE}/clientes/${id}`);
  if (!resposta.ok) {
    const dadosErro = await resposta.json();
    throw new Error(dadosErro.message || 'Cliente não encontrado.');
  }
  return resposta.json();
};

/**
 * Atualiza um cliente existente.
 * @param {number} id - O ID do cliente a ser atualizado.
 * @param {Object} cliente - Objeto com nome e email.
 */
export const atualizarCliente = async (id, cliente) => {
  const resposta = await fetch(`${URL_BASE}/clientes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cliente),
  });
  if (!resposta.ok) {
    const dadosErro = await resposta.json();
    throw new Error(dadosErro.message || 'Falha ao atualizar o cliente.');
  }
};

/**
 * Exclui um cliente pelo ID.
 * @param {number} id - O ID do cliente a ser excluído.
 */
export const excluirCliente = async (id) => {
  const resposta = await fetch(`${URL_BASE}/clientes/${id}`, {
    method: 'DELETE',
  });
  if (!resposta.ok) {
    const dadosErro = await resposta.json();
    throw new Error(dadosErro.message || 'Falha ao excluir o cliente. Verifique se há pedidos associados.');
  }
};

// --- FUNÇÕES CRUD BÁSICAS PARA PEDIDOS ---

/**
 * Obtém um pedido específico pelo ID.
 * @param {number} id - O ID do pedido.
 * @returns {Promise<Object>} O objeto do pedido.
 */
export const obterPedidoPorId = async (id) => {
  const resposta = await fetch(`${URL_BASE}/pedidos/${id}`);
  if (!resposta.ok) {
    const dadosErro = await resposta.json();
    throw new Error(dadosErro.message || 'Pedido não encontrado.');
  }
  return resposta.json();
};

/**
 * Atualiza um pedido existente.
 * @param {number} id - O ID do pedido a ser atualizado.
 * @param {Object} pedido - Objeto com clienteId e valor.
 */
export const atualizarPedido = async (id, pedido) => {
  const resposta = await fetch(`${URL_BASE}/pedidos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pedido),
  });
  if (!resposta.ok) {
    const dadosErro = await resposta.json();
    throw new Error(dadosErro.message || 'Falha ao atualizar o pedido.');
  }
};

/**
 * Exclui um pedido pelo ID.
 * @param {number} id - O ID do pedido a ser excluído.
 */
export const excluirPedido = async (id) => {
  const resposta = await fetch(`${URL_BASE}/pedidos/${id}`, {
    method: 'DELETE',
  });
  if (!resposta.ok) {
    const dadosErro = await resposta.json();
    throw new Error(dadosErro.message || 'Falha ao excluir o pedido.');
  }
};