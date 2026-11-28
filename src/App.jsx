import { useEffect, useMemo, useState, useCallback } from 'react';
import { CANAIS, CSV_PATHS } from './config/calendarioConfig';
import { carregarCSVComFallback } from './utils/csv';
import { calcularDadosCanal } from './engine/calendarioEngine';
import { exportarCalendarioPorUF } from './utils/exportarCalendarioUF';
import { exportarSolicitacaoClube } from './utils/exportarSolicitacaoClube';
import FiltrosCalendario from './components/FiltrosCalendario';
import TabelaCanal from './components/TabelaCanal';
import BotaoDownload from './components/BotaoDownload';

export default function App() {
  const [bases, setBases] = useState({
    unidades: [],
    precosBase: [],
    cardapio: [],
    regras: [],
  });
  const [ufSelecionada, setUfSelecionada] = useState('');
  const [unidadeSelecionada, setUnidadeSelecionada] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [temaEscuro, setTemaEscuro] = useState(() => {
    return localStorage.getItem('calendario_tema_escuro') === 'true';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', temaEscuro ? 'dark' : 'light');
    localStorage.setItem('calendario_tema_escuro', String(temaEscuro));
  }, [temaEscuro]);

  const carregarBases = useCallback(async () => {
    setCarregando(true);
    const [unidades, precosBase, cardapio, regras] = await Promise.all([
      carregarCSVComFallback(CSV_PATHS.unidades),
      carregarCSVComFallback(CSV_PATHS.precosBase),
      carregarCSVComFallback(CSV_PATHS.cardapio),
      carregarCSVComFallback(CSV_PATHS.regras),
    ]);

    setBases({ unidades, precosBase, cardapio, regras });

    if (unidades.length > 0) {
      const primeiraUF = unidades[0].UF || '';
      setUfSelecionada((prev) => prev || primeiraUF);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregarBases();
  }, [carregarBases]);

  const ufsDisponiveis = useMemo(() => {
    return [...new Set(bases.unidades.map((u) => u.UF).filter(Boolean))];
  }, [bases.unidades]);

  const unidadesDaUF = useMemo(() => {
    return bases.unidades.filter((u) => u.UF === ufSelecionada);
  }, [bases.unidades, ufSelecionada]);

  useEffect(() => {
    if (unidadesDaUF.length > 0) {
      const existeNaUF = unidadesDaUF.some((u) => u.Unidade === unidadeSelecionada);
      if (!existeNaUF) {
        setUnidadeSelecionada(unidadesDaUF[0].Unidade);
      }
    } else {
      setUnidadeSelecionada('');
    }
  }, [unidadesDaUF, unidadeSelecionada]);

  const dadosPorCanal = useMemo(() => {
    if (!ufSelecionada || !unidadeSelecionada) return {};

    return CANAIS.reduce((acc, canal) => {
      acc[canal.id] = calcularDadosCanal({
        nomeCanal: canal.nome,
        ufEscolhida: ufSelecionada,
        lojaEscolhida: unidadeSelecionada,
        cardapio: bases.cardapio,
        regrasUnificadas: bases.regras,
        precosBase: bases.precosBase,
      });
      return acc;
    }, {});
  }, [ufSelecionada, unidadeSelecionada, bases]);

  if (carregando) return <p>Carregando calendário promocional...</p>;

  return (
    <>
      <FiltrosCalendario
        ufs={ufsDisponiveis}
        ufSelecionada={ufSelecionada}
        onChangeUF={setUfSelecionada}
        unidades={unidadesDaUF}
        unidadeSelecionada={unidadeSelecionada}
        onChangeUnidade={setUnidadeSelecionada}
        onSync={carregarBases}
        temaEscuro={temaEscuro}
        onToggleTema={() => setTemaEscuro((prev) => !prev)}
      />

      <main>
        <div className="status-bar-container">
          <div className="status-info">
            <span className="status-badge">
              <span id="badge-uf">{ufSelecionada || '--'}</span>Sincronizado
            </span>
            <span>
              Exibindo calendário promocional dinâmico com assortments e regras regionais.
            </span>
          </div>

          <BotaoDownload
            desabilitado={!ufSelecionada || !unidadeSelecionada}
            onExportarCalendarioUF={() =>
              exportarCalendarioPorUF({
                ufSelecionada,
                unidades: bases.unidades,
                cardapio: bases.cardapio,
                regrasUnificadas: bases.regras,
                precosBase: bases.precosBase,
              })
            }
            onGerarSolicitacaoClube={({ mes, canalReferenciaNome }) =>
              exportarSolicitacaoClube({
                ufSelecionada,
                unidadeSelecionada,
                mes,
                canalReferenciaNome,
                cardapio: bases.cardapio,
                regrasUnificadas: bases.regras,
                precosBase: bases.precosBase,
              })
            }
          />
        </div>

        <div
          id="spreadsheet-container"
          className="custom-scrollbar"
          style={{ display: 'flex', overflowX: 'auto', paddingBottom: '10px' }}
        >
          {CANAIS.map((canal) => (
            <TabelaCanal
              key={canal.id}
              canal={canal}
              periodos={dadosPorCanal[canal.id] || []}
            />
          ))}
        </div>
      </main>
    </>
  );
}