const ROTA_CONFIG = "/configuracao";

function mostrarMensagem(texto, tipo) {
    const caixa = document.getElementById("mensagem");
    caixa.textContent = texto;
    caixa.className = "alerta alerta--" + tipo;
    caixa.hidden = false;
}

function esconderMensagem() {
    document.getElementById("mensagem").hidden = true;
}

function atualizarFaixaModo(modo) {
    const faixa = document.getElementById("faixaModo");
    faixa.hidden = false;

    if (modo === "ATENDIMENTO") {
        faixa.className = "faixa-modo faixa-modo--atendimento";
        faixa.textContent = "Modo Atual: Atendimento (Liberado)";
    } else {
        faixa.className = "faixa-modo faixa-modo--gestao";
        faixa.textContent = "Modo Atual: Gestão (Atendimentos Fechados)";
    }
}

function preencherDataHoraAtual() {
    const agora = new Date();
    const dataISO = agora.toISOString().split("T")[0];
    const horaAtual = agora.toTimeString().slice(0, 5);

    document.getElementById("dataLiberacao").value = dataISO;
    document.getElementById("horaLiberacao").value = horaAtual;
    document.getElementById("dataFechamento").value = dataISO;
    document.getElementById("horaFechamento").value = horaAtual;
}

async function carregarConfiguracao() {
    try {
        const config = await api(ROTA_CONFIG);

        const masc = config.valorIngressoMasc || config.valor_ingresso_masc;
        const fem = config.valorIngressoFemin || config.valor_ingresso_femin;
        const modo = config.modoOperacao || config.modo;

        document.getElementById("ingressoMasc").value = dinheiroParaCampo(masc);
        document.getElementById("ingressoFem").value = dinheiroParaCampo(fem);

        atualizarFaixaModo(modo);
    } catch (erro) {
        mostrarMensagem(erro.message, "erro");
    }
}

async function salvarIngresso() {
    esconderMensagem();

    const masc = lerDinheiro(document.getElementById("ingressoMasc").value);
    const fem = lerDinheiro(document.getElementById("ingressoFem").value);

    if (masc < 0 || fem < 0) {
        mostrarMensagem("Informe valores válidos para os ingressos.", "erro");
        return;
    }

    const dados = {
        valorIngressoMasc: masc,
        valorIngressoFemin: fem
    };

    try {
        await api(ROTA_CONFIG + "/ingresso", {
            method: "PUT",
            body: JSON.stringify(dados)
        });
        mostrarMensagem("Valores de ingresso salvos com sucesso!", "sucesso");
    } catch (erro) {
        mostrarMensagem(erro.message, "erro");
    }
}

async function liberarAtendimentos() {
    esconderMensagem();

    const data = document.getElementById("dataLiberacao").value;
    const hora = document.getElementById("horaLiberacao").value;

    if (!data) {
        mostrarMensagem("Informe a data para liberar os atendimentos.", "erro");
        return;
    }

    if (!horaValida(hora)) {
        mostrarMensagem("Informe uma hora válida no formato hh:mm.", "erro");
        return;
    }

    try {
        const configAtualizada = await api(ROTA_CONFIG + "/liberar", {
            method: "POST",
            body: JSON.stringify({ data: data, hora: hora })
        });

        const modo = configAtualizada.modoOperacao || configAtualizada.modo || "ATENDIMENTO";
        atualizarFaixaModo(modo);
        mostrarMensagem("Atendimentos liberados! O sistema entrou no modo Atendimento.", "sucesso");
    } catch (erro) {
        mostrarMensagem(erro.message, "erro");
    }
}

async function fecharAtendimentos() {
    esconderMensagem();

    const data = document.getElementById("dataFechamento").value;
    const hora = document.getElementById("horaFechamento").value;

    if (!data) {
        mostrarMensagem("Informe a data para fechar os atendimentos.", "erro");
        return;
    }

    if (!horaValida(hora)) {
        mostrarMensagem("Informe uma hora válida no formato hh:mm.", "erro");
        return;
    }

    try {
        const configAtualizada = await api(ROTA_CONFIG + "/fechar", {
            method: "POST",
            body: JSON.stringify({ data: data, hora: hora })
        });

        const modo = configAtualizada.modoOperacao || configAtualizada.modo || "GESTAO";
        atualizarFaixaModo(modo);
        mostrarMensagem("Atendimentos fechados! O sistema entrou no modo Gestão.", "sucesso");
    } catch (erro) {
        mostrarMensagem(erro.message, "erro");
    }
}

document.getElementById("btnSalvarIngresso").addEventListener("click", salvarIngresso);
document.getElementById("btnLiberar").addEventListener("click", liberarAtendimentos);
document.getElementById("btnFechar").addEventListener("click", fecharAtendimentos);

document.addEventListener("DOMContentLoaded", function () {
    preencherDataHoraAtual();
    carregarConfiguracao();
});
