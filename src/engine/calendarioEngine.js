import { LIMIAR_INDICADOR_PRECO, ORDEM_CATEGORIAS } from '../config/calendarioConfig';
import { formatarMoeda } from '../utils/formatters';

export function calcularDadosCanal({
  nomeCanal,
  ufEscolhida,
  lojaEscolhida,
  cardapio,
  regrasUnificadas,
  precosBase,
}) {
  let periodosDisponiveis = [
    ...new Set(regrasUnificadas.map((r) => (r.Periodo ? r.Periodo.trim() : 'Geral'))),
  ].filter(Boolean);

  if (periodosDisponiveis.length === 0) {
    periodosDisponiveis = ['Geral'];
  }

  const agrupamento = {};

  periodosDisponiveis.forEach((periodo) => {
    let itensDoPeriodo = [...cardapio];
    const substituicoesDoPeriodo = [];
    const exclusoesDoPeriodo = [];

    regrasUnificadas.forEach((regra) => {
      const regraPeriodo = regra.Periodo ? regra.Periodo.trim() : 'Geral';
      if (regraPeriodo !== periodo) return;

      const ufRegra = regra.UF ? regra.UF.trim() : '';
      const canalRegra = regra.Canal ? regra.Canal.trim() : '';
      const unidadeRegra = regra.Unidade ? regra.Unidade.trim() : 'TODAS';

      const canalMatch = canalRegra === 'TODAS' || canalRegra === nomeCanal;
      const unidadeMatch = unidadeRegra === 'TODAS' || unidadeRegra === lojaEscolhida;

      // NÍVEL 3: INCLUIR_SKU_EXTRA (Exige UF e Canal específicos)
      if (regra.Tipo_Acao === 'INCLUIR_SKU_EXTRA') {
        const ufValida = ufRegra !== '' && ufRegra !== 'TODAS' && ufRegra === ufEscolhida;
        const canalValido = canalRegra !== '' && canalRegra !== 'TODAS' && canalRegra === nomeCanal;
        if (ufValida && canalValido && unidadeMatch) {
          if (!itensDoPeriodo.some((i) => i.Cod_SKU === regra.SKU_Atual)) {
            itensDoPeriodo.push({
              Cod_SKU: regra.SKU_Atual,
              Produto: regra.Produto || regra.SKU_Atual,
              Categoria: regra.Categoria || 'Geral',
            });
          }
        }
      }

      // NÍVEL 4: SUBSTITUIR_SKU (Exige UF específica; aceita TODAS ou específico para Canal)
      if (regra.Tipo_Acao === 'SUBSTITUIR_SKU') {
        const ufValida = ufRegra !== '' && ufRegra !== 'TODAS' && ufRegra === ufEscolhida;
        const canalValido = canalRegra !== '' && canalMatch;
        if (ufValida && canalValido && unidadeMatch) {
          substituicoesDoPeriodo.push(regra);
        }
      }

      // NÍVEL 5: EXCLUIR_SKU (Exige UF específica; aceita TODAS ou específico para Canal; NÃO aceita vazio)
      if (regra.Tipo_Acao === 'EXCLUIR_SKU') {
        const ufValida = ufRegra !== '' && ufRegra !== 'TODAS' && ufRegra === ufEscolhida;
        const canalValido = canalRegra !== '' && canalMatch;
        if (ufValida && canalValido && unidadeMatch) {
          exclusoesDoPeriodo.push(regra.SKU_Atual);
        }
      }
    });

    // Aplicação do Nível 4 (Substituição)
    substituicoesDoPeriodo.forEach((sub) => {
      itensDoPeriodo = itensDoPeriodo.filter((i) => i.Cod_SKU !== sub.SKU_Atual);
      if (!itensDoPeriodo.some((i) => i.Cod_SKU === sub.SKU_Proposto)) {
        itensDoPeriodo.push({
          Cod_SKU: sub.SKU_Proposto,
          Produto: sub.Produto || sub.SKU_Proposto,
          Categoria: sub.Categoria || 'STILL',
        });
      }
    });

    // Aplicação do Nível 5 (Exclusão - Trava Final Suprema)
    if (exclusoesDoPeriodo.length > 0) {
      itensDoPeriodo = itensDoPeriodo.filter((i) => !exclusoesDoPeriodo.includes(i.Cod_SKU));
    }

    // Resolução de Preço e Desconto (Níveis 1, 2 e 4)
    itensDoPeriodo.forEach((item) => {
      let regraAplicavel = null;
      const subInfo = substituicoesDoPeriodo.find((s) => s.SKU_Proposto === item.Cod_SKU);

      if (subInfo) {
        regraAplicavel = subInfo;
      } else {
        const candidatas = regrasUnificadas.filter(
          (r) =>
            r.SKU_Atual === item.Cod_SKU &&
            (r.Canal === 'TODAS' || r.Canal === nomeCanal) &&
            (r.Periodo ? r.Periodo.trim() : 'Geral') === periodo &&
            (r.Tipo_Acao === 'REGRA_GERAL' || r.Tipo_Acao === 'ALTERAR_DESCONTO')
        );

        let melhorPontuacao = -1;
        candidatas.forEach((r) => {
          const ufMatch = r.UF === 'TODAS' || r.UF === ufEscolhida;
          const unidadeMatch = r.Unidade === 'TODAS' || r.Unidade === lojaEscolhida;
          if (ufMatch && unidadeMatch) {
            let pts = 0;
            if (r.Tipo_Acao === 'ALTERAR_DESCONTO') pts += 10;
            if (r.UF !== 'TODAS') pts += 1;
            if (r.Unidade !== 'TODAS') pts += 2;
            if (r.Canal !== 'TODAS') pts += 1;

            if (pts > melhorPontuacao) {
              melhorPontuacao = pts;
              regraAplicavel = r;
            }
          }
        });
      }

      if (!regraAplicavel) return;

      const categoria = item.Categoria ? item.Categoria.trim() : 'Outros';

      // Herança de Preço Base
      const skuBuscaPreco = item.Cod_SKU;
      let precoBaseObj = precosBase.find(
        (p) => p.Cod_SKU === skuBuscaPreco && p.UF === ufEscolhida && p.Unidade === lojaEscolhida
      );
      if (!precoBaseObj) {
        precoBaseObj = precosBase.find(
          (p) => p.Cod_SKU === skuBuscaPreco && p.UF === ufEscolhida && p.Unidade === 'TODAS'
        );
      }
      if (!precoBaseObj && subInfo) {
        const skuOrigem = subInfo.SKU_Atual;
        precoBaseObj =
          precosBase.find(
            (p) => p.Cod_SKU === skuOrigem && p.UF === ufEscolhida && p.Unidade === lojaEscolhida
          ) ||
          precosBase.find(
            (p) => p.Cod_SKU === skuOrigem && p.UF === ufEscolhida && p.Unidade === 'TODAS'
          );
      }

      const precoDe = precoBaseObj ? parseFloat(precoBaseObj.Preco_Base_De.replace(',', '.')) : 0.0;

      // Tratamento seguro do desconto percentual ou monetário
      const rawValorStr = String(regraAplicavel.Valor_ou_Desconto || '0').replace(',', '.');
      const isPercentual =
        rawValorStr.includes('%') ||
        (regraAplicavel.Regra_Texto_Exibicao && regraAplicavel.Regra_Texto_Exibicao.trim() !== '');
      let valorNumerico = parseFloat(rawValorStr.replace('%', '')) || 0;
      if (isPercentual && valorNumerico > 1) {
        valorNumerico = valorNumerico / 100;
      }

      let precoPor = 0;
      let textoMecanica = '';

      if (
        isPercentual &&
        regraAplicavel.Regra_Texto_Exibicao &&
        regraAplicavel.Regra_Texto_Exibicao.trim() !== ''
      ) {
        textoMecanica = regraAplicavel.Regra_Texto_Exibicao;
        const fatorDesconto = Math.max(0, Math.min(1, valorNumerico));
        const precoPorCents = Math.round(precoDe * (1 - fatorDesconto) * 100);
        precoPor = precoPorCents / 100;
      } else {
        const precoDeCents = Math.round(precoDe * 100);
        const valorDescontoCents = Math.round(Math.abs(valorNumerico) * 100);
        const precoPorCents = Math.max(0, precoDeCents - valorDescontoCents);
        precoPor = precoPorCents / 100;
        textoMecanica = `-${formatarMoeda(Math.abs(valorNumerico))}`;
      }

      const indicadorCor =
        Math.abs(precoDe - precoPor) > LIMIAR_INDICADOR_PRECO ? 'dot-red' : 'dot-amber';

      if (!agrupamento[periodo]) agrupamento[periodo] = {};
      if (!agrupamento[periodo][categoria]) agrupamento[periodo][categoria] = [];

      if (!agrupamento[periodo][categoria].some((d) => d.item.Cod_SKU === item.Cod_SKU)) {
        agrupamento[periodo][categoria].push({
          item,
          precoDe,
          precoPor,
          textoMecanica,
          indicadorCor,
        });
      }
    });
  });

  return Object.keys(agrupamento)
    .sort()
    .map((periodo) => {
      const categoriasObj = agrupamento[periodo];

      const categoriasOrdenadas = Object.keys(categoriasObj).sort((a, b) => {
        const indexA = ORDEM_CATEGORIAS.indexOf(a.toUpperCase());
        const indexB = ORDEM_CATEGORIAS.indexOf(b.toUpperCase());

        if (indexA !== -1 && indexB !== -1) return indexA - indexB;
        if (indexA !== -1) return -1;
        if (indexB !== -1) return 1;
        return a.localeCompare(b);
      });

      const categorias = categoriasOrdenadas.map((categoria) => ({
        nome: categoria,
        itens: categoriasObj[categoria],
      }));

      const totalLinhas = categorias.reduce((soma, cat) => soma + cat.itens.length, 0);

      return {
        periodo,
        totalLinhas,
        categorias,
      };
    });
}