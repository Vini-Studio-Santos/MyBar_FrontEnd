const tbody = document.getElementById("tabela-entregas");

let listaPedidos = [];
let pedidoSelecionadoId = null;

function mostrarMensagem(texto, tipo) {
    const caixa = document.getElementById("mensagem");
    caixa.textContent = texto;
    caixa.className = "alerta alerta--" + tipo;
    caixa.hidden = false;
}

function esconderMensagem() {
    document.getElementById("mensagem").hidden = true;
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

function formatarDataHora(dataStr, horaStr) {
    if (!dataStr) return "";
    const dataBr = dataStr.includes("/") ? dataStr : dataStr.split("-").reverse().join("/");
    const hora = horaStr ? horaStr.slice(0, 5) : "";
    return (dataBr + " " + hora).trim();
}

async function pesquisarPedidos() {
    esconderMensagem();

    const params = new URLSearchParams();
    const numeroConta = document.getElementById("pesqNumeroConta").value.trim();
    const cliente = document.getElementById("pesqCliente").value.trim();

    if (numeroConta) params.append("numeroConta", numeroConta);
    if (cliente) params.append("cliente", cliente);

    const query = params.toString() ? "?" + params.toString() : "";

    try {
        const pedidos = await api("/entregas" + query);
        listaPedidos = pedidos || [];
        renderizarTabela(listaPedidos);
    } catch (erro) {
        mostrarMensagem(extrairErro(erro), "erro");
    }
}

function renderizarTabela(pedidos) {
    if (pedidos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">Nenhum pedido encontrado.</td></tr>';
        return;
    }

    tbody.innerHTML = pedidos.map(function (p) {
        const classeSelo = p.status === "Entregue" ? "selo--fechada" : "selo--aberta";
        let comandos = "-";

        if (p.podeReceber) {
            comandos = '<button type="button" class="btn btn--pequeno btn--primario" data-acao="receber" data-id="' + p.id + '">Receber</button>';
        } else if (p.podeEntregar) {
            comandos = '<button type="button" class="btn btn--pequeno btn--sucesso" data-acao="selecionar-entrega" data-id="' + p.id + '">Entregar</button>';
        }

        return (
            "<tr>" +
            "<td>" + escaparHtml(p.numeroConta) + "</td>" +
            "<td>" + escaparHtml(p.tipoItem) + "</td>" +
            "<td>" + escaparHtml(p.descricaoItem) + "</td>" +
            '<td class="num">' + p.quantidade + "</td>" +
            "<td>" + escaparHtml(formatarDataHora(p.dataSolicitacao, p.horaSolicitacao)) + "</td>" +
            '<td><span class="selo ' + classeSelo + '">' + escaparHtml(p.status) + "</span></td>" +
            '<td><div class="comandos">' + comandos + "</div></td>" +
            "</tr>"
        );
    }).join("");
}

async function buscarNomeGarcom() {
    const codigo = document.getElementById("codigoGarcom").value.trim();
    document.getElementById("nomeGarcom").value = "";

    if (!codigo) return;

    try {
        const garcom = await api("/entregas/garcom/" + Number(codigo));
        document.getElementById("nomeGarcom").value = garcom.nome || "";
        esconderMensagem();
    } catch (erro) {
        mostrarMensagem(extrairErro(erro), "erro");
    }
}

document.getElementById("codigoGarcom").addEventListener("change", buscarNomeGarcom);
document.getElementById("codigoGarcom").addEventListener("input", function () {
    if (this.value.length === 4) {
        buscarNomeGarcom();
    }
});

document.getElementById("form-pesquisa-entregas").addEventListener("submit", function (evento) {
    evento.preventDefault();
    pesquisarPedidos();
});

tbody.addEventListener("click", async function (evento) {
    const botao = evento.target.closest("button[data-acao]");
    if (!botao) return;

    const acao = botao.dataset.acao;
    const id = Number(botao.dataset.id);

    if (acao === "receber") {
        try {
            await api("/entregas/" + id + "/receber", { method: "PUT" });
            await pesquisarPedidos();
            mostrarMensagem("Pedido recebido no balcão.", "sucesso");
        } catch (erro) {
            mostrarMensagem(extrairErro(erro), "erro");
        }
        return;
    }

    if (acao === "selecionar-entrega") {
        const pedido = listaPedidos.find(function (p) { return p.id === id; });
        if (!pedido) return;

        pedidoSelecionadoId = pedido.id;
        document.getElementById("pedidoSelecionado").value =
            "Conta " + pedido.numeroConta + " - " + pedido.quantidade + "x " + pedido.descricaoItem + " (" + pedido.nomeCliente + ")";
        document.getElementById("codigoGarcom").focus();
    }
});

document.getElementById("form-registrar-entrega").addEventListener("submit", async function (evento) {
    evento.preventDefault();
    esconderMensagem();

    if (!pedidoSelecionadoId) {
        mostrarMensagem("Selecione um pedido clicando em Entregar na tabela acima.", "erro");
        return;
    }

    const codigoGarcom = document.getElementById("codigoGarcom").value.trim();
    const codigoAtendente = document.getElementById("codigoAtendente").value.trim();
    const senhaAtendente = document.getElementById("senhaAtendente").value;

    if (!codigoValido(codigoGarcom, 4)) {
        mostrarMensagem("Informe o código do garçom com 4 dígitos.", "erro");
        return;
    }
    if (!codigoValido(codigoAtendente, 4)) {
        mostrarMensagem("Informe o código do atendente com 4 dígitos.", "erro");
        return;
    }
    if (!codigoValido(senhaAtendente, 4)) {
        mostrarMensagem("Informe a senha do atendente com 4 dígitos.", "erro");
        return;
    }

    try {
        await api("/entregas/" + pedidoSelecionadoId + "/entregar", {
            method: "PUT",
            body: JSON.stringify({
                codigoGarcom: Number(codigoGarcom),
                codigoAtendente: Number(codigoAtendente),
                senhaAtendente: senhaAtendente
            })
        });

        pedidoSelecionadoId = null;
        document.getElementById("pedidoSelecionado").value = "";
        document.getElementById("codigoGarcom").value = "";
        document.getElementById("nomeGarcom").value = "";

        await pesquisarPedidos();
        mostrarMensagem("Entrega registrada com sucesso.", "sucesso");
    } catch (erro) {
        mostrarMensagem(extrairErro(erro), "erro");
    }
});

pesquisarPedidos();