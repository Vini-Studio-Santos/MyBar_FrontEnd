const contaId = new URLSearchParams(window.location.search).get("id");
const modalAdmin = document.getElementById("modal-admin");

let itemAtualCardapio = null;
let itensSalvos = [];
let itensPendentes = [];
let exclusaoAlvo = null;

function mostrarMensagem(idCaixa, texto, tipo) {
    const caixa = document.getElementById(idCaixa);
    caixa.textContent = texto;
    caixa.className = "alerta alerta--" + tipo;
    caixa.hidden = false;
}

function esconderMensagem(idCaixa) {
    document.getElementById(idCaixa).hidden = true;
}

function extrairErro(erro) {
    try {
        const obj = JSON.parse(erro.message);
        if (obj && obj.erro) return obj.erro;
    } catch (e) {}
    return erro.message || "Erro ao comunicar com o servidor.";
}

function escaparHtml(texto) {
    if (texto === null || texto === undefined) return "";
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

async function carregarDadosConta() {
    if (!contaId) {
        mostrarMensagem("mensagem", "Conta não informada.", "erro");
        return;
    }

    try {
        const conta = await api("/contas/" + contaId);
        document.getElementById("info-numero").value = conta.numero;
        document.getElementById("info-cpf").value = MASCARAS.cpf(conta.cpf);
        document.getElementById("info-nome").value = conta.nomeCliente;
        await carregarItensSalvos();
    } catch (erro) {
        mostrarMensagem("mensagem", extrairErro(erro), "erro");
    }
}

async function carregarItensSalvos() {
    const lista = await api("/contas/" + contaId + "/itens");
    itensSalvos = lista || [];
    renderizarTabela();
}

async function buscarItemCardapio() {
    const codigo = document.getElementById("codigo-item").value.trim();
    itemAtualCardapio = null;
    document.getElementById("descricao").value = "";
    document.getElementById("valor").value = "";

    if (!codigo) return;

    try {
        const item = await api("/itens-cardapio/" + Number(codigo));
        if (!item || !item.ativo) {
            mostrarMensagem("mensagem", "Item inativo ou não encontrado.", "erro");
            return;
        }
        esconderMensagem("mensagem");
        itemAtualCardapio = item;
        document.getElementById("descricao").value = item.descricao;
        document.getElementById("valor").value = dinheiroParaCampo(item.valor);
    } catch (erro) {
        mostrarMensagem("mensagem", extrairErro(erro), "erro");
    }
}

function renderizarTabela() {
    const tbody = document.getElementById("tabela-itens");
    const linhas = [];

    itensSalvos.forEach(function (item) {
        linhas.push(
            "<tr>" +
            "<td>" + escaparHtml(item.codigoItem) + "</td>" +
            "<td>" + escaparHtml(item.descricao) + "</td>" +
            '<td class="num">' + item.quantidade + "</td>" +
            '<td class="num">' + dinheiroParaCampo(item.valorUnitario) + "</td>" +
            '<td class="num">' + dinheiroParaCampo(item.valorTotal) + "</td>" +
            '<td><span class="selo selo--aberta">Solicitado</span></td>' +
            '<td><button type="button" class="btn btn--pequeno btn--perigo" data-tipo="salvo" data-id="' + item.id + '">Excluir</button></td>' +
            "</tr>"
        );
    });

    itensPendentes.forEach(function (item, indice) {
        const total = Number(item.valorUnitario) * Number(item.quantidade);
        linhas.push(
            "<tr>" +
            "<td>" + escaparHtml(item.codigoItem) + "</td>" +
            "<td>" + escaparHtml(item.descricao) + "</td>" +
            '<td class="num">' + item.quantidade + "</td>" +
            '<td class="num">' + dinheiroParaCampo(item.valorUnitario) + "</td>" +
            '<td class="num">' + dinheiroParaCampo(total) + "</td>" +
            '<td><span class="selo selo--fechada">Não salvo</span></td>' +
            '<td><button type="button" class="btn btn--pequeno btn--perigo" data-tipo="pendente" data-indice="' + indice + '">Excluir</button></td>' +
            "</tr>"
        );
    });

    if (linhas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">Nenhum item lançado nesta conta.</td></tr>';
        return;
    }

    tbody.innerHTML = linhas.join("");
}

document.getElementById("codigo-item").addEventListener("change", buscarItemCardapio);
document.getElementById("codigo-item").addEventListener("input", function () {
    if (this.value.length === 4) {
        buscarItemCardapio();
    }
});

document.getElementById("form-item").addEventListener("submit", async function (evento) {
    evento.preventDefault();
    esconderMensagem("mensagem");

    if (!itemAtualCardapio && document.getElementById("codigo-item").value.trim()) {
        await buscarItemCardapio();
    }

    const quantidade = Number(document.getElementById("quantidade").value);
    const codigoGarcom = document.getElementById("codigo-garcom").value.trim();
    const senhaGarcom = document.getElementById("senha-garcom").value;

    if (!itemAtualCardapio) {
        mostrarMensagem("mensagem", "Informe um código de item válido do cardápio.", "erro");
        return;
    }
    if (!quantidade || quantidade <= 0) {
        mostrarMensagem("mensagem", "A quantidade deve ser maior que zero.", "erro");
        return;
    }
    if (!codigoValido(codigoGarcom, 4)) {
        mostrarMensagem("mensagem", "Informe o código do garçom com 4 dígitos.", "erro");
        return;
    }
    if (!codigoValido(senhaGarcom, 4)) {
        mostrarMensagem("mensagem", "Informe a senha do garçom com 4 dígitos.", "erro");
        return;
    }

    itensPendentes.push({
        codigoItem: itemAtualCardapio.codigo,
        descricao: itemAtualCardapio.descricao,
        valorUnitario: itemAtualCardapio.valor,
        quantidade: quantidade,
        codigoGarcom: Number(codigoGarcom),
        senhaGarcom: senhaGarcom
    });

    itemAtualCardapio = null;
    document.getElementById("codigo-item").value = "";
    document.getElementById("descricao").value = "";
    document.getElementById("valor").value = "";
    document.getElementById("quantidade").value = "1";
    document.getElementById("codigo-item").focus();

    renderizarTabela();
});

document.getElementById("tabela-itens").addEventListener("click", function (evento) {
    const botao = evento.target.closest("button[data-tipo]");
    if (!botao) return;

    esconderMensagem("mensagem-modal");
    document.getElementById("admin-usuario").value = "";
    document.getElementById("admin-senha").value = "";

    if (botao.dataset.tipo === "pendente") {
        exclusaoAlvo = { tipo: "pendente", indice: Number(botao.dataset.indice) };
    } else {
        exclusaoAlvo = { tipo: "salvo", id: Number(botao.dataset.id) };
    }

    modalAdmin.showModal();
});

document.getElementById("btn-cancelar-exclusao").addEventListener("click", function () {
    exclusaoAlvo = null;
    modalAdmin.close();
});

document.getElementById("btn-confirmar-exclusao").addEventListener("click", async function () {
    esconderMensagem("mensagem-modal");

    const usuario = document.getElementById("admin-usuario").value.trim();
    const senha = document.getElementById("admin-senha").value;

    if (!usuario || !senha) {
        mostrarMensagem("mensagem-modal", "Informe o usuário e a senha do administrador.", "erro");
        return;
    }

    try {
        if (exclusaoAlvo.tipo === "salvo") {
            await api("/contas/" + contaId + "/itens/" + exclusaoAlvo.id, {
                method: "DELETE",
                body: JSON.stringify({ usuario: usuario, senha: senha })
            });
            await carregarItensSalvos();
        } else {
            itensPendentes.splice(exclusaoAlvo.indice, 1);
            renderizarTabela();
        }

        exclusaoAlvo = null;
        modalAdmin.close();
        mostrarMensagem("mensagem", "Item removido com sucesso.", "sucesso");
    } catch (erro) {
        mostrarMensagem("mensagem-modal", extrairErro(erro), "erro");
    }
});

document.getElementById("btn-salvar-todos").addEventListener("click", async function () {
    esconderMensagem("mensagem");

    if (itensPendentes.length === 0) {
        mostrarMensagem("mensagem", "Não há novos itens pendentes para salvar.", "erro");
        return;
    }

    const payload = itensPendentes.map(function (item) {
        return {
            codigoItem: item.codigoItem,
            quantidade: item.quantidade,
            codigoGarcom: item.codigoGarcom,
            senhaGarcom: item.senhaGarcom
        };
    });

    try {
        await api("/contas/" + contaId + "/itens/lote", {
            method: "POST",
            body: JSON.stringify(payload)
        });
        itensPendentes = [];
        await carregarItensSalvos();
        mostrarMensagem("mensagem", "Itens salvos na conta com sucesso.", "sucesso");
    } catch (erro) {
        mostrarMensagem("mensagem", extrairErro(erro), "erro");
    }
});

carregarDadosConta();