document.addEventListener("DOMContentLoaded", function () {
  executarVerificacaoModo();
});

async function executarVerificacaoModo() {
  try {
    // 1. Faz a requisição assíncrona para buscar a configuração da API
    const configuracao = await api("/configuracao");
    const modoAtual = configuracao.modo;

    // 2. Cria o elemento HTML da faixa informativa para o topo da página
    const faixaAviso = document.createElement("div");
    faixaAviso.className = "faixa-modo";

    // 3. Define a classe e o texto conforme o modo retornado pelo back-end
    if (modoAtual === "ATENDIMENTO") {
      faixaAviso.classList.add("faixa-modo--atendimento");
      faixaAviso.textContent = "Modo Atual: Atendimento";
    } else {
      faixaAviso.classList.add("faixa-modo--gestao");
      faixaAviso.textContent = "Modo Atual: Gestão (Atendimentos Fechados)";
    }

    // 4. Insere a faixa de aviso no topo do corpo da página
    document.body.prepend(faixaAviso);

    // 5. Se o sistema estiver em Modo Gestão, bloqueia os cards operacionais
    if (modoAtual === "GESTAO") {
      const cardsAtendimento = document.querySelectorAll("[data-grupo='atendimento']");

      cardsAtendimento.forEach(function (cartao) {
        // Ativa o atributo que o seu CSS usa (pointer-events: none e opacity)
        cartao.setAttribute("aria-disabled", "true");
        cartao.title = "Indisponível: O sistema está em Modo Gestão.";

        // Impede o redirecionamento do link e avisa o usuário caso o clique ocorra
        cartao.onclick = function (evento) {
          evento.preventDefault();
          alert("O sistema está em Modo Gestão. Libere os atendimentos na tela de Configuração do Sistema.");
        };
      });
    }

  } catch (erro) {
    console.error(erro); // Ajuda a debugar no console se der erro na API
    mostrarAlerta("Não foi possível carregar o status do sistema. Verifique se a API está rodando.");
  }
}