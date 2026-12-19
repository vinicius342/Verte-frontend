import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../common/Button";
import Carregando from "../common/Carregando";
import ClienteAutocomplete from "../common/ClienteAutocomplete";
import { useAuth } from "../../hooks/useAuth";
import { listarClientes } from "../../services/clientService";
import {
  calcularPrecoFinal,
  calcularVlrDesconto,
  formatarDecimal,
  parseNumero,
} from "../../utils/bonificacao";

const MOTIVO_PADRAO = "AÇÃO COMERCIAL";
const DETALHE_MOTIVO_PADRAO = "Ação Comercial - Liberada SV";

function numeroParaInput(valor) {
  if (valor == null || valor === "") return "";
  const numero = typeof valor === "number" ? valor : parseNumero(valor);
  if (!Number.isFinite(numero)) return String(valor);
  return numero.toFixed(2).replace(".", ",");
}

function dadosIniciais(bonificacaoExistente) {
  if (!bonificacaoExistente) {
    return {
      numeroPedido: "",
      clienteId: "",
      codPdv: "",
      razaoSocial: "",
      codProduto: "",
      nomeProduto: "",
      qtdVenda: "",
      qtdBonificacao: "",
      preco: "",
      tabela: "",
      pm: "",
      motivoPagamento: MOTIVO_PADRAO,
      detalheMotivo: DETALHE_MOTIVO_PADRAO,
    };
  }

  const b = bonificacaoExistente;
  return {
    numeroPedido: b.numeroPedido != null ? String(b.numeroPedido) : "",
    clienteId: b.clienteId ?? "",
    codPdv: b.codPdv ?? "",
    razaoSocial: b.razaoSocial ?? "",
    codProduto: b.codProduto ?? "",
    nomeProduto: b.nomeProduto ?? "",
    qtdVenda: b.qtdVenda != null ? String(b.qtdVenda) : "",
    qtdBonificacao: b.qtdBonificacao != null ? String(b.qtdBonificacao) : "",
    preco: numeroParaInput(b.preco),
    tabela: b.tabela ?? "",
    pm: b.pm != null ? numeroParaInput(b.pm) : numeroParaInput(b.preco),
    motivoPagamento: b.motivoPagamento || MOTIVO_PADRAO,
    detalheMotivo: b.detalheMotivo || DETALHE_MOTIVO_PADRAO,
  };
}

export default function BonificacaoForm({
  onSalvar,
  onCancelar,
  onFecharFormulario,
  bonificacaoExistente,
}) {
  const navigate = useNavigate();
  const { revendedoraId } = useAuth();
  const [dados, setDados] = useState(() => dadosIniciais(bonificacaoExistente));
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [erroClienteNaoCadastrado, setErroClienteNaoCadastrado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const pmEditadoRef = useRef(false);

  useEffect(() => {
    setDados(dadosIniciais(bonificacaoExistente));
    setErros({});
    setErroGeral(null);
    setErroClienteNaoCadastrado("");
    const b = bonificacaoExistente;
    pmEditadoRef.current = Boolean(b && b.pm != null && Number(b.pm) !== Number(b.preco));
  }, [bonificacaoExistente]);

  useEffect(() => {
    let ativo = true;
    setCarregandoDados(true);

    listarClientes(revendedoraId)
      .then((lista) => {
        if (ativo) setClientes(lista ?? []);
      })
      .catch((erro) => {
        console.error("Falha ao carregar clientes:", erro);
        if (ativo) setClientes([]);
      })
      .finally(() => {
        if (ativo) setCarregandoDados(false);
      });

    return () => {
      ativo = false;
    };
  }, [revendedoraId]);

  const clienteSelecionado = useMemo(
    () => clientes.find((cliente) => cliente.id === dados.clienteId) ?? null,
    [clientes, dados.clienteId],
  );

  const qtdVendaNum = parseNumero(dados.qtdVenda);
  const qtdBonificacaoNum = parseNumero(dados.qtdBonificacao);
  const precoNum = parseNumero(dados.preco);
  const pmNum = parseNumero(dados.pm);
  const vlrDesconto = calcularVlrDesconto(qtdBonificacaoNum, precoNum);
  const precoFinal = calcularPrecoFinal(qtdVendaNum, qtdBonificacaoNum, precoNum);

  function alterar(campo) {
    return (e) => {
      const valor = e.target.value;
      setDados((atual) => ({ ...atual, [campo]: valor }));
      setErros((atual) => ({ ...atual, [campo]: undefined }));
    };
  }

  function alterarPreco(e) {
    const valor = e.target.value;
    setDados((atual) => ({
      ...atual,
      preco: valor,
      ...(pmEditadoRef.current ? {} : { pm: valor }),
    }));
    setErros((atual) => ({ ...atual, preco: undefined }));
  }

  function alterarPm(e) {
    pmEditadoRef.current = true;
    const valor = e.target.value;
    setDados((atual) => ({ ...atual, pm: valor }));
    setErros((atual) => ({ ...atual, pm: undefined }));
  }

  function alterarCliente(valor) {
    setDados((atual) => {
      const limpandoSelecao = Boolean(atual.clienteId) && valor !== atual.razaoSocial;
      return {
        ...atual,
        razaoSocial: valor,
        ...(limpandoSelecao ? { clienteId: "", codPdv: "" } : {}),
      };
    });
    setErroClienteNaoCadastrado("");
  }

  function selecionarCliente(cliente) {
    setDados((atual) => ({
      ...atual,
      clienteId: cliente.id,
      codPdv: cliente.codPdv ?? "",
      razaoSocial: cliente.nomeCliente ?? "",
    }));
    setErroClienteNaoCadastrado("");
  }

  function irParaCliente(estado) {
    const fechar = onFecharFormulario ?? onCancelar;
    fechar?.();
    navigate("/", { replace: true, state: estado });
  }

  async function enviar(e) {
    e.preventDefault();
    const novosErros = {};

    if (!dados.numeroPedido?.trim()) novosErros.numeroPedido = "Informe o número do pedido.";

    if (!dados.clienteId || !clienteSelecionado) {
      setErroClienteNaoCadastrado("Cliente não cadastrado. Cadastre o cliente para continuar.");
      setErros(novosErros);
      return;
    }

    if (!dados.codProduto?.trim()) novosErros.codProduto = "Informe o código do produto.";
    if (!dados.nomeProduto?.trim()) novosErros.nomeProduto = "Informe o nome do produto.";

    if (!Number.isInteger(qtdVendaNum) || qtdVendaNum <= 0) {
      novosErros.qtdVenda = "Informe uma quantidade vendida válida.";
    }
    if (!Number.isInteger(qtdBonificacaoNum) || qtdBonificacaoNum <= 0) {
      novosErros.qtdBonificacao = "Informe uma quantidade de bonificação válida.";
    }
    if (!Number.isFinite(precoNum) || precoNum <= 0) {
      novosErros.preco = "Preço inválido. Use vírgula nos centavos (ex.: 34,50).";
    }
    if (dados.pm?.trim() && (!Number.isFinite(pmNum) || pmNum < 0)) {
      novosErros.pm = "PM inválido. Use vírgula nos centavos (ex.: 34,50).";
    }
    if (!dados.tabela?.trim()) novosErros.tabela = "Informe a tabela.";
    if (!dados.motivoPagamento?.trim()) novosErros.motivoPagamento = "Informe o motivo do pagamento.";

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setEnviando(true);
    setErroGeral(null);
    try {
      await onSalvar({
        numeroPedido: dados.numeroPedido.trim(),
        clienteId: dados.clienteId,
        codPdv: (clienteSelecionado.codPdv ?? dados.codPdv ?? "").trim(),
        razaoSocial: dados.razaoSocial || clienteSelecionado.nomeCliente || "",
        codProduto: dados.codProduto.trim(),
        nomeProduto: dados.nomeProduto.trim(),
        qtdVenda: qtdVendaNum,
        qtdBonificacao: qtdBonificacaoNum,
        preco: precoNum,
        tabela: dados.tabela.trim(),
        pm: Number.isFinite(pmNum) ? pmNum : precoNum,
        motivoPagamento: dados.motivoPagamento.trim(),
        detalheMotivo: dados.detalheMotivo?.trim() || DETALHE_MOTIVO_PADRAO,
      });
    } catch (erro) {
      setErroGeral(erro?.message ?? "Não foi possível salvar.");
    } finally {
      setEnviando(false);
    }
  }

  if (carregandoDados) {
    return <Carregando escala={0.6} />;
  }

  const clienteIncompleto = Boolean(clienteSelecionado) && !clienteSelecionado.codPdv?.trim();

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <label className="campo">
        <span className="campo-rotulo">Número do pedido *</span>
        <input
          className="campo-input mono"
          value={dados.numeroPedido}
          onChange={alterar("numeroPedido")}
          inputMode="numeric"
          placeholder="Ex. 65"
        />
        {erros.numeroPedido ? <span className="campo-erro">{erros.numeroPedido}</span> : null}
      </label>

      <ClienteAutocomplete
        valor={dados.razaoSocial}
        clienteId={dados.clienteId}
        clientes={clientes}
        loading={carregandoDados}
        onDigitar={alterarCliente}
        onSelecionar={selecionarCliente}
        camposObrigatorios={["codPdv"]}
        onIrParaCliente={irParaCliente}
        erro={erroClienteNaoCadastrado}
      />

      <label className="campo">
        <span className="campo-rotulo">Cód. cliente</span>
        <input className="campo-input mono" value={dados.codPdv} readOnly />
      </label>

      <label className="campo">
        <span className="campo-rotulo">Cód. produto *</span>
        <input
          className="campo-input mono"
          value={dados.codProduto}
          onChange={alterar("codProduto")}
          placeholder="Ex. 5002"
        />
        {erros.codProduto ? <span className="campo-erro">{erros.codProduto}</span> : null}
      </label>

      <label className="campo">
        <span className="campo-rotulo">Nome produto *</span>
        <input
          className="campo-input"
          value={dados.nomeProduto}
          onChange={alterar("nomeProduto")}
          placeholder="Ex. IMPÉRIO PILSEN 350ML"
        />
        {erros.nomeProduto ? <span className="campo-erro">{erros.nomeProduto}</span> : null}
      </label>

      <div className="campo-linha">
        <label className="campo">
          <span className="campo-rotulo">Qtd. venda *</span>
          <input
            className="campo-input mono"
            value={dados.qtdVenda}
            onChange={alterar("qtdVenda")}
            inputMode="numeric"
            placeholder="0"
          />
          {erros.qtdVenda ? <span className="campo-erro">{erros.qtdVenda}</span> : null}
        </label>
        <label className="campo">
          <span className="campo-rotulo">Qtd. bonificação *</span>
          <input
            className="campo-input mono"
            value={dados.qtdBonificacao}
            onChange={alterar("qtdBonificacao")}
            inputMode="numeric"
            placeholder="0"
          />
          {erros.qtdBonificacao ? <span className="campo-erro">{erros.qtdBonificacao}</span> : null}
        </label>
      </div>

      <div className="campo-linha">
        <label className="campo">
          <span className="campo-rotulo">Preço *</span>
          <input
            className="campo-input mono"
            value={dados.preco}
            onChange={alterarPreco}
            inputMode="decimal"
            placeholder="0,00"
          />
          {erros.preco ? <span className="campo-erro">{erros.preco}</span> : null}
        </label>
        <label className="campo">
          <span className="campo-rotulo">Tabela *</span>
          <input
            className="campo-input mono"
            value={dados.tabela}
            onChange={alterar("tabela")}
            placeholder="Ex. 2"
          />
          {erros.tabela ? <span className="campo-erro">{erros.tabela}</span> : null}
        </label>
      </div>

      <div className="campo-linha">
        <label className="campo">
          <span className="campo-rotulo">Vlr. desconto</span>
          <input
            className="campo-input mono"
            value={Number.isFinite(vlrDesconto) ? formatarDecimal(vlrDesconto) : ""}
            readOnly
            placeholder="0,00"
            title="Calculado automaticamente: Qtd. bonificação × Preço"
          />
        </label>
        <label className="campo">
          <span className="campo-rotulo">PM *</span>
          <input
            className="campo-input mono"
            value={dados.pm}
            onChange={alterarPm}
            inputMode="decimal"
            placeholder="0,00"
            title="Preenchido com o Preço; pode ser ajustado"
          />
          {erros.pm ? <span className="campo-erro">{erros.pm}</span> : null}
        </label>
      </div>

      <label className="campo">
        <span className="campo-rotulo">Preço final</span>
        <input
          className="campo-input mono"
          value={Number.isFinite(precoFinal) ? formatarDecimal(precoFinal) : ""}
          readOnly
          placeholder="0,00"
          title="Calculado automaticamente pelo preço e pelas quantidades"
        />
      </label>

      <div className="campo-linha">
        <label className="campo">
          <span className="campo-rotulo">Motivo do pagamento *</span>
          <input
            className="campo-input"
            value={dados.motivoPagamento}
            onChange={alterar("motivoPagamento")}
            placeholder="AÇÃO COMERCIAL"
          />
          {erros.motivoPagamento ? <span className="campo-erro">{erros.motivoPagamento}</span> : null}
        </label>
        <label className="campo">
          <span className="campo-rotulo">Detalhe do motivo</span>
          <input
            className="campo-input"
            value={dados.detalheMotivo}
            onChange={alterar("detalheMotivo")}
            placeholder={DETALHE_MOTIVO_PADRAO}
          />
        </label>
      </div>

      {clienteIncompleto ? (
        <p className="campo-erro">Este cliente está sem Cód PDV. Atualize o cadastro para continuar.</p>
      ) : null}
      {erroGeral ? <p className="estado-erro">{erroGeral}</p> : null}

      <div className="formulario-acoes">
        <Button variant="ghost" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={enviando || clienteIncompleto}>
          {enviando ? "Salvando…" : "Salvar"}
        </Button>
      </div>
    </form>
  );
}
