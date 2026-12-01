import { useEffect, useRef, useState } from 'react';
import { CANAIS } from '../config/calendarioConfig';

const MESES = [
  { valor: 1, nome: 'Janeiro' },
  { valor: 2, nome: 'Fevereiro' },
  { valor: 3, nome: 'Março' },
  { valor: 4, nome: 'Abril' },
  { valor: 5, nome: 'Maio' },
  { valor: 6, nome: 'Junho' },
  { valor: 7, nome: 'Julho' },
  { valor: 8, nome: 'Agosto' },
  { valor: 9, nome: 'Setembro' },
  { valor: 10, nome: 'Outubro' },
  { valor: 11, nome: 'Novembro' },
  { valor: 12, nome: 'Dezembro' },
];

const CANAIS_REFERENCIA_OPCOES = [
  { id: 'atacado', label: 'Atacado' },
  { id: 'as5', label: 'AS 5+' },
  { id: 'as1-4', label: 'AS 1-4' },
];

function resolverNomeCanalReferencia(opcaoId, fallbackLabel) {
  const encontrado = CANAIS.find((c) => c.id === opcaoId);
  return encontrado ? encontrado.nome : fallbackLabel;
}

export default function BotaoDownload({
  onExportarCalendarioUF,
  onGerarSolicitacaoClube,
  desabilitado = false,
}) {
  const [aberto, setAberto] = useState(false);
  const [expandirClube, setExpandirClube] = useState(false);
  const [mesSelecionado, setMesSelecionado] = useState(() => new Date().getMonth() + 1);
  const [canalReferenciaId, setCanalReferenciaId] = useState('atacado');
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickFora(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setAberto(false);
      }
    }
    document.addEventListener('mousedown', handleClickFora);
    return () => document.removeEventListener('mousedown', handleClickFora);
  }, []);

  const handleAlternarMenu = () => {
    setAberto((prev) => {
      const proximo = !prev;
      if (!proximo) setExpandirClube(false);
      return proximo;
    });
  };

  const handleBaixarCalendario = async () => {
    await onExportarCalendarioUF();
    setAberto(false);
    setExpandirClube(false);
  };

  const handleConfirmarSolicitacao = async () => {
    if (onGerarSolicitacaoClube) {
      const opcao = CANAIS_REFERENCIA_OPCOES.find((o) => o.id === canalReferenciaId);
      const canalReferenciaNome = resolverNomeCanalReferencia(
        canalReferenciaId,
        opcao ? opcao.label : 'Atacado'
      );
      await onGerarSolicitacaoClube({
        mes: mesSelecionado,
        canalReferenciaId,
        canalReferenciaNome,
      });
    }
    setAberto(false);
    setExpandirClube(false);
  };

  return (
    <div className="download-menu-wrapper" ref={containerRef}>
      <button
        type="button"
        className="btn-download"
        disabled={desabilitado}
        onClick={handleAlternarMenu}
      >
        <i className="fa-solid fa-download" /> Baixar
      </button>

      {aberto && (
        <div className="download-dropdown" role="menu">
          <div className="download-option-row">
            <span className="download-option-title">Calendário em Excel</span>
            <button
              type="button"
              className="btn-download-mini"
              onClick={handleBaixarCalendario}
            >
              <i className="fa-solid fa-download" /> Baixar
            </button>
          </div>

          <div className="download-divider" />

          <div className="download-option-clube">
            <button
              type="button"
              className="download-option-expand"
              aria-expanded={expandirClube}
              onClick={() => setExpandirClube((prev) => !prev)}
            >
              <span>Solicitação Clube de Promoções</span>
              <i
                className={`fa-solid ${
                  expandirClube ? 'fa-chevron-up' : 'fa-chevron-down'
                } download-arrow-icon`}
              />
            </button>

            {expandirClube && (
              <div className="download-clube-panel">
                <label htmlFor="canal-ref-select" className="download-mes-label">
                  Canal de referência:
                </label>
                <select
                  id="canal-ref-select"
                  className="control-select download-mes-select"
                  value={canalReferenciaId}
                  onChange={(e) => setCanalReferenciaId(e.target.value)}
                >
                  {CANAIS_REFERENCIA_OPCOES.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.label}
                    </option>
                  ))}
                </select>

                <label htmlFor="mes-acao-select" className="download-mes-label">
                  Mês da ação:
                </label>
                <div className="download-clube-controls">
                  <select
                    id="mes-acao-select"
                    className="control-select download-mes-select"
                    value={mesSelecionado}
                    onChange={(e) => setMesSelecionado(Number(e.target.value))}
                  >
                    {MESES.map((m) => (
                      <option key={m.valor} value={m.valor}>
                        {m.nome}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="btn-download-mini"
                    onClick={handleConfirmarSolicitacao}
                  >
                    Gerar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}