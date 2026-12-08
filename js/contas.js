const tbody = document.getElementById("tabela");

// 1. Quando clicar em Pesquisar, chama a função de buscar
document.getElementById("form-pesquisa").addEventListener("submit", function (evento) {
  evento.preventDefault();
  pesquisarContas();
});

// 2. Quando a página abre, já busca as contas automaticamente
document.addEventListener("DOMContentLoaded", function () {
  pesquisarContas();
});

// 3. Busca as contas na API
async function pesquisarContas() {
  limparAlerta();

  try {
    const numero = document.getElementById("numero").value;
    const cpf = somenteDigitos(document.getElementById("cpf").value);
    const nome = document.getElementById("nome").value.trim();
    const aberta = document.getElementById("aberta").value;

    const query = montarQuery({
      numero: numero,
      cpf: cpf,
      nome: nome,
      aberta: aberta,
    });

    const contas = await api("/contas" + query);
    desenharTabela(contas);

  } catch (erro) {
    mostrarAlerta(erro.message);
  }
}

// 4. Desenha as linhas na tabela
function desenharTabela(contas) {
  if (!contas) {
    tbody.innerHTML = linhaVazia(6, "Nenhuma conta encontrada");
    return;
  }

  if (contas.length === 0) {
    tbody.innerHTML = linhaVazia(6, "Nenhuma conta encontrada");
    return;
  }

  let htmlFinal = "";

  contas.forEach(function (c) {
    let textoAberta = "Não";
    let classeSelo = "selo--fechada";
    let textoBotaoAtivo = "disabled";

    if (c.aberta === true) {
      textoAberta = "Sim";
      classeSelo = "selo--aberta";
      textoBotaoAtivo = "";
    }

    htmlFinal = htmlFinal + `
      <tr>
        <td>${escapeHtml(MASCARAS.cpf(c.cpf))}</td>
        <td>${escapeHtml(c.nome)}</td>
        <td>${escapeHtml(MASCARAS.celular(c.celular))}</td>
        <td>${escapeHtml(c.numero)}</td>
        <td>
          <span class="selo ${classeSelo}">
            ${textoAberta}
          </span>
        </td>
        <td class="comandos">
          <button class="btn btn--pequeno" data-acao="visualizar" data-id="${c.id}">Visualizar</button>
          <button class="btn btn--pequeno" data-acao="alterar" data-id="${c.id}">Alterar</button>
          <button class="btn btn--pequeno btn--perigo" data-acao="excluir" data-id="${c.id}">Excluir</button>
          <button class="btn btn--pequeno" data-acao="lancar" data-id="${c.id}" ${textoBotaoAtivo}>Lançar Item</button>
          <button class="btn btn--pequeno" data-acao="fechar" data-id="${c.id}" ${textoBotaoAtivo}>Fechar Conta</button>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = htmlFinal;
}

// 5. Controla os cliques nos botões da tabela
tbody.addEventListener("click", async function (evento) {
  const botao = evento.target.closest("button[data-acao]");
  
  if (!botao) {
    return;
  }

  const acao = botao.dataset.acao;
  const id = botao.dataset.id;

  if (acao === "excluir") {
    const querExcluir = confirmarExclusao("Deseja realmente excluir esta conta?");
    
    if (querExcluir === false) {
      return;
    }

    try {
      await api("/contas/" + id, { method: "DELETE" });
      await pesquisarContas();
      mostrarAlerta("Conta excluída com sucesso.", "sucesso");
    } catch (erro) {
      mostrarAlerta(erro.message);
    }
    return;
  }

  if (acao === "visualizar") {
    window.location.href = "conta-edicao.html?id=" + id + "&modo=ver";
  }

  if (acao === "alterar") {
    window.location.href = "conta-edicao.html?id=" + id;
  }

  if (acao === "lancar") {
    window.location.href = "conta-itens.html?id=" + id;
  }

  if (acao === "fechar") {
    window.location.href = "conta-fechamento.html?id=" + id;
  }
});