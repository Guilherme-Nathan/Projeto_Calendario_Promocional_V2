export async function carregarCSV(caminho) {
  try {
    const resposta = await fetch(caminho);
    if (!resposta.ok) {
      throw new Error(`Não foi possível carregar ${caminho}`);
    }

    const texto = await resposta.text();
    const textoLimpo = texto.replace(/^\uFEFF/, '');
    const linhas = textoLimpo.split(/\r?\n/);
    if (linhas.length < 2) return [];

    const primeiraLinha = linhas[0];
    const separador = primeiraLinha.includes(';') ? ';' : ',';
    const cabecalho = primeiraLinha
      .split(separador)
      .map((h) => h.trim().replace('\r', ''));

    return linhas
      .slice(1)
      .filter((l) => l.trim() !== '')
      .map((linhaStr) => {
        const valores = linhaStr.split(separador);
        const obj = {};
        cabecalho.forEach((cab, idx) => {
          obj[cab] = valores[idx]
            ? valores[idx].trim().replace('\r', '').replace(/^"|"$/g, '')
            : '';
        });
        return obj;
      });
  } catch (erro) {
    console.error('Aviso ao carregar dados: ', erro);
    return [];
  }
}

export async function carregarCSVComFallback(caminhos) {
  for (const caminho of caminhos) {
    const dados = await carregarCSV(caminho);
    if (dados.length > 0) return dados;
  }
  return [];
}