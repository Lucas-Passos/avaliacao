// ARQUIVO MODIFICADO: src/telas/TelaCrudDemo.js (Antigo telaPedidos.js)

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Button, Alert, ActivityIndicator } from 'react-native';
import {
    inserirCliente,
    inserirPedido,
    obterListaPedidos,
    obterResumoPedidos,
    obterClientePorId,
    atualizarCliente,
    excluirCliente,
    obterPedidoPorId,
    atualizarPedido,
    excluirPedido
} from '../servicos/servicoAPI';

// Variáveis para armazenar IDs de clientes e pedidos inseridos no início da demo
let CLIENTE_ID_TESTE_1 = null;
let CLIENTE_ID_TESTE_2 = null;
let PEDIDO_ID_TESTE_1 = null; // Usado para UPDATE/DELETE

const TelaCrud = () => {
    const [log, setLog] = useState([]);
    const [estaCarregando, setEstaCarregando] = useState(false);

    const logMessage = (message) => {
        setLog(prevLog => [...prevLog, message]);
        // console.log(message); // Exibe no console do Metro/Dispositivo
    };

    const formatCurrency = (value) => {
        return parseFloat(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    };

    // Função para limpar o banco de dados antes de cada demonstração (opcional, mas útil para testes)
    const limparBancoDemo = async () => {
        // Tenta excluir todos os clientes e seus pedidos (é preciso excluir pedidos antes)
        try {
            logMessage('Tentando limpar dados anteriores...');
            // Assumindo que os IDs de teste são 1, 2, 3...
            for (let id = 1; id <= 10; id++) {
                // Tentativa de exclusão de pedidos, pode falhar se não existirem
                await excluirPedido(id).catch(() => {}); 
            }
             for (let id = 1; id <= 5; id++) {
                // Tentativa de exclusão de clientes, pode falhar se não existirem
                await excluirCliente(id).catch(() => {});
            }
            logMessage('Limpeza básica concluída. Se houver falhas, reinicie o MySQL/servidor.');
        } catch (error) {
            // Ignora erros de exclusão, pois os registros podem não existir
        }
    };


    const runDemo = async () => {
        setLog([]); // Limpa o log anterior
        setEstaCarregando(true);
        logMessage('--- Iniciando Demonstração CRUD Completo (Verificar Console) ---');
        
        try {
            // Limpa o banco de dados antes de inserir novos dados
            await limparBancoDemo(); 
            
            // --- 1. Inclusão de Clientes (CREATE) ---
            logMessage('\n--- 1. CREATE: Incluindo Clientes de Exemplo ---');
            
            const joao = await inserirCliente({ nome: 'João Silva', email: 'joao.silva@exemplo.com' });
            CLIENTE_ID_TESTE_1 = joao.id;
            logMessage(`✅ Cliente 1 (João) incluído. ID: ${CLIENTE_ID_TESTE_1}`);

            const maria = await inserirCliente({ nome: 'Maria Oliveira', email: 'maria.oliveria@exemplo.com' });
            CLIENTE_ID_TESTE_2 = maria.id;
            logMessage(`✅ Cliente 2 (Maria) incluída. ID: ${CLIENTE_ID_TESTE_2}`);
            
            // --- 2. Inclusão de Pedidos (CREATE) ---
            logMessage('\n--- 2. CREATE: Incluindo Pedidos de Exemplo ---');
            
            // Pedidos para João
            await inserirPedido(CLIENTE_ID_TESTE_1, 450.50);
            const pedido2 = await inserirPedido(CLIENTE_ID_TESTE_1, 120.00); 
            PEDIDO_ID_TESTE_1 = pedido2.id; // Guardamos este ID para UPDATE/DELETE
            logMessage(`✅ Pedido 1 (João) e Pedido 2 (ID: ${PEDIDO_ID_TESTE_1}) incluídos.`);

            // Pedidos para Maria
            await inserirPedido(CLIENTE_ID_TESTE_2, 300.75);
            await inserirPedido(CLIENTE_ID_TESTE_2, 79.90);
            logMessage('✅ Pedidos 3 e 4 (Maria) incluídos.');

            // --- 3. Consulta Simples (READ por ID) ---
            logMessage('\n--- 3. READ por ID: Buscando Cliente e Pedido ---');
            
            const clienteBuscado = await obterClientePorId(CLIENTE_ID_TESTE_1);
            logMessage(`✅ Cliente (ID ${CLIENTE_ID_TESTE_1}) Encontrado: ${clienteBuscado.nome}`);
            
            const pedidoBuscado = await obterPedidoPorId(PEDIDO_ID_TESTE_1);
            logMessage(`✅ Pedido (ID ${PEDIDO_ID_TESTE_1}) Encontrado: ${formatCurrency(pedidoBuscado.valor)}`);
            

            // --- 4. Atualização (UPDATE) ---
            logMessage('\n--- 4. UPDATE: Alterando Cliente e Pedido ---');
            
            // Atualiza o nome de João para João Batista
            await atualizarCliente(CLIENTE_ID_TESTE_1, { 
                nome: 'João Batista', 
                email: 'joao.silva@exemplo.com' // Email deve permanecer único
            });
            const clienteAtualizado = await obterClientePorId(CLIENTE_ID_TESTE_1);
            logMessage(`✅ Cliente (ID ${CLIENTE_ID_TESTE_1}) Atualizado. Novo Nome: ${clienteAtualizado.nome}`);

            // Atualiza o valor do Pedido 2
            await atualizarPedido(PEDIDO_ID_TESTE_1, {
                clienteId: CLIENTE_ID_TESTE_1, 
                valor: 999.99 
            });
            const pedidoAtualizado = await obterPedidoPorId(PEDIDO_ID_TESTE_1);
            logMessage(`✅ Pedido (ID ${PEDIDO_ID_TESTE_1}) Atualizado. Novo Valor: ${formatCurrency(pedidoAtualizado.valor)}`);
            

            // --- 5. Consulta 1: Listagem de pedidos com dados do cliente (JOIN) - REQUISITO SA ---
            logMessage('\n--- 5. SELECT: Pedidos com Cliente (JOIN) - Resultado Final ---');
            const listaPedidos = await obterListaPedidos();
            listaPedidos.forEach(p => {
                const data = p.data.substring(0, 10);
                logMessage(`  Pedido #${p.pedido_id} | Cliente: ${p.cliente_nome} | Data: ${data} | Valor: ${formatCurrency(p.valor)}`);
            });
            
            // --- 6. Consulta 2: Resumo de pedidos por cliente com total gasto (GROUP BY) - REQUISITO SA ---
            logMessage('\n--- 6. SELECT: Resumo por Cliente (GROUP BY) - Resultado Final ---');
            const resumo = await obterResumoPedidos();
            resumo.forEach(r => {
                logMessage(`  Cliente: ${r.cliente_nome} | Total Pedidos: ${r.total_pedidos} | Total Gasto: ${formatCurrency(r.total_gasto)}`);
            });


            // --- 7. Exclusão (DELETE) ---
            logMessage('\n--- 7. DELETE: Excluindo Pedido de Teste ---');
            
            await excluirPedido(PEDIDO_ID_TESTE_1);
            logMessage(`✅ Pedido (ID ${PEDIDO_ID_TESTE_1}) Excluído com sucesso!`);
            
            // Tentativa de buscar o pedido excluído (deve falhar)
            try {
                await obterPedidoPorId(PEDIDO_ID_TESTE_1);
            } catch (error) {
                logMessage(`✅ Tentativa de buscar Pedido ${PEDIDO_ID_TESTE_1} falhou, como esperado (404).`);
            }
            
            // Nota: Não excluímos os clientes para evitar falhas de chave estrangeira com os outros pedidos.

        } catch (error) {
            logMessage(`\n❌ ERRO FATAL: ${error.message}`);
            Alert.alert('Erro na Demonstração', `Verifique se o servidor Node.js (servidor.js) está rodando na porta 8083 e se o IP em servicoAPI.js está correto. Detalhe: ${error.message}`);
        } finally {
            logMessage('\n--- Demonstração CRUD Concluída ---');
            setEstaCarregando(false);
        }
    };

    useEffect(() => {
        runDemo();
    }, []);

    return (
        <View style={estilos.container}>
            <Text style={estilos.header}>Demo CRUD Completo (Console)</Text>
            <Text style={estilos.instrucao}>O script executa CREATE, READ por ID, UPDATE, DELETE e os SELECTs obrigatórios (JOIN e GROUP BY), exibindo o log completo no console.</Text>
            
            {estaCarregando ? (
                <View style={estilos.centralizado}>
                    <ActivityIndicator size="large" />
                    <Text>Executando script de demonstração CRUD...</Text>
                </View>
            ) : (
                <View style={estilos.containerLog}>
                    <Text style={estilos.subHeader}>Log de Execução na Tela (Resumido):</Text>
                    <ScrollView style={{flex: 1, borderWidth: 1, borderColor: '#ccc', padding: 5, backgroundColor: '#fff'}}>
                        {log.map((msg, index) => (
                            <Text 
                                key={index} 
                                style={[estilos.logText, msg.startsWith('✅') ? estilos.logSucesso : msg.startsWith('❌') ? estilos.logErro : {}]}
                            >
                                {msg}
                            </Text>
                        ))}
                    </ScrollView>
                    <View style={estilos.rodapeBotao}>
                        <Button title="Rodar Demonstração Novamente" onPress={runDemo} />
                    </View>
                </View>
            )}
        </View>
    );
};

const estilos = StyleSheet.create({
    container: { 
        flex: 1, 
        padding: 20, 
        backgroundColor: '#f5f5f5' 
    },
    centralizado: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: { 
        fontSize: 18, 
        fontWeight: 'bold', 
        marginBottom: 10, 
        textAlign: 'center' 
    },
    instrucao: {
        fontSize: 12,
        color: '#666',
        marginBottom: 20,
        textAlign: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#ccc',
        paddingBottom: 10,
    },
    containerLog: {
        flex: 1,
    },
    subHeader: { 
        fontSize: 14, 
        fontWeight: '600', 
        marginTop: 5, 
        marginBottom: 5,
        color: '#0056b3',
    },
    logText: { 
        fontSize: 12, 
        marginBottom: 2,
        fontFamily: 'monospace',
    },
    logSucesso: {
        color: 'green',
        fontWeight: 'bold',
    },
    logErro: {
        color: 'red',
        fontWeight: 'bold',
    },
    rodapeBotao: {
        marginTop: 10,
    }
});

export default TelaCrud;