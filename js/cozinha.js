const tbody = document.getElementById("tabela-cozinha");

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
    const status = document.getElementById("pesqStatus").value;

    if (numeroConta) params.append("numeroConta", numeroConta);
    if (status) params.append("status", status);

    const query = params.toString() ? "?" + params.toString() : "";

    try {
        const pedidos = await api("/cozinha" + query);
        renderizarTabela(pedidos || []);
    } catch (erro) {
        mostrarMensagem(extrairErro(erro), "erro");
    }
}

function renderizarTabela(pedidos) {
    if (pedidos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">Nenhum pedido encontrado para a cozinha.</td></tr>';
        return;
    }

    tbody.innerHTML = pedidos.map(function (p) {
        const disReceber = p.podeReceber ? "" : "disabled";
        const disEntregar = p.podeEntregar ? "" : "disabled";
        const classeSelo = p.status === "Entregue" ? "selo--fechada" : "selo--aberta";

        return (
            "<tr>" +
            "<td>" + escaparHtml(p.numeroConta) + "</td>" +
            "<td>" + escaparHtml(p.tipoItem) + "</td>" +
            "<td>" + escaparHtml(p.descricaoItem) + "</td>" +
            '<td class="num">' + p.quantidade + "</td>" +
            "<td>" + escaparHtml(formatarDataHora(p.dataSolicitacao, p.horaSolicitacao)) + "</td>" +
            '<td><span class="selo ' + classeSelo + '">' + escaparHtml(p.status) + "</span></td>" +
            '<td><div class="comandos">' +
            '<button type="button" class="btn btn--pequeno btn--primario" data-acao="receber" data-id="' + p.id + '" ' + disReceber + '>Receber</button>' +
            '<button type="button" class="btn btn--pequeno btn--sucesso" data-acao="entregar" data-id="' + p.id + '" ' + disEntregar + '>Entregar</button>' +
            "</div></td>" +
            "</tr>"
        );
    }).join("");
}

document.getElementById("form-pesquisa-cozinha").addEventListener("submit", function (evento) {
    evento.preventDefault();
    pesquisarPedidos();
});

tbody.addEventListener("click", async function (evento) {
    const botao = evento.target.closest("button[data-acao]");
    if (!botao || botao.disabled) return;

    const acao = botao.dataset.acao;
    const id = botao.dataset.id;

    try {
        await api("/cozinha/" + id + "/" + acao, { method: "PUT" });
        await pesquisarPedidos();
        const texto = acao === "receber" ? "Pedido recebido pela cozinha." : "Pedido concluído e entregue pela cozinha.";
        mostrarMensagem(texto, "sucesso");
    } catch (erro) {
        mostrarMensagem(extrairErro(erro), "erro");
    }
});

pesquisarPedidos();