const ROTA_USUARIOS = "/usuarios"; 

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

async function pesquisar() {
    esconderMensagem("mensagem");

    let caminho = ROTA_USUARIOS + "?";
    const nome = document.getElementById("pesqNome").value.trim();

    if (nome) caminho += "nome=" + encodeURIComponent(nome) + "&";

    try {
        const usuarios = await api(caminho);
        montarTabela(usuarios);
    } catch (erro) {
        mostrarMensagem("mensagem", erro.message, "erro");
    }
}

function montarTabela(usuarios) {
    const corpo = document.getElementById("listaUsuarios");
    corpo.innerHTML = "";

    if (usuarios.length === 0) {
        corpo.innerHTML = '<tr><td colspan="4">Nenhum usuário encontrado.</td></tr>';
        return;
    }

    for (let i = 0; i < usuarios.length; i++) {
        const usuario = usuarios[i];

        corpo.innerHTML +=
        "<tr>" +
        "<td>" + usuario.codigo + "</td>" +
        "<td>" + usuario.nome + "</td>" +
        "<td>" + usuario.tipo + "</td>" +
        '<td><div class="comandos">' +
        '<button class="btn btn--pequeno" onclick="abrirForm(\'ver\', ' + usuario.codigo + ')">Visualizar</button>' +
        '<button class="btn btn--pequeno" onclick="abrirForm(\'editar\', ' + usuario.codigo + ')">Alterar</button>' +
        '<button class="btn btn--pequeno btn--perigo" onclick="excluir(' + usuario.codigo + ')">Excluir</button>' +
        "</div></td>" +
        "</tr>";
    }
}

async function abrirForm(modo, codigoUsuario) {
    modoForm = modo;
    esconderMensagem("mensagemForm");

    // limpa os campos
    document.getElementById("codigo").value = "";
    document.getElementById("nome").value = "";
    document.getElementById("tipo").value = "";
    document.getElementById("email").value = "";
    document.getElementById("senha").value = "";

    if (modo === "novo") {
        document.getElementById("tituloForm").textContent = "Novo Usuário";
    } else {
        try {
            const usuario = await api(ROTA_USUARIOS + "/" + codigoUsuario);
            document.getElementById("codigo").value = usuario.codigo;
            document.getElementById("nome").value = usuario.nome;
            document.getElementById("tipo").value = usuario.tipo;
            document.getElementById("email").value = usuario.email;
            // a senha não vem da API, então o campo fica vazio
        } catch (erro) {
            mostrarMensagem("mensagem", erro.message, "erro");
            return;
        }
        if (modo === "editar") document.getElementById("tituloForm").textContent = "Alterar Usuário";
        if (modo === "ver") document.getElementById("tituloForm").textContent = "Visualizar Usuário";
    }

    // bloqueios de campo
    const somenteLeitura = (modo === "ver");
    document.getElementById("codigo").disabled = (modo !== "novo");   // código só na inclusão
    document.getElementById("nome").disabled = somenteLeitura;
    document.getElementById("tipo").disabled = somenteLeitura;
    document.getElementById("email").disabled = somenteLeitura;
    document.getElementById("senha").disabled = somenteLeitura;
    document.getElementById("btnSalvar").hidden = somenteLeitura;

    document.getElementById("campoSenha").hidden = somenteLeitura;
    if (modo === "editar") {
        document.getElementById("senha").placeholder = "Digite a nova senha";
    } else {
        document.getElementById("senha").placeholder = "";
    }

    modalForm.showModal();
}

function validarForm() {
    const codigo = document.getElementById("codigo").value;
    const nome = document.getElementById("nome").value.trim();
    const tipo = document.getElementById("tipo").value;
    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;

    if (modoForm === "novo" && !codigoValido(codigo, 4)) return "O código deve ter 4 dígitos.";
    if (nome === "") return "Informe o nome.";
    if (nome.length > 255) return "O nome deve ter até 255 caracteres.";
    if (tipo === "") return "Escolha o tipo do usuário.";
    if (!emailValido(email)) return "Informe um e-mail válido.";
    if (!codigoValido(senha, 4)) return "A senha deve ter 4 dígitos.";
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
        nome: document.getElementById("nome").value.trim(),
        email: document.getElementById("email").value.trim(),
        senha: document.getElementById("senha").value,
        tipo: document.getElementById("tipo").value,
        ativo: true
    };

    try {
        if (modoForm === "novo") {
            await api(ROTA_USUARIOS, { method: "POST", body: JSON.stringify(dados) });
        } else {
            await api(ROTA_USUARIOS + "/" + dados.codigo, { method: "PUT", body: JSON.stringify(dados) });
        }
        modalForm.close();
        mostrarMensagem("mensagem", "Usuário salvo com sucesso.", "sucesso");
        pesquisar();
    } catch (erro) {
        mostrarMensagem("mensagemForm", erro.message, "erro");
    }
}

async function excluir(codigoUsuario) {
    if (!confirm("Deseja excluir o usuário " + codigoUsuario + "?")) return;

    try {
        await api(ROTA_USUARIOS + "/" + codigoUsuario, { method: "DELETE" });
        mostrarMensagem("mensagem", "Usuário excluído com sucesso.", "sucesso");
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

pesquisar();
