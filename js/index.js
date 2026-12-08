document.addEventListener("DOMContentLoaded", executarVerificacaoModo);

async function executarVerificacaoModo() {
    try {
        const resposta = await api("/configuracao/modo");
        const modoAtual = resposta.modo;

        // faixa informativa no topo
        const faixa = document.createElement("div");
        faixa.className = "faixa-modo";

        if (modoAtual === "Atendimento") {
            faixa.classList.add("faixa-modo--atendimento");
            faixa.textContent = "Modo Atual: Atendimento";
        } else {
            faixa.classList.add("faixa-modo--gestao");
            faixa.textContent = "Modo Atual: Gestão (Atendimentos Fechados)";
        }
        document.body.prepend(faixa);

        // bloqueia os cards do grupo que não vale para o modo atual
        let grupoBloqueado = "gestao";
        if (modoAtual !== "Atendimento") grupoBloqueado = "atendimento";

        const cards = document.querySelectorAll("[data-grupo='" + grupoBloqueado + "']");
        cards.forEach(function (cartao) {
            cartao.setAttribute("aria-disabled", "true");
        });

    } catch (erro) {
        const caixa = document.getElementById("mensagem");
        caixa.textContent = "Não foi possível carregar o status do sistema. Verifique se a API está rodando.";
        caixa.className = "alerta alerta--erro";
        caixa.hidden = false;
    }
}