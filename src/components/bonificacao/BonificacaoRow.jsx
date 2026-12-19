import { formatDate } from "../../utils/formatDate";
import { formatarDecimal } from "../../utils/bonificacao";

export default function BonificacaoRow({ bonificacao, onSelecionar }) {
  const b = bonificacao;
  const dataHora = b.createdAt ? formatDate(b.createdAt) : null;
  const cliente = [b.codPdv, b.razaoSocial].filter(Boolean).join(" - ") || "Sem cliente";
  const subtitulo = [
    b.numeroPedido ? `Pedido ${b.numeroPedido}` : null,
    b.nomeProduto || null,
    b.precoFinal != null ? `Final ${formatarDecimal(b.precoFinal)}` : null,
    dataHora,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="linha-cliente">
      <button type="button" className="linha-botao" onClick={() => onSelecionar(b)}>
        <span className="linha-pino" aria-hidden>
          🎁
        </span>
        <span className="linha-texto">
          <span className="linha-nome">{cliente}</span>
          {subtitulo ? <span className="linha-comercio">{subtitulo}</span> : null}
        </span>
        <span className="linha-seta" aria-hidden>
          →
        </span>
      </button>
    </li>
  );
}
