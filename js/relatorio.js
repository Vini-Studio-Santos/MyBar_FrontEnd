const ROTA_RELATORIO = "/relatorio";

function mostrarMensagem(texto, tipo) {
    const caixa = document.getElementById("mensagem");
    caixa.textContent = texto;
    caixa.className = "alerta alerta--" + tipo;
    caixa.hidden = false;
}

function esconderMensagem() {
    document.getElementById("mensagem").hidden = true;
}

// Começa com o dia de hoje nos dois campos
function preencherDataAtual() {
    const agora = new Date();
    const dia = String(agora.getDate()).padStart(2, "0");
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const hoje = dia + "/" + mes + "/" + agora.getFullYear();

    document.getElementById("dataInicio").value = hoje;
    document.getElementById("dataFim").value = hoje;
}

// A tela usa dd/mm/aaaa, mas o back espera aaaa-mm-dd
function dataParaIso(dataBr) {
    const partes = dataBr.split("/");
    return partes[2] + "-" + partes[1] + "-" + partes[0];
}

async function gerarRelatorio() {
    esconderMensagem();

    const dataInicio = document.getElementById("dataInicio").value;
    const dataFim = document.getElementById("dataFim").value;

    if (!dataValida(dataInicio)) {
        mostrarMensagem("Informe uma data inicial válida no formato dd/mm/aaaa.", "erro");
        return;
    }

    if (!dataValida(dataFim)) {
        mostrarMensagem("Informe uma data final válida no formato dd/mm/aaaa.", "erro");
        return;
    }

    const inicio = dataParaIso(dataInicio);
    const fim = dataParaIso(dataFim);

    if (inicio > fim) {
        mostrarMensagem("A data inicial não pode ser depois da data final.", "erro");
        return;
    }

    try {
        const relatorio = await api(ROTA_RELATORIO + "?inicio=" + inicio + "&fim=" + fim);
        mostrarRelatorio(relatorio);
    } catch (erro) {
        document.getElementById("resultado").hidden = true;
        mostrarMensagem(erro.message, "erro");
    }
}

function mostrarRelatorio(relatorio) {
    document.getElementById("totalContas").textContent = relatorio.totalContas;
    document.getElementById("ticketMedio").textContent = dinheiroParaCampo(relatorio.ticketMedio);
    document.getElementById("faturamentoTotal").textContent = dinheiroParaCampo(relatorio.faturamentoTotal);

    montarTabela("listaTipos", relatorio.detalhamentoPorTipo, "tipo");
    montarTabela("listaFormas", relatorio.formasDePagamento, "forma");

    document.getElementById("resultado").hidden = false;
}

// campoNome é a chave do texto de cada linha: "tipo" ou "forma"
function montarTabela(idCorpo, linhas, campoNome) {
    const corpo = document.getElementById(idCorpo);
    corpo.innerHTML = "";

    if (linhas.length === 0) {
        corpo.innerHTML = '<tr><td colspan="2">Nenhum registro no período.</td></tr>';
        return;
    }

    for (let i = 0; i < linhas.length; i++) {
        corpo.innerHTML +=
        "<tr>" +
        "<td>" + linhas[i][campoNome] + "</td>" +
        '<td class="num">' + dinheiroParaCampo(linhas[i].total) + "</td>" +
        "</tr>";
    }
}

document.getElementById("btnGerar").addEventListener("click", gerarRelatorio);

preencherDataAtual();
gerarRelatorio();