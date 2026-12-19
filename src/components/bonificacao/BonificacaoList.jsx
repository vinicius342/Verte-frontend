import Carregando from "../common/Carregando";
import BonificacaoRow from "./BonificacaoRow";

export default function BonificacaoList({ bonificacoes, loading, erro, onSelecionar }) {
  if (loading) {
    return <Carregando />;
  }
  if (erro) {
    return <p className="estado-erro">{erro}</p>;
  }
  if (!bonificacoes.length) {
    return <p className="estado-vazio">Nenhuma bonificação encontrada.</p>;
  }

  return (
    <ul className="lista-clientes">
      {bonificacoes.map((bonificacao) => (
        <BonificacaoRow
          key={bonificacao.id}
          bonificacao={bonificacao}
          onSelecionar={onSelecionar}
        />
      ))}
    </ul>
  );
}
