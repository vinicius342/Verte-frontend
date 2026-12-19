import { useState } from "react";
import { Plus } from "lucide-react";
import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import Button from "../components/common/Button";
import Carregando from "../components/common/Carregando";
import AddBonificacaoModal from "../components/bonificacao/AddBonificacaoModal";
import BonificacaoList from "../components/bonificacao/BonificacaoList";
import BonificacaoDetailModal from "../components/bonificacao/BonificacaoDetailModal";
import { useAuth } from "../hooks/useAuth";
import { useBonificacoes } from "../hooks/useBonificacoes";

export default function BonificacaoPage() {
  const { ehMotorista, loading: authLoading } = useAuth();
  const { bonificacoes, loading, erro } = useBonificacoes();
  const carregando = authLoading || loading;
  const [menuAberto, setMenuAberto] = useState(false);
  const [adicionando, setAdicionando] = useState(false);
  const [selecionado, setSelecionado] = useState(null);
  const [recemCriado, setRecemCriado] = useState(false);

  return (
    <div className="pagina">
      <Header onAbrirMenu={() => setMenuAberto(true)} />
      <Sidebar aberta={menuAberto} onFechar={() => setMenuAberto(false)} />

      <main className="conteudo">
        <div className="conteudo-topo">
          <h1 className="titulo-secao">Bonificações</h1>
          <span className="contador mono">{bonificacoes.length}</span>
        </div>

        <div data-tour="bonificacoes-lista">
          {carregando ? (
            <Carregando tela />
          ) : (
            <BonificacaoList
              bonificacoes={bonificacoes}
              loading={loading}
              erro={erro}
              onSelecionar={setSelecionado}
            />
          )}
        </div>
      </main>

      {!ehMotorista && (
        <Button
          className="botao-adicionar-fixo"
          data-tour="nova-bonificacao"
          aria-label="Nova bonificação"
          onClick={() => setAdicionando(true)}
        >
          <Plus aria-hidden="true" size={22} strokeWidth={2.4} />
          <span>Nova bonificação</span>
        </Button>
      )}

      <AddBonificacaoModal
        aberto={adicionando}
        onFechar={() => setAdicionando(false)}
        onSalvo={(dados) => {
          setAdicionando(false);
          setSelecionado(dados);
          setRecemCriado(true);
        }}
      />
      <BonificacaoDetailModal
        bonificacao={selecionado}
        recemCriado={recemCriado}
        onFechar={() => {
          setSelecionado(null);
          setRecemCriado(false);
        }}
      />
    </div>
  );
}
