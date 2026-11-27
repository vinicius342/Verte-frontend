import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Hash, Trash2, Upload, User } from "lucide-react";
import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import SignaturePad from "../components/common/SignaturePad";
import Carregando from "../components/common/Carregando";
import Avatar from "../components/common/Avatar";
import Button from "../components/common/Button";
import { useAuth } from "../hooks/useAuth";
import { useTutorial } from "../contexts/TutorialContext";
import { usePerfil } from "../hooks/usePerfil";
import { useFotoPerfil, atualizarFotoPerfil } from "../hooks/useFotoPerfil";
import {
  salvarPerfil,
  buscarLinkCatalogo,
  salvarFotoPerfil,
  removerFotoPerfil,
} from "../services/perfilService";
import { buscarUsuario, salvarWhatsapp } from "../services/userService";
import { apenasDigitos, celularValido, formatarCelular } from "../utils/whatsapp";
import { validarLinkCatalogo } from "../utils/linkCatalogo";
import "../styles/perfil.css";

const TAMANHO_MAXIMO_FOTO = 10 * 1024 * 1024;

const PAPEIS_COM_TUTORIAL = [
  "vendedor",
  "supervisor",
  "gerente",
  "motorista",
  "auxiliar_motorista",
];

function assinaturaVazia(valor) {
  return !valor || (typeof valor === "string" && valor.trim() === "");
}

function Quadro({ icone: Icone, rotulo, valor, mono = false }) {
  return (
    <div className="perfil-quadro">
      <div className="perfil-quadro-icone">
        <Icone aria-hidden="true" />
      </div>
      <div>
        <p className="perfil-quadro-rotulo">{rotulo}</p>
        <p className={`perfil-quadro-valor ${mono ? "mono" : ""}`}>{valor || "—"}</p>
      </div>
    </div>
  );
}

function IdentidadeCard({ perfil, exigeSupervisor, supervisorEncontrado, supervisorErro, uid }) {
  const fotoUrl = useFotoPerfil();
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  const nome = perfil?.vendedor;
  const codigo = perfil?.vendedorCodigo;

  async function aoEscolher(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) return setErro("Escolha um arquivo de imagem.");
    if (arquivo.size > TAMANHO_MAXIMO_FOTO) return setErro("A imagem deve ter no máximo 10 MB.");

    setErro(null);
    setEnviando(true);
    try {
      const { fotoUrl: nova } = await salvarFotoPerfil(arquivo);
      atualizarFotoPerfil(uid, nova);
    } catch (err) {
      console.error("Erro ao enviar foto:", err);
      setErro(err?.message ?? "Não foi possível enviar a foto.");
    } finally {
      setEnviando(false);
    }
  }

  async function remover() {
    setErro(null);
    setEnviando(true);
    try {
      await removerFotoPerfil();
      atualizarFotoPerfil(uid, null);
    } catch (err) {
      console.error("Erro ao remover foto:", err);
      setErro(err?.message ?? "Não foi possível remover a foto.");
    } finally {
      setEnviando(false);
    }
  }

  const abrirSeletor = () => inputRef.current?.click();

  return (
    <section className="perfil-cartao">
      <div className="perfil-identidade">
        <div className="perfil-avatar-wrap">
          <div className="perfil-avatar">
            <Avatar nome={nome} fotoUrl={fotoUrl} />
          </div>
          <button
            type="button"
            className="perfil-camera"
            aria-label="Alterar foto"
            disabled={enviando}
            onClick={abrirSeletor}
          >
            <Camera aria-hidden="true" />
          </button>
        </div>

        <div className="perfil-identidade-info">
          <h2 className="perfil-nome">{nome || "—"}</h2>
          {codigo ? <p className="perfil-codigo">Código #{codigo}</p> : null}

          <input ref={inputRef} type="file" accept="image/*" hidden onChange={aoEscolher} />
          <div className="perfil-acoes-foto">
            <button
              type="button"
              className="perfil-btn perfil-btn-primario"
              disabled={enviando}
              onClick={abrirSeletor}
            >
              <Upload aria-hidden="true" />
              {enviando ? "Enviando…" : fotoUrl ? "Alterar foto" : "Adicionar foto"}
            </button>
            {fotoUrl && !enviando ? (
              <button type="button" className="perfil-btn perfil-btn-perigo" onClick={remover}>
                <Trash2 aria-hidden="true" />
                Remover
              </button>
            ) : null}
          </div>
          {erro ? <p className="perfil-erro-foto">{erro}</p> : null}
        </div>
      </div>

      <div className="perfil-grade">
        <Quadro icone={User} rotulo="Nome" valor={nome} />
        <Quadro icone={Hash} rotulo="Código" valor={codigo} mono />
        {exigeSupervisor && supervisorEncontrado ? (
          <>
            <Quadro icone={User} rotulo="Supervisor" valor={perfil?.supervisor} />
            <Quadro
              icone={Hash}
              rotulo="Código do supervisor"
              valor={perfil?.supervisorCodigo}
              mono
            />
          </>
        ) : null}
      </div>

      {exigeSupervisor && !supervisorEncontrado ? (
        <p className="perfil-aviso-supervisor">
          {supervisorErro
            ? "Não foi possível carregar os dados do seu supervisor. Tente novamente ou entre em contato com seu gerente ou administrador."
            : "Você ainda não tem um supervisor vinculado. Entre em contato com seu gerente ou administrador para resolver."}
        </p>
      ) : null}
    </section>
  );
}

function WhatsappCartao({ valor, onChange, erro, inputRef, desabilitado }) {
  return (
    <section className="perfil-cartao">
      <div className="perfil-assinatura-topo">
        <h3 className="perfil-titulo-cartao">WhatsApp</h3>
        <p className="perfil-subtitulo">Aparece para todos os colaboradores.</p>
      </div>

      <label className="campo">
        <span className="campo-rotulo">WhatsApp</span>
        <input
          ref={inputRef}
          className="campo-input"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={valor}
          onChange={onChange}
          placeholder="(85) 98888-7777"
          disabled={desabilitado}
          aria-invalid={Boolean(erro)}
        />
        <span className="campo-dica">Este número fica visível para todos os colaboradores.</span>
        {erro ? <span className="campo-erro">{erro}</span> : null}
      </label>
    </section>
  );
}

function CatalogoCartao({ valor, onChange, onBlur, erro, aviso, inputRef, desabilitado }) {
  return (
    <section className="perfil-cartao">
      <div className="perfil-assinatura-topo">
        <h3 className="perfil-titulo-cartao">Catálogo</h3>
        <p className="perfil-subtitulo">Usado pelo botão Catálogo do menu.</p>
      </div>

      <label className="campo">
        <span className="campo-rotulo">Link do catálogo</span>
        <input
          ref={inputRef}
          className="campo-input"
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={valor}
          onChange={onChange}
          onBlur={onBlur}
          placeholder="https://wa.me/c/5585999999999"
          disabled={desabilitado}
          aria-invalid={Boolean(erro)}
        />
        <span className="campo-dica">
          Cole o link do seu catálogo. Só aceitamos links seguros (https) de sites conhecidos.
        </span>
        {aviso ? <span className="perfil-aviso-link">{aviso}</span> : null}
        {erro ? <span className="campo-erro">{erro}</span> : null}
      </label>
    </section>
  );
}

function AjudaTutoriais() {
  const { reiniciarTutoriais } = useAuth();
  const { resetar } = useTutorial();
  const [reiniciando, setReiniciando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState(null);

  async function reiniciar() {
    if (!window.confirm("Deseja rever os tutoriais?")) return;

    setErro(null);
    setSucesso(false);
    setReiniciando(true);
    try {
      await reiniciarTutoriais();
      resetar();
      setSucesso(true);
    } catch (err) {
      console.error("Erro ao reiniciar tutoriais:", err);
      setErro("Não foi possível reiniciar os tutoriais. Tente novamente.");
    } finally {
      setReiniciando(false);
    }
  }

  return (
    <section className="perfil-cartao">
      <div className="perfil-assinatura-topo">
        <h3 className="perfil-titulo-cartao">Ajuda</h3>
        <p className="detalhe-aviso">
          Quer ver o passo a passo de novo? Os tutoriais recomeçam quando você abrir o menu.
        </p>
      </div>

      <div className="perfil-rodape">
        <Button variant="secondary" disabled={reiniciando} onClick={reiniciar}>
          {reiniciando ? "Reiniciando…" : "Rever tutoriais"}
        </Button>
      </div>

      {erro || sucesso ? (
        <div className="perfil-mensagens">
          {erro ? <p className="estado-erro">{erro}</p> : null}
          {sucesso ? (
            <p className="estado-sucesso">Pronto! O tutorial recomeça quando você abrir o menu.</p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function PerfilForm({
  perfil,
  usuario,
  exigeSupervisor,
  supervisorEncontrado,
  supervisorErro,
  uid,
  revendedoraId,
}) {
  const { definirAssinaturaConfigurada, papel } = useAuth();

  const whatsappServidor = formatarCelular(apenasDigitos(usuario?.whatsapp ?? ""));
  const assinaturaServidor = perfil?.assinatura ?? "";

  const [whatsapp, setWhatsapp] = useState(whatsappServidor);
  const [whatsappInicial, setWhatsappInicial] = useState(whatsappServidor);
  const [carregandoWhatsapp, setCarregandoWhatsapp] = useState(
    !usuario || !Object.prototype.hasOwnProperty.call(usuario, "whatsapp"),
  );
  // O link não vem mais do perfil: só a consulta leve traz o valor salvo.
  const [linkCatalogo, setLinkCatalogo] = useState("");
  const [linkCatalogoInicial, setLinkCatalogoInicial] = useState("");
  const [linkCarregado, setLinkCarregado] = useState(false);
  const [erroCarregamentoLink, setErroCarregamentoLink] = useState(false);
  const [assinatura, setAssinatura] = useState(assinaturaServidor);
  const [assinaturaInicial, setAssinaturaInicial] = useState(assinaturaServidor);
  const [errosCampo, setErrosCampo] = useState({});
  const [mensagem, setMensagem] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const whatsappRef = useRef(null);
  const linkRef = useRef(null);
  const assinaturaRef = useRef(null);

  useEffect(() => {
    let ativo = true;

    function aplicar(dados) {
      if (!ativo) return;
      const formatado = formatarCelular(apenasDigitos(dados?.whatsapp ?? ""));
      setWhatsapp(formatado);
      setWhatsappInicial(formatado);
      setCarregandoWhatsapp(false);
    }

    if (!uid) {
      setCarregandoWhatsapp(false);
      return () => {
        ativo = false;
      };
    }

    if (usuario && Object.prototype.hasOwnProperty.call(usuario, "whatsapp")) {
      aplicar(usuario);
      return () => {
        ativo = false;
      };
    }

    buscarUsuario(uid)
      .then(aplicar)
      .catch((e) => {
        console.error("Erro ao carregar WhatsApp:", e);
        if (ativo) setCarregandoWhatsapp(false);
      });

    return () => {
      ativo = false;
    };
  }, [uid, usuario]);

  useEffect(() => {
    let ativo = true;
    setLinkCarregado(false);
    setErroCarregamentoLink(false);

    buscarLinkCatalogo(revendedoraId)
      .then((link) => {
        if (!ativo) return;
        const valor = link ?? "";
        setLinkCatalogo(valor);
        setLinkCatalogoInicial(valor);
        setLinkCarregado(true);
      })
      .catch((e) => {
        console.error("Erro ao carregar link do catálogo:", e);
        if (!ativo) return;
        setLinkCatalogo("");
        setLinkCatalogoInicial("");
        setErroCarregamentoLink(true);
      });

    return () => {
      ativo = false;
    };
  }, [revendedoraId]);

  const digitosWhatsapp = apenasDigitos(whatsapp);
  const assinaturaEfetiva = assinaturaVazia(assinatura) ? assinaturaInicial : assinatura;
  const whatsappMudou = digitosWhatsapp !== apenasDigitos(whatsappInicial);
  // Sem carga bem-sucedida o link é considerado não alterado: nunca se envia "".
  const linkMudou = linkCarregado && linkCatalogo.trim() !== linkCatalogoInicial.trim();
  const assinaturaMudou = assinaturaEfetiva !== assinaturaInicial;
  const camposDesabilitados = salvando || carregandoWhatsapp;
  const linkDesabilitado = camposDesabilitados || !linkCarregado;
  const botaoDesabilitado = camposDesabilitados || !(whatsappMudou || linkMudou || assinaturaMudou);

  function focarPrimeiroErro(proximosErros) {
    const alvo = proximosErros.whatsapp
      ? whatsappRef.current
      : proximosErros.linkCatalogo
        ? linkRef.current
        : proximosErros.assinatura
          ? assinaturaRef.current
          : null;
    if (!alvo) return;
    alvo.scrollIntoView?.({ behavior: "smooth", block: "center" });
    alvo.focus?.({ preventScroll: true });
  }

  function alterarWhatsapp(e) {
    setMensagem(null);
    setErrosCampo((anterior) => ({ ...anterior, whatsapp: null }));
    setWhatsapp(formatarCelular(apenasDigitos(e.target.value)));
  }

  function alterarLink(e) {
    setMensagem(null);
    setErrosCampo((anterior) => ({ ...anterior, linkCatalogo: null }));
    setLinkCatalogo(e.target.value);
  }

  function validarLinkAoSair() {
    const validacao = validarLinkCatalogo(linkCatalogo);
    setErrosCampo((anterior) => ({
      ...anterior,
      linkCatalogo: validacao.valido ? null : validacao.erro,
    }));
  }

  function alterarAssinatura(dataUrl) {
    setMensagem(null);
    setErrosCampo((anterior) => ({ ...anterior, assinatura: null }));
    setAssinatura(dataUrl);
  }

  async function enviar(e) {
    e.preventDefault();
    if (camposDesabilitados) return;

    const digitos = apenasDigitos(whatsapp);
    const validacaoLink = validarLinkCatalogo(linkCatalogo);
    const assinaturaAtual = assinaturaVazia(assinatura) ? assinaturaInicial : assinatura;
    const proximosErros = {};

    if (digitos && !celularValido(digitos)) {
      proximosErros.whatsapp = "Informe um celular válido com DDD.";
    }
    if (!validacaoLink.valido) {
      proximosErros.linkCatalogo = validacaoLink.erro;
    }
    if (assinaturaVazia(assinaturaAtual)) {
      proximosErros.assinatura = "A assinatura é obrigatória.";
    }

    setErrosCampo(proximosErros);
    setMensagem(null);
    if (Object.keys(proximosErros).length) {
      focarPrimeiroErro(proximosErros);
      return;
    }

    const mudaWhatsapp = digitos !== apenasDigitos(whatsappInicial);
    const mudaLink = linkCarregado && linkCatalogo.trim() !== linkCatalogoInicial.trim();
    const mudaAssinatura = assinaturaAtual !== assinaturaInicial;
    if (!mudaWhatsapp && !mudaLink && !mudaAssinatura) {
      setMensagem({ tipo: "aviso", texto: "Nada para salvar." });
      return;
    }

    const dadosPerfil = {};
    if (mudaAssinatura) dadosPerfil.assinatura = assinaturaAtual;
    if (mudaLink) dadosPerfil.linkCatalogo = validacaoLink.link ?? "";

    setSalvando(true);
    const promessas = [];
    if (mudaWhatsapp) promessas.push(salvarWhatsapp(digitos));
    if (Object.keys(dadosPerfil).length) {
      promessas.push(salvarPerfil(revendedoraId, uid, dadosPerfil));
    }

    const resultados = await Promise.allSettled(promessas);
    let indice = 0;
    const salvos = [];
    const falhas = [];
    let erroLinkCatalogo = false;

    if (mudaWhatsapp) {
      const resultado = resultados[indice++];
      if (resultado.status === "fulfilled") {
        const normalizado = formatarCelular(apenasDigitos(resultado.value?.whatsapp ?? digitos));
        setWhatsapp(normalizado);
        setWhatsappInicial(normalizado);
        salvos.push("WhatsApp");
      } else {
        console.error("Erro ao salvar WhatsApp:", resultado.reason);
        falhas.push("WhatsApp");
      }
    }

    if (Object.keys(dadosPerfil).length) {
      const resultado = resultados[indice++];
      const temLink = Object.prototype.hasOwnProperty.call(dadosPerfil, "linkCatalogo");
      const temAssinatura = Object.prototype.hasOwnProperty.call(dadosPerfil, "assinatura");

      if (resultado.status === "fulfilled") {
        if (temLink) {
          const normalizado = resultado.value?.linkCatalogo ?? "";
          setLinkCatalogo(normalizado);
          setLinkCatalogoInicial(normalizado);
          salvos.push("o link do catálogo");
        }
        if (temAssinatura) {
          setAssinaturaInicial(assinaturaAtual);
          definirAssinaturaConfigurada(true);
          salvos.push("a assinatura");
        }
      } else {
        const falha = resultado.reason;
        console.error("Erro ao salvar perfil:", falha);
        const codigo = falha?.code ?? falha?.codigo;
        erroLinkCatalogo = codigo === "link-catalogo-invalido" && temLink;
        if (erroLinkCatalogo) {
          const texto = falha?.message ?? "Link do catálogo inválido.";
          setErrosCampo((anterior) => ({ ...anterior, linkCatalogo: texto }));
        }
        if (temLink) falhas.push("o link do catálogo");
        if (temAssinatura) falhas.push("a assinatura");
      }
    }

    setSalvando(false);

    if (erroLinkCatalogo) {
      linkRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
      linkRef.current?.focus?.({ preventScroll: true });
    }

    if (!falhas.length) {
      setMensagem({ tipo: "sucesso", texto: "Perfil salvo." });
      return;
    }

    const partes = [];
    if (salvos.length) partes.push(`Salvo: ${salvos.join(", ")}.`);
    partes.push(`Não foi possível salvar ${falhas.join(" e ")}.`);
    if (erroLinkCatalogo) partes.push("Confira o link informado.");
    setMensagem({ tipo: "erro", texto: partes.join(" ") });
  }

  return (
    <>
      <form className="perfil-form" onSubmit={enviar} noValidate>
        <IdentidadeCard
          perfil={perfil}
          exigeSupervisor={exigeSupervisor}
          supervisorEncontrado={supervisorEncontrado}
          supervisorErro={supervisorErro}
          uid={uid}
        />

        <WhatsappCartao
          valor={whatsapp}
          onChange={alterarWhatsapp}
          erro={errosCampo.whatsapp}
          inputRef={whatsappRef}
          desabilitado={camposDesabilitados}
        />

        <CatalogoCartao
          valor={linkCatalogo}
          onChange={alterarLink}
          onBlur={validarLinkAoSair}
          erro={errosCampo.linkCatalogo}
          aviso={erroCarregamentoLink ? "Não foi possível carregar o link salvo." : null}
          inputRef={linkRef}
          desabilitado={linkDesabilitado}
        />

        <section className="perfil-cartao" ref={assinaturaRef} tabIndex={-1}>
          <div className="perfil-assinatura-topo">
            <h3 className="perfil-titulo-cartao">Assinatura</h3>
            <p className="perfil-subtitulo">Usada nos seus documentos.</p>
          </div>

          <SignaturePad valor={assinatura} onAlterar={alterarAssinatura} />
          {errosCampo.assinatura ? (
            <p className="campo-erro perfil-erro-assinatura">{errosCampo.assinatura}</p>
          ) : null}
        </section>

        {mensagem ? (
          <div className="perfil-mensagens perfil-mensagens-salvar">
            <p
              className={
                mensagem.tipo === "erro"
                  ? "estado-erro"
                  : mensagem.tipo === "aviso"
                    ? "detalhe-aviso"
                    : "estado-sucesso"
              }
            >
              {mensagem.texto}
            </p>
          </div>
        ) : null}

        <div className="perfil-rodape perfil-rodape-salvar">
          <button
            type="submit"
            className="perfil-btn perfil-btn-primario perfil-btn-salvar"
            disabled={botaoDesabilitado}
          >
            {salvando ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </form>

      {PAPEIS_COM_TUTORIAL.includes(papel) ? <AjudaTutoriais /> : null}
    </>
  );
}

export default function PerfilPage() {
  const {
    usuario: usuarioAuth,
    uid,
    revendedoraId,
    loading: loadingAuth,
    precisaConfigurarAssinatura,
  } = useAuth();
  const {
    perfil,
    usuario: usuarioPerfil,
    supervisor,
    exigeSupervisor,
    supervisorErro,
    loading,
    erro,
  } = usePerfil();
  const [menuAberto, setMenuAberto] = useState(false);

  let conteudo;
  if (loadingAuth || loading) {
    conteudo = <Carregando tela />;
  } else if (!usuarioAuth) {
    conteudo = (
      <p className="estado-vazio">
        Entre com sua conta para acessar seu perfil. <Link to="/login">Fazer login</Link>
      </p>
    );
  } else if (!revendedoraId) {
    conteudo = <p className="estado-erro">Sua conta não está vinculada a uma revendedora.</p>;
  } else if (erro) {
    conteudo = <p className="estado-erro">{erro}</p>;
  } else {
    conteudo = (
      <PerfilForm
        perfil={perfil}
        usuario={usuarioPerfil}
        exigeSupervisor={exigeSupervisor}
        supervisorEncontrado={Boolean(supervisor)}
        supervisorErro={supervisorErro}
        uid={uid}
        revendedoraId={revendedoraId}
      />
    );
  }

  return (
    <div className="pagina perfil-pagina">
      <Header onAbrirMenu={() => setMenuAberto(true)} />
      <Sidebar aberta={menuAberto} onFechar={() => setMenuAberto(false)} />
      <main className="conteudo perfil-main">
        <div className="conteudo-topo">
          <h1 className="titulo-secao">Meu perfil</h1>
        </div>
        {precisaConfigurarAssinatura ? (
          <p className="perfil-aviso-supervisor">Cadastre sua assinatura para liberar o sistema.</p>
        ) : null}
        {conteudo}
      </main>
    </div>
  );
}
