import { formatarMoeda } from '../utils/formatters';

export default function TabelaCanal({ canal, periodos }) {
  const ehClube = canal.id === 'clube';

  return (
    <table>
      <thead>
        <tr>
          <th colSpan={6} className={ehClube ? 'th-group-clube' : 'th-group-default'}>
            {ehClube ? (
              <>
                <i className="fa-solid fa-crown" /> CLUBE DE PROMOÇÕES
              </>
            ) : (
              canal.nome.toUpperCase()
            )}
          </th>
        </tr>
        <tr>
          <th className="col-hierarquia">Período</th>
          <th className="col-hierarquia">Categoria</th>
          <th>Produto</th>
          <th>Mecânica</th>
          <th>De</th>
          <th>Por</th>
        </tr>
      </thead>
      <tbody>
        {periodos.map((grupoPeriodo) =>
          grupoPeriodo.categorias.map((grupoCat, idxCat) =>
            grupoCat.itens.map((dados, idxItem) => {
              const ehPrimeiraLinhaPeriodo = idxCat === 0 && idxItem === 0;
              const ehPrimeiraLinhaCategoria = idxItem === 0;

              return (
                <tr key={`${grupoPeriodo.periodo}-${grupoCat.nome}-${dados.item.Cod_SKU}`}>
                  {ehPrimeiraLinhaPeriodo && (
                    <td rowSpan={grupoPeriodo.totalLinhas} className="td-periodo-vertical">
                      <div className="vertical-text-wrapper">
                        <span className="vertical-text">{grupoPeriodo.periodo}</span>
                      </div>
                    </td>
                  )}

                  {ehPrimeiraLinhaCategoria && (
                    <td rowSpan={grupoCat.itens.length} className="td-categoria-vertical">
                      <div className="vertical-text-wrapper">
                        <span className="vertical-text">{grupoCat.nome}</span>
                      </div>
                    </td>
                  )}

                  <td className="font-medium text-dark">{dados.item.Produto}</td>
                  <td className="text-right text-red font-semibold">
                    {dados.textoMecanica}
                  </td>
                  <td className="text-right text-slate-muted">
                    {formatarMoeda(dados.precoDe)}
                  </td>
                  <td className="text-right font-bold text-dark">
                    <div className="flex-end-gap">
                      <span className={`dot ${dados.indicadorCor}`} />{' '}
                      {formatarMoeda(dados.precoPor)}
                    </div>
                  </td>
                </tr>
              );
            })
          )
        )}
      </tbody>
    </table>
  );
}