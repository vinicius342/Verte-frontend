import Modal from "../common/Modal";
import BonificacaoForm from "./BonificacaoForm";
import { useAuth } from "../../hooks/useAuth";
import { criarBonificacao } from "../../services/bonificacaoService";

export default function AddBonificacaoModal({ aberto, onFechar, onSalvo }) {
  const { revendedoraId } = useAuth();

  async function salvar(dados) {
    const salvo = await criarBonificacao(revendedoraId, dados);
    onSalvo(salvo);
  }

  return (
    <Modal aberto={aberto} titulo="Nova bonificação" onFechar={onFechar}>
      {aberto ? (
        <BonificacaoForm
          onSalvar={salvar}
          onCancelar={onFechar}
          onFecharFormulario={onFechar}
        />
      ) : null}
    </Modal>
  );
}
