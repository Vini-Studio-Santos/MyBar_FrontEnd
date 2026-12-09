const tbody = document.getElementById("tabela-contas");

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
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

async function pesquisarContas() {
    esconderMensagem();

    const params = new URLSearchParams();
    const numero = document.getElementById("numero").value.trim();
    const cpf = somenteDigitos(document.getElementById("cpf").value);
    const nome = document.getElementById("nome").value.trim();
    const aberta = document.getElementById("aberta").value;

    if (numero) params.append("numero", numero);
    if (cpf) params.append("cpf", cpf);
    if (nome) params.append("nome", nome);
    if (aberta !== "") params.append("aberta", aberta);

    const query = params.toString() ? "?" + params.toString() : "";

    try {
        const contas = await api("/contas" + query);
        desenharTabela(contas || []);
    } catch (erro) {
        mostrarMensagem(extrairErro(erro), "erro");
    }
}

function desenharTabela(contas) {
    if (contas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">Nenhuma conta encontrada.</td></tr>';
        return;
    }

    tbody.innerHTML = contas.map(function (c) {
        const textoAberta = c.aberta ? "Sim" : "Não";
        const classeSelo = c.aberta ? "selo--aberta" : "selo--fechada";
        const desabilitado = c.aberta ? "" : "disabled";

        return (
            "<tr>" +
            "<td>" + escaparHtml(MASCARAS.cpf(c.cpf)) + "</td>" +
            "<td>" + escaparHtml(c.nomeCliente) + "</td>" +
            "<td>" + escaparHtml(MASCARAS.celular(c.celular)) + "</td>" +
            "<td>" + escaparHtml(c.numero) + "</td>" +
            '<td><span class="selo ' + classeSelo + '">' + textoAberta + "</span></td>" +
            '<td><div class="comandos">' +
            '<button class="btn btn--pequeno" data-acao="visualizar" data-id="' + c.id + '">Visualizar</button>' +
            '<button class="btn btn--pequeno" data-acao="alterar" data-id="' + c.id + '" ' + desabilitado + '>Alterar</button>' +
            '<button class="btn btn--pequeno btn--perigo" data-acao="excluir" data-id="' + c.id + '" ' + desabilitado + '>Excluir</button>' +
            '<button class="btn btn--pequeno" data-acao="lancar" data-id="' + c.id + '" ' + desabilitado + '>Lançar Item</button>' +
            '<button class="btn btn--pequeno btn--sucesso" data-acao="fechar" data-id="' + c.id + '" ' + desabilitado + '>Fechar Conta</button>' +
            "</div></td>" +
            "</tr>"
        );
    }).join("");
}

document.getElementById("form-pesquisa").addEventListener("submit", function (evento) {
    evento.preventDefault();
    pesquisarContas();
});

tbody.addEventListener("click", async function (evento) {
    const botao = evento.target.closest("button[data-acao]");
    if (!botao || botao.disabled) return;

    const acao = botao.dataset.acao;
    const id = botao.dataset.id;

    if (acao === "excluir") {
        if (!confirm("Deseja realmente excluir esta conta?")) return;
        try {
            await api("/contas/" + id, { method: "DELETE" });
            await pesquisarContas();
            mostrarMensagem("Conta excluída com sucesso.", "sucesso");
        } catch (erro) {
            mostrarMensagem(extrairErro(erro), "erro");
        }
        return;
    }

    if (acao === "visualizar") {
        window.location.href = "conta-edicao.html?id=" + id + "&modo=ver";
    } else if (acao === "alterar") {
        window.location.href = "conta-edicao.html?id=" + id;
    } else if (acao === "lancar") {
        window.location.href = "conta-items.html?id=" + id;
    } else if (acao === "fechar") {
        window.location.href = "conta-fechamento.html?id=" + id;
    }
});

pesquisarContas();