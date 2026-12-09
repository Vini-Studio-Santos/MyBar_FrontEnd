const params = new URLSearchParams(window.location.search);
const contaId = params.get("id");
const modo = params.get("modo") || (contaId ? "editar" : "novo");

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

function dataParaIso(dataBr) {
    const p = dataBr.split("/");
    return p[2] + "-" + p[1] + "-" + p[0];
}

function dataParaBr(dataStr) {
    if (!dataStr) return "";
    if (dataStr.includes("/")) return dataStr;
    const p = dataStr.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
}

function preencherDataHoraAtual() {
    const agora = new Date();
    const dia = String(agora.getDate()).padStart(2, "0");
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    document.getElementById("data").value = dia + "/" + mes + "/" + agora.getFullYear();
    document.getElementById("hora").value = agora.toTimeString().slice(0, 5);
}

function marcarSexo(valor) {
    if (!valor) return;
    const normalizado = valor.toLowerCase().startsWith("f") ? "Feminino" : "Masculino";
    const radio = document.querySelector('input[name="sexo"][value="' + normalizado + '"]');
    if (radio) radio.checked = true;
}

function obterSexoSelecionado() {
    const marcado = document.querySelector('input[name="sexo"]:checked');
    return marcado ? marcado.value : "";
}

function configurarCamposPorModo() {
    if (modo === "novo") {
        document.getElementById("titulo-pagina").textContent = "Nova Conta";
        preencherDataHoraAtual();
        return;
    }

    document.getElementById("cpf").disabled = true;
    document.getElementById("data").disabled = true;
    document.getElementById("hora").disabled = true;

    if (modo === "ver") {
        document.getElementById("titulo-pagina").textContent = "Visualizar Conta";
        document.getElementById("nome").disabled = true;
        document.getElementById("celular").disabled = true;
        document.getElementById("numero").disabled = true;
        document.querySelectorAll('input[name="sexo"]').forEach(function (r) { r.disabled = true; });
        document.getElementById("grupo-senha-garcom").hidden = true;
        document.getElementById("codigoGarcom").disabled = true;
        document.getElementById("btn-salvar").hidden = true;
    } else {
        document.getElementById("titulo-pagina").textContent = "Alterar Conta";
        document.getElementById("grupo-codigo-garcom").hidden = true;
        document.getElementById("grupo-senha-garcom").hidden = true;
    }
}

async function carregarConta() {
    if (!contaId) return;
    try {
        const conta = await api("/contas/" + contaId);
        document.getElementById("cpf").value = MASCARAS.cpf(conta.cpf);
        document.getElementById("nome").value = conta.nomeCliente || "";
        document.getElementById("celular").value = MASCARAS.celular(conta.celular);
        marcarSexo(conta.sexo);
        document.getElementById("data").value = dataParaBr(conta.dataAbertura);
        document.getElementById("hora").value = (conta.horaAbertura || "").slice(0, 5);
        document.getElementById("numero").value = conta.numero || "";
        document.getElementById("codigoGarcom").value = conta.codigoGarcom || "";
    } catch (erro) {
        mostrarMensagem(extrairErro(erro), "erro");
    }
}

function validarFormulario() {
    const cpf = document.getElementById("cpf").value;
    const nome = document.getElementById("nome").value.trim();
    const celular = somenteDigitos(document.getElementById("celular").value);
    const sexo = obterSexoSelecionado();
    const data = document.getElementById("data").value;
    const hora = document.getElementById("hora").value;
    const numero = document.getElementById("numero").value.trim();
    const codigoGarcom = document.getElementById("codigoGarcom").value.trim();
    const senha = document.getElementById("senha").value;

    if (modo === "novo" && !cpfValido(cpf)) return "Informe um CPF válido.";
    if (!nome) return "Informe o nome do cliente.";
    if (celular.length < 10) return "Informe um celular válido com DDD.";
    if (!sexo) return "Selecione o sexo do cliente.";
    if (modo === "novo" && !dataValida(data)) return "Informe uma data válida no formato dd/mm/aaaa.";
    if (modo === "novo" && !horaValida(hora)) return "Informe uma hora válida no formato hh:mm.";
    if (!numero || Number(numero) <= 0) return "Informe o número da conta.";

    if (modo === "novo") {
        if (!codigoValido(codigoGarcom, 4)) return "O código do garçom deve ter 4 dígitos.";
        if (!codigoValido(senha, 4)) return "A senha do garçom deve ter 4 dígitos.";
    }
    return "";
}

document.getElementById("form-conta").addEventListener("submit", async function (evento) {
    evento.preventDefault();
    esconderMensagem();

    const erroValidacao = validarFormulario();
    if (erroValidacao) {
        mostrarMensagem(erroValidacao, "erro");
        return;
    }

    const payload = {
        cpf: somenteDigitos(document.getElementById("cpf").value),
        nome: document.getElementById("nome").value.trim(),
        celular: somenteDigitos(document.getElementById("celular").value),
        sexo: obterSexoSelecionado(),
        dataAbertura: dataParaIso(document.getElementById("data").value),
        horaAbertura: document.getElementById("hora").value,
        numero: Number(document.getElementById("numero").value),
        codigoGarcom: Number(document.getElementById("codigoGarcom").value) || null,
        senhaGarcom: document.getElementById("senha").value
    };

    try {
        if (modo === "novo") {
            await api("/contas", { method: "POST", body: JSON.stringify(payload) });
        } else {
            await api("/contas/" + contaId, { method: "PUT", body: JSON.stringify(payload) });
        }
        window.location.href = "contas.html";
    } catch (erro) {
        mostrarMensagem(extrairErro(erro), "erro");
    }
});

configurarCamposPorModo();
carregarConta();