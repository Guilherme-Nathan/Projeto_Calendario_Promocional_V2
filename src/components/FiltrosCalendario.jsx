export default function FiltrosCalendario({
  ufs,
  ufSelecionada,
  onChangeUF,
  unidades,
  unidadeSelecionada,
  onChangeUnidade,
  onSync,
}) {
  return (
    <header>
      <div>
        <img src="/Imagens/RGM_Logo.png" alt="Logo RGM" />
      </div>

      <div>
        <h1 className="brand-title">Calendário Promocional</h1>
      </div>

      <div className="header-controls">
        <div className="control-group">
          <label htmlFor="uf-select" className="control-label">
            <i className="fa-solid fa-map-pin" /> UF:
          </label>
          <select
            id="uf-select"
            className="control-select"
            value={ufSelecionada}
            onChange={(e) => onChangeUF(e.target.value)}
          >
            {ufs.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </div>

        <div className="control-divider" />

        <div className="control-group">
          <label htmlFor="unidade-select" className="control-label">
            <i className="fa-solid fa-store" /> Unidade:
          </label>
          <select
            id="unidade-select"
            className="control-select"
            value={unidadeSelecionada}
            onChange={(e) => onChangeUnidade(e.target.value)}
          >
            {unidades.map((loja) => (
              <option key={loja.Unidade} value={loja.Unidade}>
                {loja.Nome_Exibicao}
              </option>
            ))}
          </select>
        </div>

        <button id="btn-sync" className="btn-sync" type="button" onClick={onSync}>
          <i className="fa-solid fa-rotate" /> Atualizar
        </button>
      </div>
    </header>
  );
}