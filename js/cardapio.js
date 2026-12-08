const ROTA_ITENS = "/itens-cardapio";
const ROTA_TIPOS = "/tipos-itens";   

let listaTipos = [];        // tipos cadastrados (para o select e a gorjeta)
let modoForm = "novo";      // "novo", "editar" ou "ver"

const modalForm = document.getElementById("modalForm");

// Mensagens 
function mostrarMensagem(idCaixa, texto, tipo) {
    const caixa = document.getElementById(idCaixa);
    caixa.textContent = texto;
    caixa.className = "alerta alerta--" + tipo;
    caixa.hidden = false;
}

function esconderMensagem(idCaixa) {
    document.getElementById(idCaixa).hidden = true;
}

// Tipos
async function carregarTipos() {
    const todos = await api(ROTA_TIPOS);
    listaTipos = todos.filter(function (t) { return t.ativo; });

    const selectPesq = document.getElementById("pesqTipo");
    const selectForm = document.getElementById("tipo");
    selectPesq.innerHTML = '<option value="">Todos</option>';
    selectForm.innerHTML = '<option value="">Selecione...</option>';

    for (let i = 0; i < listaTipos.length; i++) {
        const opcao = '<option value="' + listaTipos[i].codigo + '">' + listaTipos[i].descricao + "</option>";
        selectPesq.innerHTML += opcao;
        selectForm.innerHTML += opcao;
    }
}

function mostrarGorjetaDoTipo() {
    const codigoTipo = document.getElementById("tipo").value;
    let texto = "";
    for (let i = 0; i < listaTipos.length; i++) {
        if (String(listaTipos[i].codigo) === codigoTipo) {
            texto = (listaTipos[i].gorjeta * 100).toFixed(0) + "%";
        }
    }
    document.getElementById("gorjeta").value = texto;
}

// Pesquisa e tabela
async function pesquisar() {
    esconderMensagem("mensagem");

    let caminho = ROTA_ITENS + "?";
    const codigo = document.getElementById("pesqCodigo").value;
    const descricao = document.getElementById("pesqDescricao").value.trim();
    const tipo = document.getElementById("pesqTipo").value;

    if (codigo) caminho += "codigo=" + codigo + "&";
    if (descricao) caminho += "descricao=" + encodeURIComponent(descricao) + "&";
    if (tipo) caminho += "tipo=" + tipo + "&";

    try {
        const itens = await api(caminho);
        montarTabela(itens);
    } catch (erro) {
        mostrarMensagem("mensagem", erro.message, "erro");
    }
}

function montarTabela(itens) {
    const corpo = document.getElementById("listaItens");
    corpo.innerHTML = "";

    if (itens.length === 0) {
        corpo.innerHTML = '<tr><td colspan="6">Nenhum item encontrado.</td></tr>';
        return;
    }

    for (let i = 0; i < itens.length; i++) {
        const item = itens[i];
        const tipo = item.tipo_item_codigo;

        corpo.innerHTML +=
        "<tr>" +
        "<td>" + item.codigo + "</td>" +
        "<td>" + item.descricao + "</td>" +
        "<td>" + tipo.descricao + "</td>" +
        '<td class="num">' + dinheiroParaCampo(item.valor) + "</td>" +
        '<td class="num">' + (tipo.gorjeta * 100).toFixed(0) + "%</td>" +
        '<td><div class="comandos">' +
        '<button class="btn btn--pequeno" onclick="abrirForm(\'ver\', ' + item.codigo + ')">Visualizar</button>' +
        '<button class="btn btn--pequeno" onclick="abrirForm(\'editar\', ' + item.codigo + ')">Alterar</button>' +
        '<button class="btn btn--pequeno btn--perigo" onclick="excluir(' + item.codigo + ')">Excluir</button>' +
        "</div></td>" +
        "</tr>";
    }
}

// Formulário
async function abrirForm(modo, codigoItem) {
    modoForm = modo;
    esconderMensagem("mensagemForm");

    // limpa os campos
    document.getElementById("codigo").value = "";
    document.getElementById("descricao").value = "";
    document.getElementById("tipo").value = "";
    document.getElementById("valor").value = "";
    document.getElementById("gorjeta").value = "";

    if (modo === "novo") {
        document.getElementById("tituloForm").textContent = "Novo Item";
    } else {
        try {
            const item = await api(ROTA_ITENS + "/" + codigoItem);
            document.getElementById("codigo").value = item.codigo;
            document.getElementById("descricao").value = item.descricao;
            document.getElementById("tipo").value = item.tipo_item_codigo.codigo;
            document.getElementById("valor").value = dinheiroParaCampo(item.valor);
            mostrarGorjetaDoTipo();
        } catch (erro) {
            mostrarMensagem("mensagem", erro.message, "erro");
            return;
        }
        if (modo === "editar") document.getElementById("tituloForm").textContent = "Alterar Item";
        if (modo === "ver") document.getElementById("tituloForm").textContent = "Visualizar Item";
    }

    // bloqueios de campo
    const somenteLeitura = (modo === "ver");
        document.getElementById("codigo").disabled = (modo !== "novo");   // código só na inclusão
        document.getElementById("descricao").disabled = somenteLeitura;
        document.getElementById("tipo").disabled = somenteLeitura;
        document.getElementById("valor").disabled = somenteLeitura;
        document.getElementById("btnSalvar").hidden = somenteLeitura;

        modalForm.showModal();
}

function validarForm() {
    const codigo = document.getElementById("codigo").value;
    const descricao = document.getElementById("descricao").value.trim();
    const tipo = document.getElementById("tipo").value;
    const valor = lerDinheiro(document.getElementById("valor").value);

    if (modoForm === "novo" && !codigoValido(codigo, 4)) return "O código deve ter 4 dígitos.";
    if (descricao === "") return "Informe a descrição.";
    if (descricao.length > 255) return "A descrição deve ter até 255 caracteres.";
    if (tipo === "") return "Escolha o tipo de item.";
    if (valor <= 0) return "Informe o valor unitário.";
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
        valor: lerDinheiro(document.getElementById("valor").value),
        tipo_item_codigo: { codigo: Number(document.getElementById("tipo").value) },
        ativo: true
    };

    try {
        if (modoForm === "novo") {
            await api(ROTA_ITENS, { method: "POST", body: JSON.stringify(dados) });
        } else {
            await api(ROTA_ITENS + "/" + dados.codigo, { method: "PUT", body: JSON.stringify(dados) });
        }
        modalForm.close();
        mostrarMensagem("mensagem", "Item salvo com sucesso.", "sucesso");
        pesquisar();
    } catch (erro) {
        mostrarMensagem("mensagemForm", erro.message, "erro");
    }
}

// Exclusão 
async function excluir(codigoItem) {
  if (!confirm("Deseja excluir o item " + codigoItem + "?")) return;

  try {
    await api(ROTA_ITENS + "/" + codigoItem, { method: "DELETE" });
    mostrarMensagem("mensagem", "Item excluído com sucesso.", "sucesso");
    pesquisar();
  } catch (erro) {
    mostrarMensagem("mensagem", erro.message, "erro");
  }
}

// Eventos e início
document.getElementById("btnPesquisar").addEventListener("click", pesquisar);
document.getElementById("btnNovo").addEventListener("click", function () { abrirForm("novo"); });
document.getElementById("btnSalvar").addEventListener("click", salvar);
document.getElementById("btnCancelar").addEventListener("click", function () { modalForm.close(); });
document.getElementById("tipo").addEventListener("change", mostrarGorjetaDoTipo);

async function iniciar() {
    try {
        await carregarTipos();
        await pesquisar();
    } catch (erro) {
        mostrarMensagem("mensagem", erro.message, "erro");
    }
}

iniciar();