import ExcelJS from 'exceljs';
import { CANAIS } from '../config/calendarioConfig';
import { calcularDadosCanal } from '../engine/calendarioEngine';
import { formatarMoeda } from './formatters';

function limparNomeAba(nome) {
  return (
    String(nome || 'Unidade')
      .replace(/[\\/?*[\]:]/g, '-')
      .trim()
      .slice(0, 31) || 'Unidade'
  );
}

function aplicarBordaPadrao(cell, corBorda = 'FFCBD5E1') {
  cell.border = {
    top: { style: 'thin', color: { argb: corBorda } },
    bottom: { style: 'thin', color: { argb: corBorda } },
    left: { style: 'thin', color: { argb: corBorda } },
    right: { style: 'thin', color: { argb: corBorda } },
  };
}

export async function exportarCalendarioPorUF({
  ufSelecionada,
  unidades,
  cardapio,
  regrasUnificadas,
  precosBase,
}) {
  if (!ufSelecionada) return;

  const unidadesDaUF = unidades.filter((u) => u.UF === ufSelecionada);
  if (unidadesDaUF.length === 0) return;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Calendário Promocional';
  workbook.created = new Date();

  const nomesUsados = new Set();

  unidadesDaUF.forEach((loja) => {
    const baseNome = limparNomeAba(loja.Nome_Exibicao || loja.Unidade);
    let nomeFinal = baseNome;
    let contador = 2;
    while (nomesUsados.has(nomeFinal)) {
      const sufixo = ` (${contador})`;
      nomeFinal = `${baseNome.slice(0, 31 - sufixo.length)}${sufixo}`;
      contador += 1;
    }
    nomesUsados.add(nomeFinal);

    const ws = workbook.addWorksheet(nomeFinal, {
      views: [{ showGridLines: true }],
    });

    let colInicio = 1;

    CANAIS.forEach((canal) => {
      const periodos = calcularDadosCanal({
        nomeCanal: canal.nome,
        ufEscolhida: ufSelecionada,
        lojaEscolhida: loja.Unidade,
        cardapio,
        regrasUnificadas,
        precosBase,
      });

      const ehClube = canal.id === 'clube';
      const corGrupo = ehClube ? 'FF065F46' : 'FF1E293B';

      // Linha 1: Cabeçalho do Canal (6 colunas mescladas)
      ws.mergeCells(1, colInicio, 1, colInicio + 5);
      const cellGrupo = ws.getCell(1, colInicio);
      cellGrupo.value = ehClube ? '♛ CLUBE DE PROMOÇÕES' : canal.nome.toUpperCase();
      cellGrupo.font = { name: 'Inter', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cellGrupo.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: corGrupo } };
      cellGrupo.alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(1).height = 24;

      for (let c = colInicio; c <= colInicio + 5; c += 1) {
        aplicarBordaPadrao(ws.getCell(1, c), 'FF334155');
      }

      // Linha 2: Cabeçalho das colunas
      const titulosColunas = ['Período', 'Categoria', 'Produto', 'Mecânica', 'De', 'Por'];
      ws.getRow(2).height = 22;

      titulosColunas.forEach((titulo, idx) => {
        const colIdx = colInicio + idx;
        const cellHeader = ws.getCell(2, colIdx);
        cellHeader.value = titulo;
        cellHeader.font = { name: 'Inter', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
        cellHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
        cellHeader.alignment = {
          horizontal: idx < 2 ? 'center' : idx >= 3 ? 'right' : 'left',
          vertical: 'middle',
        };
        aplicarBordaPadrao(cellHeader, 'FF334155');
      });

      // Larguras das colunas do canal
      ws.getColumn(colInicio).width = 6;
      ws.getColumn(colInicio + 1).width = 6;
      ws.getColumn(colInicio + 2).width = 24;
      ws.getColumn(colInicio + 3).width = 12;
      ws.getColumn(colInicio + 4).width = 11;
      ws.getColumn(colInicio + 5).width = 13;

      let linhaAtual = 3;

      periodos.forEach((grupoPeriodo) => {
        const linhaInicioPeriodo = linhaAtual;

        grupoPeriodo.categorias.forEach((grupoCat) => {
          const linhaInicioCategoria = linhaAtual;

          grupoCat.itens.forEach((dados) => {
            ws.getRow(linhaAtual).height = 22;

            const cellProduto = ws.getCell(linhaAtual, colInicio + 2);
            cellProduto.value = dados.item.Produto;
            cellProduto.font = { name: 'Inter', size: 9, bold: true, color: { argb: 'FF0F172A' } };
            cellProduto.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };

            const cellMecanica = ws.getCell(linhaAtual, colInicio + 3);
            cellMecanica.value = dados.textoMecanica;
            cellMecanica.font = { name: 'Inter', size: 9, bold: true, color: { argb: 'FFDC2626' } };
            cellMecanica.alignment = { horizontal: 'right', vertical: 'middle' };

            const cellDe = ws.getCell(linhaAtual, colInicio + 4);
            cellDe.value = formatarMoeda(dados.precoDe);
            cellDe.font = {
              name: 'Inter',
              size: 9,
              color: { argb: 'FF94A3B8' },
              strike: true,
            };
            cellDe.alignment = { horizontal: 'right', vertical: 'middle' };

            const marcadorCor = '● ';
            const corIndicador = dados.indicadorCor === 'dot-red' ? 'FFDC2626' : 'FFF59E0B';

            const cellPor = ws.getCell(linhaAtual, colInicio + 5);
            cellPor.value = {
              richText: [
                { text: marcadorCor, font: { name: 'Inter', size: 8, color: { argb: corIndicador } } },
                {
                  text: formatarMoeda(dados.precoPor),
                  font: { name: 'Inter', size: 9, bold: true, color: { argb: 'FF0F172A' } },
                },
              ],
            };
            cellPor.alignment = { horizontal: 'right', vertical: 'middle' };

            for (let c = colInicio; c <= colInicio + 5; c += 1) {
              const cell = ws.getCell(linhaAtual, c);
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
              aplicarBordaPadrao(cell, 'FFE2E8F0');
            }

            linhaAtual += 1;
          });

          const linhaFimCategoria = linhaAtual - 1;
          if (linhaFimCategoria >= linhaInicioCategoria) {
            if (linhaFimCategoria > linhaInicioCategoria) {
              ws.mergeCells(linhaInicioCategoria, colInicio + 1, linhaFimCategoria, colInicio + 1);
            }
            const cellCat = ws.getCell(linhaInicioCategoria, colInicio + 1);
            cellCat.value = grupoCat.nome.toUpperCase();
            cellCat.font = { name: 'Inter', size: 9, bold: true, color: { argb: 'FF334155' } };
            cellCat.alignment = {
              horizontal: 'center',
              vertical: 'middle',
              textRotation: 90,
            };
            for (let r = linhaInicioCategoria; r <= linhaFimCategoria; r += 1) {
              const cCat = ws.getCell(r, colInicio + 1);
              cCat.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
              aplicarBordaPadrao(cCat, 'FFCBD5E1');
            }
          }
        });

        const linhaFimPeriodo = linhaAtual - 1;
        if (linhaFimPeriodo >= linhaInicioPeriodo) {
          if (linhaFimPeriodo > linhaInicioPeriodo) {
            ws.mergeCells(linhaInicioPeriodo, colInicio, linhaFimPeriodo, colInicio);
          }
          const cellPeriodo = ws.getCell(linhaInicioPeriodo, colInicio);
          cellPeriodo.value = grupoPeriodo.periodo;
          cellPeriodo.font = { name: 'Inter', size: 9, bold: true, color: { argb: 'FF0F172A' } };
          cellPeriodo.alignment = {
            horizontal: 'center',
            vertical: 'middle',
            textRotation: 90,
          };
          for (let r = linhaInicioPeriodo; r <= linhaFimPeriodo; r += 1) {
            const cPer = ws.getCell(r, colInicio);
            cPer.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
            aplicarBordaPadrao(cPer, 'FFCBD5E1');
          }
        }
      });

      ws.getColumn(colInicio + 6).width = 2;
      colInicio += 7;
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Calendario_${ufSelecionada}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}