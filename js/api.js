// função utilitária para fazer requisições HTTP
// opcoes: é o "dicionário" (objeto) com configurações extras do fetch, 
// como o método (POST, PUT, DELETE) e o corpo da requisição (body)

async function api(caminho, opcoes) { 
  
  let opcoesFinais = opcoes;           // Se opcoes nao for informado, o objeto fica vazio por segurança.
  if (opcoesFinais === undefined) {
    opcoesFinais = {};
  }

  const urlCompleta = API_URL + caminho;      // Junta a URL principal com o caminho da rota (ex: "/usuarios")

  const configuracaoRequisicao = {           // Objeto de configuração: É a estrutura que diz como a requisição vai 
    headers: {                               // ser feita (qual o método, se vai enviar dados, e o cabeçalho -formato do texto-).
      "Content-Type": "application/json"
    }
  };
  for (let chave in opcoesFinais) {
    configuracaoRequisicao[chave] = opcoesFinais[chave];
  }

  const resposta = await fetch(urlCompleta, configuracaoRequisicao);   // Requisição para o servidor 
  const texto = await resposta.text();                                 // Pega o conteúdo da resposta em formato de texto bruto

  if (resposta.ok === false) {    // Verifica se deu algum erro
    let mensagemFinal = "";
    if (texto) {                 // Se o servidor mandou algum texto explicando o erro, usa ele
      mensagemFinal = texto;
    } else {
      mensagemFinal = "Erro ao comunicar com o servidor";
    }
    throw new Error(mensagemFinal);
  }

  if (texto) {
    const dadosConvertidos = JSON.parse(texto);   // Se veio texto, converte de JSON para um objeto/array do JavaScript
    return dadosConvertidos;
  } else {
    return null;
  }
}