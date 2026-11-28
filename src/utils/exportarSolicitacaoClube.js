import ExcelJS from 'exceljs';
import { CANAIS } from '../config/calendarioConfig';
import { calcularDadosCanal } from '../engine/calendarioEngine';

function formatarDataDDMMAAAA(dia, mes, ano) {
  const dd = String(dia).padStart(2, '0');
  const mm = String(mes).padStart(2, '0');
  return `${dd}/${mm}/${ano}`;
}

function obterIntervaloPeriodo(periodo, mes, ano) {
  const ultimoDiaMes = new Date(ano, mes, 0).getDate();
  const chave = String(periodo || '').trim().toUpperCase();

  if (chave === 'D1') {
    return {
      inicio: formatarDataDDMMAAAA(1, mes, ano),
      fim: formatarDataDDMMAAAA(10, mes, ano),
    };
  }

  if (chave === 'D2') {
    return {
      inicio: formatarDataDDMMAAAA(11, mes, ano),
      fim: formatarDataDDMMAAAA(20, mes, ano),
    };
  }

  return {
    inicio: formatarDataDDMMAAAA(21, mes, ano),
    fim: formatarDataDDMMAAAA(ultimoDiaMes, mes, ano),
  };
}

function indexarReferenciaPorPeriodoESku(periodosReferencia) {
  const mapa = new Map();

  (periodosReferencia || []).forEach((grupoPeriodo) => {
    const periodo = String(grupoPeriodo.periodo || '').trim().toUpperCase();
    (grupoPeriodo.categorias || []).forEach((grupoCat) => {
      (grupoCat.itens || []).forEach((dados) => {
        const sku = String(dados?.item?.Cod_SKU ?? '').trim();
        if (!periodo || !sku) return;
        const precoDeCanal = Number(dados.precoDe);
        if (!Number.isNaN(precoDeCanal)) {
          mapa.set(`${periodo}::${sku}`, precoDeCanal);
        }
      });
    });
  });

  return mapa;
}

function arredondar2Casas(valor) {
  return Math.round((Number(valor) + Number.EPSILON) * 100) / 100;
}

export async function exportarSolicitacaoClube({
  ufSelecionada,
  unidadeSelecionada,
  mes,
  ano = new Date().getFullYear(),
  canalReferenciaNome,
  cardapio,
  regrasUnificadas,
  precosBase,
}) {
  if (!ufSelecionada || !unidadeSelecionada || !mes || !canalReferenciaNome) return;

  const canalClube = CANAIS.find((c) => c.id === 'clube') || {
    id: 'clube',
    nome: 'Clube de Promoções',
  };

  const periodosClube = calcularDadosCanal({
    nomeCanal: canalClube.nome,
    ufEscolhida: ufSelecionada,
    lojaEscolhida: unidadeSelecionada,
    cardapio,
    regrasUnificadas,
    precosBase,
  });

  const periodosReferencia = calcularDadosCanal({
    nomeCanal: canalReferenciaNome,
    ufEscolhida: ufSelecionada,
    lojaEscolhida: unidadeSelecionada,
    cardapio,
    regrasUnificadas,
    precosBase,
  });

  const mapaReferencia = indexarReferenciaPorPeriodoESku(periodosReferencia);
  const linhas = [];

  periodosClube.forEach((grupoPeriodo) => {
    const periodo = String(grupoPeriodo.periodo || '').trim().toUpperCase();
    const { inicio, fim } = obterIntervaloPeriodo(periodo, mes, ano);

    (grupoPeriodo.categorias || []).forEach((grupoCat) => {
      (grupoCat.itens || []).forEach((dados) => {
        const sku = String(dados?.item?.Cod_SKU ?? '').trim();
        if (!sku) return;

        const chave = `${periodo}::${sku}`;
        if (!mapaReferencia.has(chave)) {
          return;
        }

        const precoDe = arredondar2Casas(mapaReferencia.get(chave));
        const precoPor = arredondar2Casas(Number(dados.precoPor));
        if (Number.isNaN(precoDe) || Number.isNaN(precoPor)) return;

        const descontoDiferenca = arredondar2Casas(precoPor - precoDe);

        linhas.push({
          sku,
          de: precoDe,
          por: precoPor,
          descontoDiferenca,
          inicioAcao: inicio,
          fimAcao: fim,
          estado: ufSelecionada,
          unidade: unidadeSelecionada,
        });
      });
    });
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Calendário Promocional';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Solicitacao_Clube', {
    views: [{ showGridLines: true }],
  });

  const cabecalhos = [
    'sku',
    'de',
    'por',
    'desconto/diferença',
    'início da ação',
    'fim da ação',
    'estado',
    'unidade',
  ];

  const headerRow = ws.addRow(cabecalhos);
  headerRow.font = { name: 'Inter', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'thin', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
  });

  linhas.forEach((item) => {
    const row = ws.addRow([
      item.sku,
      item.de,
      item.por,
      item.descontoDiferenca,
      item.inicioAcao,
      item.fimAcao,
      item.estado,
      item.unidade,
    ]);

    row.font = { name: 'Inter', size: 9, color: { argb: 'FF0F172A' } };
    row.height = 20;

    row.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
    row.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
    row.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(6).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(7).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(8).alignment = { horizontal: 'center', vertical: 'middle' };

    [2, 3, 4].forEach((colIdx) => {
      row.getCell(colIdx).numFmt = '#,##0.00';
    });

    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  const larguras = [16, 12, 12, 20, 16, 16, 10, 14];
  larguras.forEach((largura, idx) => {
    ws.getColumn(idx + 1).width = largura;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const mesFormatado = String(mes).padStart(2, '0');
  link.href = url;
  link.download = `Solicitacao_Clube_${ufSelecionada}-${unidadeSelecionada}_${mesFormatado}-${ano}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}