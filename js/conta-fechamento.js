const contaId = new URLSearchParams(window.location.search).get("id");
const modalAdmin = document.getElementById("modal-admin");

let pagamentoIdParaExcluir = null;
let contaAberta = true;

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

async function carregarResumo() {
    if (!contaId) {
        mostrarMensagem("mensagem", "Conta não informada.", "erro");
        return;
    }

    try {
        const resumo = await api("/contas/" + contaId + "/fechamento");
        atualizarTela(resumo);
    } catch (erro) {
        mostrarMensagem("mensagem", extrairErro(erro), "erro");
    }
}

function atualizarTela(resumo) {
    contaAberta = resumo.aberta;

    document.getElementById("numero").value = resumo.numeroConta;
    document.getElementById("cpf").value = MASCARAS.cpf(resumo.cpf);
    document.getElementById("nome").value = resumo.nomeCliente;
    document.getElementById("valor-total").value = dinheiroParaCampo(resumo.valorTotal);
    document.getElementById("total-pagamentos").value = dinheiroParaCampo(resumo.totalPagamentos);
    document.getElementById("saldo-restante").value = dinheiroParaCampo(resumo.saldoRestante);

    if (Number(resumo.saldoRestante) > 0) {
        document.getElementById("valor-pago").value = dinheiroParaCampo(resumo.saldoRestante);
    } else {
        document.getElementById("valor-pago").value = "";
    }

    const tbodyItens = document.getElementById("tabela-itens-fechamento");
    if (!resumo.itens || resumo.itens.length === 0) {
        tbodyItens.innerHTML = '<tr><td colspan="4">Nenhum item registrado.</td></tr>';
    } else {
        tbodyItens.innerHTML = resumo.itens.map(function (item) {
            return (
                "<tr>" +
                "<td>" + escaparHtml(item.codigo) + "</td>" +
                "<td>" + escaparHtml(item.descricao) + "</td>" +
                '<td class="num">' + item.quantidade + "</td>" +
                '<td class="num">' + dinheiroParaCampo(item.valor) + "</td>" +
                "</tr>"
            );
        }).join("");
    }

    const tbodyPag = document.getElementById("tabela-pagamentos");
    if (!resumo.pagamentos || resumo.pagamentos.length === 0) {
        tbodyPag.innerHTML = '<tr><td colspan="3">Nenhum pagamento registrado.</td></tr>';
    } else {
        tbodyPag.innerHTML = resumo.pagamentos.map(function (pg) {
            const botaoExcluir = contaAberta
                ? '<button type="button" class="btn btn--pequeno btn--perigo" data-pg-id="' + pg.id + '">Excluir</button>'
                : "-";
            return (
                "<tr>" +
                "<td>" + escaparHtml(pg.formaPagamento) + "</td>" +
                '<td class="num">' + dinheiroParaCampo(pg.valor) + "</td>" +
                "<td>" + botaoExcluir + "</td>" +
                "</tr>"
            );
        }).join("");
    }

    document.getElementById("secao-pagamento").hidden = !contaAberta;
    document.getElementById("btn-concluir-fechamento").hidden = !contaAberta;
}

document.getElementById("form-pagamento").addEventListener("submit", async function (evento) {
    evento.preventDefault();
    esconderMensagem("mensagem");

    const valor = lerDinheiro(document.getElementById("valor-pago").value);
    const formaPagamento = document.getElementById("forma-pagamento").value;
    const codigoGarcom = document.getElementById("codigo-garcom").value.trim();
    const senhaGarcom = document.getElementById("senha-garcom").value;

    if (valor <= 0) {
        mostrarMensagem("mensagem", "Informe um valor de pagamento maior que zero.", "erro");
        return;
    }
    if (!formaPagamento) {
        mostrarMensagem("mensagem", "Selecione a forma de pagamento.", "erro");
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

    try {
        const resumo = await api("/contas/" + contaId + "/fechamento/pagamentos", {
            method: "POST",
            body: JSON.stringify({
                formaPagamento: formaPagamento,
                valor: valor,
                codigoGarcom: Number(codigoGarcom),
                senhaGarcom: senhaGarcom
            })
        });
        document.getElementById("forma-pagamento").value = "";
        atualizarTela(resumo);
        mostrarMensagem("mensagem", "Pagamento inserido com sucesso.", "sucesso");
    } catch (erro) {
        mostrarMensagem("mensagem", extrairErro(erro), "erro");
    }
});

document.getElementById("tabela-pagamentos").addEventListener("click", function (evento) {
    const botao = evento.target.closest("button[data-pg-id]");
    if (!botao) return;

    pagamentoIdParaExcluir = Number(botao.dataset.pgId);
    esconderMensagem("mensagem-modal");
    document.getElementById("admin-usuario").value = "";
    document.getElementById("admin-senha").value = "";
    modalAdmin.showModal();
});

document.getElementById("btn-cancelar-exclusao").addEventListener("click", function () {
    pagamentoIdParaExcluir = null;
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
        const resumo = await api("/contas/" + contaId + "/fechamento/pagamentos/" + pagamentoIdParaExcluir, {
            method: "DELETE",
            body: JSON.stringify({ usuario: usuario, senha: senha })
        });
        pagamentoIdParaExcluir = null;
        modalAdmin.close();
        atualizarTela(resumo);
        mostrarMensagem("mensagem", "Pagamento excluído com sucesso.", "sucesso");
    } catch (erro) {
        mostrarMensagem("mensagem-modal", extrairErro(erro), "erro");
    }
});

document.getElementById("btn-concluir-fechamento").addEventListener("click", async function () {
    esconderMensagem("mensagem");

    try {
        const resumo = await api("/contas/" + contaId + "/fechamento/concluir", {
            method: "POST"
        });
        atualizarTela(resumo);
        mostrarMensagem("mensagem", "Conta fechada com sucesso!", "sucesso");
    } catch (erro) {
        mostrarMensagem("mensagem", extrairErro(erro), "erro");
    }
});

carregarResumo();