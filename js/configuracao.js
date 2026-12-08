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

    if (modo === "Atendimento") {
        faixa.className = "faixa-modo faixa-modo--atendimento";
        faixa.textContent = "Modo Atual: Atendimento (Liberado)";
    } else {
        faixa.className = "faixa-modo faixa-modo--gestao";
        faixa.textContent = "Modo Atual: Gestão (Atendimentos Fechados)";
    }
}

function preencherDataHoraAtual() {
    const agora = new Date();
    const dia = String(agora.getDate()).padStart(2, "0");
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dataBR = dia + "/" + mes + "/" + agora.getFullYear();
    const horaAtual = agora.toTimeString().slice(0, 5);

    document.getElementById("dataLiberacao").value = dataBR;
    document.getElementById("horaLiberacao").value = horaAtual;
    document.getElementById("dataFechamento").value = dataBR;
    document.getElementById("horaFechamento").value = horaAtual;
}

async function carregarConfiguracao() {
    try {
        const config = await api(ROTA_CONFIG);

        document.getElementById("ingressoMasc").value = dinheiroParaCampo(config.valor_ingresso_masc);
        document.getElementById("ingressoFem").value = dinheiroParaCampo(config.valor_ingresso_femin);

        atualizarFaixaModo(config.modo_operacao);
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
        valor_ingresso_masc: masc,
        valor_ingresso_femin: fem
    };

    try {
        await api(ROTA_CONFIG + "/ingressos", {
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

    if (!dataValida(data)) {
        mostrarMensagem("Informe uma data válida no formato dd/mm/aaaa.", "erro");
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

        atualizarFaixaModo(configAtualizada.modo_operacao);
        mostrarMensagem("Atendimentos liberados! O sistema entrou no modo Atendimento.", "sucesso");
    } catch (erro) {
        mostrarMensagem(erro.message, "erro");
    }
}

async function fecharAtendimentos() {
    esconderMensagem();

    const data = document.getElementById("dataFechamento").value;
    const hora = document.getElementById("horaFechamento").value;

    if (!dataValida(data)) {
        mostrarMensagem("Informe uma data válida no formato dd/mm/aaaa.", "erro");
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

        atualizarFaixaModo(configAtualizada.modo_operacao);
        mostrarMensagem("Atendimentos fechados! O sistema entrou no modo Gestão.", "sucesso");
    } catch (erro) {
        mostrarMensagem(erro.message, "erro");
    }
}

document.getElementById("btnSalvarIngresso").addEventListener("click", salvarIngresso);
document.getElementById("btnLiberar").addEventListener("click", liberarAtendimentos);
document.getElementById("btnFechar").addEventListener("click", fecharAtendimentos);

preencherDataHoraAtual();
carregarConfiguracao();