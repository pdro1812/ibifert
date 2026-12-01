import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CalculadoraCompletaPage } from '../pages/CalculadoraCompletaPage';

/**
 * Calculadora pública (`/` e `/calculadora-completa`).
 *
 * Visitante (ou admin) usa a calculadora aqui, como sempre. Produtor logado é
 * levado para a mesma calculadora dentro do painel (`/analise-rapida`, ALT-009),
 * onde o cálculo pode ser salvo já vinculado a um talhão.
 *
 * O redirecionamento:
 * - só acontece depois que a sessão foi confirmada (`isLoading` falso): enquanto
 *   isso o visitante já vê a calculadora, sem tela de carregamento;
 * - repassa query, hash e `state` — é pelo `state` que o resultado recuperado
 *   após o login (services/pendencias.ts, destino "/") chega à calculadora;
 * - usa `replace`, para o "voltar" do navegador não cair de novo em `/`.
 */
export function RotaCalculadoraPublica() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (!isLoading && user?.role === 'PRODUTOR') {
    return (
      <Navigate
        to={{ pathname: '/analise-rapida', search: location.search, hash: location.hash }}
        state={location.state}
        replace
      />
    );
  }

  return <CalculadoraCompletaPage />;
}
