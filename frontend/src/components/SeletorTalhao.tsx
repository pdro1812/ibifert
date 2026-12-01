import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getFazendas } from '../services/api';

interface TalhaoOpcao {
  id: string;
  nome: string;
}

interface PropriedadeOpcao {
  id: string;
  nome: string;
  talhoes: TalhaoOpcao[];
}

interface SeletorTalhaoProps {
  /** Talhão escolhido ('' = nenhum: a análise é salva sem talhão). */
  talhaoId: string;
  onChange: (talhaoId: string) => void;
}

/**
 * "Vincular a um talhão" da Análise Rápida (ALT-009): propriedade → talhão.
 * Opcional; vale para tudo o que for salvo na tela (calagem e adubação).
 */
export function SeletorTalhao({ talhaoId, onChange }: SeletorTalhaoProps) {
  const [propriedades, setPropriedades] = useState<PropriedadeOpcao[] | null>(null);
  const [erro, setErro] = useState(false);
  const [propriedadeId, setPropriedadeId] = useState('');

  useEffect(() => {
    let ativo = true;
    getFazendas()
      .then((dados: PropriedadeOpcao[]) => {
        if (ativo) setPropriedades(Array.isArray(dados) ? dados : []);
      })
      .catch(() => {
        if (ativo) setErro(true);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const talhoes = propriedades?.find((p) => p.id === propriedadeId)?.talhoes ?? [];

  return (
    <div data-testid="seletor-talhao" className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-stone-600">Vincular a um talhão</span>
        <span className="text-xs font-normal text-stone-400">Opcional</span>
      </div>

      {erro ? (
        <p className="text-xs text-red-600">
          Não foi possível carregar suas propriedades. A análise ainda pode ser salva sem talhão.
        </p>
      ) : propriedades === null ? (
        <p className="text-xs text-stone-400">Carregando propriedades...</p>
      ) : propriedades.length === 0 ? (
        <p className="text-xs text-stone-500">
          Você ainda não tem propriedades.{' '}
          <Link to="/dashboard" className="font-semibold text-green-700 hover:underline">Cadastrar</Link>{' '}
          para vincular as análises a um talhão.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <select
            aria-label="Propriedade"
            value={propriedadeId}
            onChange={(e) => {
              setPropriedadeId(e.target.value);
              onChange('');
            }}
            className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 shadow-sm outline-none focus:border-green-500"
          >
            <option value="">Sem vínculo</option>
            {propriedades.map((p) => (
              <option key={p.id} value={p.id}>{p.nome}</option>
            ))}
          </select>
          <select
            aria-label="Talhão"
            value={talhaoId}
            onChange={(e) => onChange(e.target.value)}
            disabled={!propriedadeId || talhoes.length === 0}
            className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 shadow-sm outline-none focus:border-green-500 disabled:opacity-50"
          >
            <option value="">
              {!propriedadeId ? 'Escolha a propriedade' : talhoes.length === 0 ? 'Nenhum talhão nesta propriedade' : 'Selecione o talhão'}
            </option>
            {talhoes.map((t) => (
              <option key={t.id} value={t.id}>{t.nome}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
