function cpfValido(cpf) {
    const numeros = somenteDigitos(cpf);

    if (numeros.length !== 11) return false;
    if (todosDigitosIguais(numeros)) return false;

    const primeiroDigito = calcularDigitoCpf(numeros.slice(0, 9), 10);
    const segundoDigito = calcularDigitoCpf(numeros.slice(0, 10), 11);

    const penultimoNumero = Number(numeros[9]);
    const ultimoNumero = Number(numeros[10]);

    return primeiroDigito === penultimoNumero && segundoDigito === ultimoNumero;
}

function todosDigitosIguais(texto) {
    const primeiroCaractere = texto[0];
    return texto.split("").every((caractere) => caractere === primeiroCaractere);
}

function calcularDigitoCpf(base, pesoInicial) {
    let soma = 0;

    for (let i = 0; i < base.length; i++) {
        const numero = Number(base[i]);
        const peso = pesoInicial - i;
        soma += numero * peso;
    }

    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
}

function emailValido(email) {
    if (typeof email !== "string") return false;
    const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return formatoEmail.test(email.trim());
}

function horaValida(hora) {
    if (typeof hora !== "string" || !hora.includes(":")) return false;

    const partes = hora.split(":");
    if (partes.length !== 2) return false;

    const [horasTexto, minutosTexto] = partes;
    if (horasTexto.length !== 2 || minutosTexto.length !== 2) return false;

    const horas = Number(horasTexto);
    const minutos = Number(minutosTexto);

    const horaOk = horas >= 0 && horas <= 23;
    const minutoOk = minutos >= 0 && minutos <= 59;

    return horaOk && minutoOk;
}

function dataValida(dataBr) {
    if (typeof dataBr !== "string") return false;

    const partes = dataBr.split("/");
    if (partes.length !== 3) return false;

    const [diaTexto, mesTexto, anoTexto] = partes;
    if (diaTexto.length !== 2 || mesTexto.length !== 2 || anoTexto.length !== 4) {
        return false;
    }

    const dia = Number(diaTexto);
    const mes = Number(mesTexto);
    const ano = Number(anoTexto);

    const data = new Date(ano, mes - 1, dia);

    const mesmoAno = data.getFullYear() === ano;
    const mesmoMes = data.getMonth() === mes - 1;
    const mesmoDia = data.getDate() === dia;

    return mesmoAno && mesmoMes && mesmoDia;
}

function codigoValido(valor, quantidadeDigitos = 4) {
    const texto = String(valor);
    const apenasNumeros = somenteDigitos(texto);

    return texto.length === quantidadeDigitos && apenasNumeros.length === quantidadeDigitos;
}
