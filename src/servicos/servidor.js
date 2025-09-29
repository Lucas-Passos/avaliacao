import express from 'express';
import mysql from 'mysql2/promise';

const aplicacao = express();
const porta = 8083; // Mantém a porta 8083, usada no servicoAPI.js

// Middleware para processar JSON e habilitar CORS
aplicacao.use(express.json());
aplicacao.use((requisicao, resposta, proximo) => {
  resposta.header('Access-Control-Allow-Origin', '*');
  resposta.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
  resposta.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  if (requisicao.method === 'OPTIONS') {
      return resposta.sendStatus(200);
  }
  proximo();
});

// --- Configuração de Conexão com Banco de Dados ---
const configuracaoBD = {
  host: '127.0.0.1',
  user: 'usuario',
  password: 'senha',
  database: 'vendasdb',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

let poolConexao;
async function criarPoolBD() {
  try {
    poolConexao = mysql.createPool(configuracaoBD);
    console.log('Pool de conexões com o banco de dados MySQL criado com sucesso!');
    await criarTabelas();
  } catch (erro) {
    console.error('ERRO CRÍTICO: Falha ao conectar ou criar tabelas:');
    console.error(erro);
    process.exit(1);
  }
}

// Função para criar as tabelas Cliente e Pedido
async function criarTabelas() {
  // 1. Criação da tabela clientes
  await poolConexao.execute(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL
    )
  `);

  // 2. Criação da tabela pedidos com chave estrangeira
  await poolConexao.execute(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      cliente_id INT NOT NULL,
      data DATETIME NOT NULL,
      valor DECIMAL(10, 2) NOT NULL,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    )
  `);
  console.log('Tabelas "clientes" e "pedidos" verificadas/criadas com sucesso.');
}

criarPoolBD();

// --- Rotas da API para Clientes e Pedidos (CRUD) ---

// 1. INCLUIR NOVO CLIENTE (POST /clientes)
aplicacao.post('/clientes', async (requisicao, resposta) => {
  const { nome, email } = requisicao.body;
  if (!nome || !email) {
    return resposta.status(400).json({ message: 'Nome e e-mail são obrigatórios.' });
  }

  try {
    const [resultado] = await poolConexao.execute(
      'INSERT INTO clientes (nome, email) VALUES (?, ?)',
      [nome, email]
    );
    resposta.status(201).json({
      message: 'Cliente incluído com sucesso!',
      id: resultado.insertId,
      nome,
      email
    });
  } catch (erro) {
    console.error('Erro ao incluir cliente:', erro);
    if (erro.code === 'ER_DUP_ENTRY') {
        return resposta.status(409).json({ message: 'E-mail já cadastrado.' });
    }
    resposta.status(500).json({ message: 'Erro interno ao incluir cliente.' });
  }
});

// 2. INCLUIR NOVO PEDIDO (POST /pedidos)
aplicacao.post('/pedidos', async (requisicao, resposta) => {
  const { clienteId, valor } = requisicao.body;
  const data = new Date().toISOString().slice(0, 19).replace('T', ' '); // Formato MySQL DATETIME

  if (!clienteId || !valor) {
    return resposta.status(400).json({ message: 'Cliente ID e valor são obrigatórios.' });
  }

  try {
    const [resultado] = await poolConexao.execute(
      'INSERT INTO pedidos (cliente_id, data, valor) VALUES (?, ?, ?)',
      [clienteId, data, valor]
    );
    resposta.status(201).json({
      message: 'Pedido incluído com sucesso!',
      id: resultado.insertId
    });
  } catch (erro) {
    console.error('Erro ao incluir pedido:', erro);
    if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
         return resposta.status(400).json({ message: 'Cliente ID não encontrado.' });
    }
    resposta.status(500).json({ message: 'Erro interno ao incluir pedido.' });
  }
});

// 3. CONSULTA 1: Listagem de pedidos com dados do cliente (JOIN)
aplicacao.get('/pedidos/lista', async (requisicao, resposta) => {
  try {
    const [linhas] = await poolConexao.execute(`
      SELECT p.id AS pedido_id, c.nome AS cliente_nome, p.data, p.valor
      FROM pedidos p
      JOIN clientes c ON p.cliente_id = c.id
      ORDER BY p.data DESC;
    `);
    return resposta.json(linhas);
  } catch (erro) {
    console.error('Erro na consulta JOIN:', erro);
    resposta.status(500).json({ message: 'Erro interno do servidor na Consulta 1.' });
  }
});

// 4. CONSULTA 2: Resumo de pedidos por cliente com total gasto (GROUP BY)
aplicacao.get('/pedidos/resumo', async (requisicao, resposta) => {
  try {
    const [linhas] = await poolConexao.execute(`
      SELECT
          c.nome AS cliente_nome,
          COUNT(p.id) AS total_pedidos,
          SUM(p.valor) AS total_gasto
      FROM clientes c
      JOIN pedidos p ON c.id = p.cliente_id
      GROUP BY c.id, c.nome
      ORDER BY total_gasto DESC;
    `);
    return resposta.json(linhas);
  } catch (erro) {
    console.error('Erro na consulta GROUP BY:', erro);
    resposta.status(500).json({ message: 'Erro interno do servidor na Consulta 2.' });
  }
});

// --- FUNÇÕES CRUD COMPLETAS PARA CLIENTES ---

// 5. CONSULTA 1: OBTER CLIENTE POR ID (GET /clientes/:id)
aplicacao.get('/clientes/:id', async (requisicao, resposta) => {
  const idCliente = parseInt(requisicao.params.id);
  if (isNaN(idCliente)) {
    return resposta.status(400).json({ message: 'ID de cliente inválido.' });
  }
  try {
    const [linhas] = await poolConexao.execute(
      'SELECT id, nome, email FROM clientes WHERE id = ?',
      [idCliente]
    );
    if (linhas.length === 0) {
      return resposta.status(404).json({ message: 'Cliente não encontrado.' });
    }
    resposta.json(linhas[0]);
  } catch (erro) {
    console.error('Erro ao buscar cliente por ID:', erro);
    resposta.status(500).json({ message: 'Erro interno do servidor.' });
  }
});

// 6. ATUALIZAR CLIENTE (PUT /clientes/:id)
aplicacao.put('/clientes/:id', async (requisicao, resposta) => {
  const idCliente = parseInt(requisicao.params.id);
  const { nome, email } = requisicao.body;
  if (isNaN(idCliente) || !nome || !email) {
    return resposta.status(400).json({ message: 'Dados de cliente incompletos ou ID inválido.' });
  }

  try {
    const [resultado] = await poolConexao.execute(
      'UPDATE clientes SET nome = ?, email = ? WHERE id = ?',
      [nome, email, idCliente]
    );

    if (resultado.affectedRows === 0) {
      return resposta.status(404).json({ message: 'Cliente não encontrado para atualização.' });
    }

    resposta.json({ message: 'Cliente atualizado com sucesso!' });
  } catch (erro) {
    console.error('Erro ao atualizar cliente:', erro);
    if (erro.code === 'ER_DUP_ENTRY') {
      return resposta.status(409).json({ message: 'E-mail já cadastrado por outro cliente.' });
    }
    resposta.status(500).json({ message: 'Erro interno ao atualizar cliente.' });
  }
});

// 7. EXCLUIR CLIENTE (DELETE /clientes/:id)
aplicacao.delete('/clientes/:id', async (requisicao, resposta) => {
  const idCliente = parseInt(requisicao.params.id);
  if (isNaN(idCliente)) {
    return resposta.status(400).json({ message: 'ID de cliente inválido.' });
  }

  try {
    // Nota: A exclusão falhará se houver pedidos associados (chave estrangeira)
    const [resultado] = await poolConexao.execute(
      'DELETE FROM clientes WHERE id = ?',
      [idCliente]
    );

    if (resultado.affectedRows === 0) {
      return resposta.status(404).json({ message: 'Cliente não encontrado para exclusão.' });
    }

    resposta.json({ message: 'Cliente excluído com sucesso!' });
  } catch (erro) {
    console.error('Erro ao excluir cliente:', erro);
    if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
         return resposta.status(409).json({ message: 'Não é possível excluir: Cliente tem pedidos associados.' });
    }
    resposta.status(500).json({ message: 'Erro interno ao excluir cliente.' });
  }
});

// --- FUNÇÕES CRUD BÁSICAS PARA PEDIDOS ---

// 8. CONSULTA 1: OBTER PEDIDO POR ID (GET /pedidos/:id)
aplicacao.get('/pedidos/:id', async (requisicao, resposta) => {
  const idPedido = parseInt(requisicao.params.id);
  if (isNaN(idPedido)) {
    return resposta.status(400).json({ message: 'ID de pedido inválido.' });
  }
  try {
    const [linhas] = await poolConexao.execute(
      'SELECT id, cliente_id, data, valor FROM pedidos WHERE id = ?',
      [idPedido]
    );
    if (linhas.length === 0) {
      return resposta.status(404).json({ message: 'Pedido não encontrado.' });
    }
    // Formata a data e o valor para o cliente
    const pedido = linhas[0];
    pedido.valor = parseFloat(pedido.valor);
    resposta.json(pedido);
  } catch (erro) {
    console.error('Erro ao buscar pedido por ID:', erro);
    resposta.status(500).json({ message: 'Erro interno do servidor.' });
  }
});

// 9. ATUALIZAR PEDIDO (PUT /pedidos/:id)
aplicacao.put('/pedidos/:id', async (requisicao, resposta) => {
  const idPedido = parseInt(requisicao.params.id);
  const { clienteId, valor } = requisicao.body; // clienteId e valor podem ser alterados
  
  if (isNaN(idPedido) || !clienteId || !valor) {
    return resposta.status(400).json({ message: 'Dados de pedido incompletos ou ID inválido.' });
  }

  try {
    const [resultado] = await poolConexao.execute(
      'UPDATE pedidos SET cliente_id = ?, valor = ? WHERE id = ?',
      [clienteId, valor, idPedido]
    );

    if (resultado.affectedRows === 0) {
      return resposta.status(404).json({ message: 'Pedido não encontrado para atualização.' });
    }

    resposta.json({ message: 'Pedido atualizado com sucesso!' });
  } catch (erro) {
    console.error('Erro ao atualizar pedido:', erro);
    if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
         return resposta.status(400).json({ message: 'Cliente ID não encontrado para o pedido.' });
    }
    resposta.status(500).json({ message: 'Erro interno ao atualizar pedido.' });
  }
});

// 10. EXCLUIR PEDIDO (DELETE /pedidos/:id)
aplicacao.delete('/pedidos/:id', async (requisicao, resposta) => {
  const idPedido = parseInt(requisicao.params.id);
  if (isNaN(idPedido)) {
    return resposta.status(400).json({ message: 'ID de pedido inválido.' });
  }

  try {
    const [resultado] = await poolConexao.execute(
      'DELETE FROM pedidos WHERE id = ?',
      [idPedido]
    );

    if (resultado.affectedRows === 0) {
      return resposta.status(404).json({ message: 'Pedido não encontrado para exclusão.' });
    }

    resposta.json({ message: 'Pedido excluído com sucesso!' });
  } catch (erro) {
    console.error('Erro ao excluir pedido:', erro);
    resposta.status(500).json({ message: 'Erro interno ao excluir pedido.' });
  }
});

// --- Inicia o Servidor HTTP ---
aplicacao.listen(porta, () => {
  console.log(`Servidor API Node.js ouvindo em http://localhost:${porta}`);
});