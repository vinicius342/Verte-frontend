import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import Button from "../common/Button";
import BonificacaoForm from "./BonificacaoForm";
import { atualizarBonificacao, excluirBonificacao } from "../../services/bonificacaoService";
import { useAuth } from "../../hooks/useAuth";
import { formatarMoeda, textoBonificacao } from "../../utils/bonificacao";

export default function BonificacaoDetailModal({ bonificacao, onFechar, recemCriado = false }) {
  const { revendedoraId } = useAuth();
  const [atual, setAtual] = useState(bonificacao);
  const [editando, setEditando] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [erroGeral, setErroGeral] = useState(null);

  useEffect(() => {
    setAtual(bonificacao);
    setEditando(false);
    setErroGeral(null);
    setCopiado(false);
  }, [bonificacao]);

  useEffect(() => {
    if (!recemCriado) return;
    setCopiado(false);
  }, [recemCriado]);

  if (!bonificacao || !atual) return null;

  const texto = textoBonificacao(atual);
  const cliente = [atual.codPdv, atual.razaoSocial].filter(Boolean).join(" - ") || "—";

  async function salvar(dados) {
    setErroGeral(null);
    const normalizado = await atualizarBonificacao(revendedoraId, atual.id, dados);
    setAtual((anterior) => ({ ...anterior, ...normalizado }));
    setEditando(false);
  }

  async function excluir() {
    const confirmou = window.confirm("Deseja excluir esta bonificação?");
    if (!confirmou) return;

    try {
      setProcessando(true);
      setErroGeral(null);
      await excluirBonificacao(revendedoraId, atual.id);
      onFechar();
    } catch (erro) {
      console.error("Falha ao excluir bonificação:", erro);
      setErroGeral(erro?.message ?? "Não foi possível excluir a bonificação.");
    } finally {
      setProcessando(false);
    }
  }

  async function compartilhar() {
    // Folha de compartilhamento do aparelho; sem suporte, abre o WhatsApp com o texto.
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Bonificação", text: texto });
        return;
      } catch (erro) {
        if (erro?.name === "AbortError") return;
        console.error("Falha ao compartilhar:", erro);
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch (erro) {
      console.error("Falha ao copiar:", erro);
      window.alert("Não foi possível copiar.");
    }
  }

  return (
    <Modal
      aberto={Boolean(bonificacao)}
      titulo={editando ? "Editar bonificação" : "Bonificação"}
      onFechar={onFechar}
    >
      {editando ? (
        <BonificacaoForm
          bonificacaoExistente={atual}
          onSalvar={salvar}
          onCancelar={() => setEditando(false)}
          onFecharFormulario={onFechar}
        />
      ) : (
        <div className="detalhe">
          <dl className="detalhe-lista">
            <div className="detalhe-item">
              <dt>Número do pedido</dt>
              <dd className="mono">{atual.numeroPedido || "—"}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Cliente</dt>
              <dd>{cliente}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Cód. produto</dt>
              <dd className="mono">{atual.codProduto || "—"}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Nome produto</dt>
              <dd>{atual.nomeProduto || "—"}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Qtd. venda</dt>
              <dd className="mono">{atual.qtdVenda ?? "—"}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Qtd. bonificação</dt>
              <dd className="mono">{atual.qtdBonificacao ?? "—"}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Preço</dt>
              <dd className="mono">{formatarMoeda(atual.preco)}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Tabela</dt>
              <dd className="mono">{atual.tabela || "—"}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Vlr. desconto</dt>
              <dd className="mono">{formatarMoeda(atual.vlrDesconto)}</dd>
            </div>
            <div className="detalhe-item">
              <dt>PM</dt>
              <dd className="mono">{formatarMoeda(atual.pm)}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Preço final</dt>
              <dd className="mono">{formatarMoeda(atual.precoFinal)}</dd>
            </div>
            <div className="detalhe-item">
              <dt>Motivo do pagamento</dt>
              <dd>
                {atual.motivoPagamento || "—"}
                {atual.detalheMotivo ? (
                  <>
                    <br />
                    {atual.detalheMotivo}
                  </>
                ) : null}
              </dd>
            </div>
          </dl>

          {erroGeral ? <p className="estado-erro">{erroGeral}</p> : null}

          <div className="formulario-acoes comodato-acoes-modal">
            <Button variant="ghost" onClick={copiar}>
              {copiado ? "Copiado!" : "Copiar"}
            </Button>
            <Button onClick={compartilhar}>Compartilhar</Button>
            <Button variant="secondary" onClick={() => setEditando(true)} disabled={processando}>
              Editar
            </Button>
            <Button variant="danger" onClick={excluir} disabled={processando}>
              {processando ? "Excluindo…" : "Excluir"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
