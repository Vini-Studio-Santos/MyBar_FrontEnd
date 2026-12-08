const ROTA_TIPOS = "/tipos-itens";

let modoForm = "novo";      // "novo", "editar" ou "ver"

const modalForm = document.getElementById("modalForm");

function mostrarMensagem(idCaixa, texto, tipo) {
    const caixa = document.getElementById(idCaixa);
    caixa.textContent = texto;
    caixa.className = "alerta alerta--" + tipo;
    caixa.hidden = false;
}

function esconderMensagem(idCaixa) {
    document.getElementById(idCaixa).hidden = true;
}

function fracaoParaPercentual(fracao) {
    return Math.round(Number(fracao) * 100);
}

async function pesquisar() {
    esconderMensagem("mensagem");

    let caminho = ROTA_TIPOS + "?";
    const descricao = document.getElementById("pesqDescricao").value.trim();
    if (descricao) caminho += "descricao=" + encodeURIComponent(descricao);

    try {
        const tipos = await api(caminho);
        montarTabela(tipos);
    } catch (erro) {
        mostrarMensagem("mensagem", erro.message, "erro");
    }
}

function montarTabela(tipos) {
    const corpo = document.getElementById("listaTipos");
    corpo.innerHTML = "";

    if (tipos.length === 0) {
        corpo.innerHTML = '<tr><td colspan="5">Nenhum tipo encontrado.</td></tr>';
        return;
    }

    for (let i = 0; i < tipos.length; i++) {
        const tipo = tipos[i];

        let textoCozinha = "Não";
        if (tipo.cozinha) textoCozinha = "Sim";

        corpo.innerHTML +=
        "<tr>" +
        "<td>" + tipo.codigo + "</td>" +
        "<td>" + tipo.descricao + "</td>" +
        "<td>" + textoCozinha + "</td>" +
        '<td class="num">' + fracaoParaPercentual(tipo.gorjeta) + "%</td>" +
        '<td><div class="comandos">' +
        '<button class="btn btn--pequeno" onclick="abrirForm(\'ver\', ' + tipo.codigo + ')">Visualizar</button>' +
        '<button class="btn btn--pequeno" onclick="abrirForm(\'editar\', ' + tipo.codigo + ')">Alterar</button>' +
        '<button class="btn btn--pequeno btn--perigo" onclick="excluir(' + tipo.codigo + ')">Excluir</button>' +
        "</div></td>" +
        "</tr>";
    }
}

async function abrirForm(modo, codigoTipo) {
    modoForm = modo;
    esconderMensagem("mensagemForm");

    // limpa os campos
    document.getElementById("codigo").value = "";
    document.getElementById("descricao").value = "";
    document.getElementById("gorjeta").value = "";
    document.getElementById("cozinha").value = "";

    if (modo === "novo") {
        document.getElementById("tituloForm").textContent = "Novo Tipo";
    } else {
        try {
        const tipo = await api(ROTA_TIPOS + "/" + codigoTipo);
        document.getElementById("codigo").value = tipo.codigo;
        document.getElementById("descricao").value = tipo.descricao;
        document.getElementById("gorjeta").value = fracaoParaPercentual(tipo.gorjeta);
        document.getElementById("cozinha").value = String(tipo.cozinha);
        } catch (erro) {
        mostrarMensagem("mensagem", erro.message, "erro");
        return;
        }
        if (modo === "editar") document.getElementById("tituloForm").textContent = "Alterar Tipo";
        if (modo === "ver") document.getElementById("tituloForm").textContent = "Visualizar Tipo";
    }

    // bloqueios de campo
    const somenteLeitura = (modo === "ver");
    document.getElementById("codigo").disabled = (modo !== "novo");   // código só na inclusão
    document.getElementById("descricao").disabled = somenteLeitura;
    document.getElementById("gorjeta").disabled = somenteLeitura;
    document.getElementById("cozinha").disabled = somenteLeitura;
    document.getElementById("btnSalvar").hidden = somenteLeitura;

    modalForm.showModal();
}

function validarForm() {
    const codigo = document.getElementById("codigo").value;
    const descricao = document.getElementById("descricao").value.trim();
    const gorjeta = document.getElementById("gorjeta").value;
    const cozinha = document.getElementById("cozinha").value;

    if (modoForm === "novo" && !codigoValido(codigo, 4)) return "O código deve ter 4 dígitos.";
    if (descricao === "") return "Informe a descrição.";
    if (descricao.length > 255) return "A descrição deve ter até 255 caracteres.";
    if (gorjeta === "") return "Informe a gorjeta.";
    if (Number(gorjeta) > 100) return "A gorjeta deve ficar entre 0% e 100%.";
    if (cozinha === "") return "Informe se o tipo passa pela cozinha.";
    return "";
}

async function salvar() {
    esconderMensagem("mensagemForm");

    const erroValidacao = validarForm();
    if (erroValidacao) {
        mostrarMensagem("mensagemForm", erroValidacao, "erro");
        return;
    }

    const dados = {
        codigo: Number(document.getElementById("codigo").value),
        descricao: document.getElementById("descricao").value.trim(),
        gorjeta: Number(document.getElementById("gorjeta").value) / 100,   // 10% vira 0.10
        cozinha: document.getElementById("cozinha").value === "true",
        ativo: true
    };

    try {
        if (modoForm === "novo") {
            await api(ROTA_TIPOS, { method: "POST", body: JSON.stringify(dados) });
        } else {
            await api(ROTA_TIPOS + "/" + dados.codigo, { method: "PUT", body: JSON.stringify(dados) });
        }
        modalForm.close();
        mostrarMensagem("mensagem", "Tipo salvo com sucesso.", "sucesso");
        pesquisar();
    } catch (erro) {
        mostrarMensagem("mensagemForm", erro.message, "erro");
    }
}

async function excluir(codigoTipo) {
    if (!confirm("Deseja excluir o tipo " + codigoTipo + "?")) return;

    try {
        await api(ROTA_TIPOS + "/" + codigoTipo, { method: "DELETE" });
        mostrarMensagem("mensagem", "Tipo excluído com sucesso.", "sucesso");
        pesquisar();
    } catch (erro) {
        mostrarMensagem("mensagem", erro.message, "erro");
    }
}

document.getElementById("btnPesquisar").addEventListener("click", pesquisar);
document.getElementById("btnNovo").addEventListener("click", function () { abrirForm("novo"); });
document.getElementById("btnSalvar").addEventListener("click", salvar);
document.getElementById("btnCancelar").addEventListener("click", function () { modalForm.close(); });

pesquisar();