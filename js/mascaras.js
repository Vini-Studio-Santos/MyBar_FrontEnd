function somenteDigitos(valor) {
    if (valor === null || valor === undefined) return "";
    return String(valor).replace(/\D/g, "");
}

function limitarDigitos(valor, quantidadeMaxima) {
    return somenteDigitos(valor).slice(0, quantidadeMaxima);
}

const MASCARAS = {
    cpf(valor) {
        const numeros = limitarDigitos(valor, 11);

        if (numeros.length <= 3) return numeros;
        if (numeros.length <= 6) {
        return numeros.slice(0, 3) + "." + numeros.slice(3);
        }
        if (numeros.length <= 9) {
        return numeros.slice(0, 3) + "." + numeros.slice(3, 6) + "." + numeros.slice(6);
        }

        return (numeros.slice(0, 3) + "." + numeros.slice(3, 6) + "." + 
                numeros.slice(6, 9) + "-" + numeros.slice(9)
        );
    },

    celular(valor) {
        const numeros = limitarDigitos(valor, 11);

        if (numeros.length <= 2) return numeros;
        if (numeros.length <= 7) {
        return numeros.slice(0, 2) + " " + numeros.slice(2);
        }

        return numeros.slice(0, 2) + " " + numeros.slice(2, 7) + "-" + numeros.slice(7);
    },

    hora(valor) {
        const numeros = limitarDigitos(valor, 4);

        if (numeros.length <= 2) return numeros;
        return numeros.slice(0, 2) + ":" + numeros.slice(2);
    },

    data(valor) {
        const numeros = limitarDigitos(valor, 8);

        if (numeros.length <= 2) return numeros;
        if (numeros.length <= 4) {
        return numeros.slice(0, 2) + "/" + numeros.slice(2);
        }

        return numeros.slice(0, 2) + "/" + numeros.slice(2, 4) + "/" + numeros.slice(4);
    },

    dinheiro(valor) {
        const numeros = somenteDigitos(valor);
        if (!numeros) return "";

        const valorEmReais = Number(numeros) / 100;
        return valorEmReais.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
        });
    },

    digitos4(valor) {
        return limitarDigitos(valor, 4);
    },

    digitos3(valor) {
        return limitarDigitos(valor, 3);
    },

    digitos2(valor) {
        return limitarDigitos(valor, 2);
    },
};

document.addEventListener("input", (evento) => {
    const campo = evento.target;
    const tipoMascara = campo.dataset?.mascara;

    if (tipoMascara && MASCARAS[tipoMascara]) {
        campo.value = MASCARAS[tipoMascara](campo.value);
    }
});

function lerDinheiro(texto) {
    const numeros = somenteDigitos(texto);
    if (!numeros) return 0;

    return Number(numeros) / 100;
}

function dinheiroParaCampo(numero) {
    const valorNumerico = Number(numero || 0);
    const valorEmCentavos = Math.round(valorNumerico * 100);
    return MASCARAS.dinheiro(String(valorEmCentavos));
}
