import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "./Button";
import Carregando from "./Carregando";
import Modal from "./Modal";
import { buscarLinkCatalogo } from "../../services/perfilService";
import { linkCatalogoSeguro, validarLinkCatalogo } from "../../utils/linkCatalogo";

export default function CatalogoModal({ aberto, onFechar, revendedoraId }) {
  const navigate = useNavigate();
  const [estado, setEstado] = useState({ tipo: "carregando", link: null });
  const [tentativa, setTentativa] = useState(0);
  const [copiado, setCopiado] = useState(false);

  // Busca de novo a cada abertura (sem cache), para refletir o que foi salvo no perfil.
  useEffect(() => {
    if (!aberto) return undefined;
    let ativo = true;
    setEstado({ tipo: "carregando", link: null });
    setCopiado(false);

    if (!revendedoraId) {
      setEstado({ tipo: "erro", link: null });
      return () => {
        ativo = false;
      };
    }

    buscarLinkCatalogo(revendedoraId)
      .then((link) => {
        if (!ativo) return;
        setEstado({
          tipo: linkCatalogoSeguro(link) ? "com-link" : "sem-link",
          link: link ?? null,
        });
      })
      .catch((erro) => {
        console.error("Erro ao carregar link do catálogo:", erro);
        if (ativo) setEstado({ tipo: "erro", link: null });
      });

    return () => {
      ativo = false;
    };
  }, [aberto, revendedoraId, tentativa]);

  useEffect(() => {
    if (!copiado) return undefined;
    const temporizador = setTimeout(() => setCopiado(false), 2000);
    return () => clearTimeout(temporizador);
  }, [copiado]);

  const link = estado.tipo === "com-link" ? validarLinkCatalogo(estado.link).link : null;
  const podeAbrir = Boolean(link) && linkCatalogoSeguro(link);
  const semLink = estado.tipo === "sem-link" || (estado.tipo === "com-link" && !podeAbrir);
  const titulo = semLink ? "Cadastre o link do catálogo" : "Catálogo";

  async function copiar() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
    } catch (erro) {
      console.error("Falha ao copiar:", erro);
      window.alert("Não foi possível copiar.");
    }
  }

  function confirmar() {
    onFechar();
    navigate("/perfil");
  }

  return (
    <Modal aberto={aberto} titulo={titulo} onFechar={onFechar}>
      {estado.tipo === "carregando" ? <Carregando /> : null}

      {estado.tipo === "erro" ? (
        <>
          <p className="estado-erro">Não foi possível carregar o link do catálogo.</p>
          <div className="catalogo-acoes">
            <Button onClick={() => setTentativa((atual) => atual + 1)}>Tentar de novo</Button>
          </div>
        </>
      ) : null}

      {semLink ? (
        <>
          <p>Você ainda não adicionou o link do seu catálogo. Adicione na sua tela de perfil.</p>
          <div className="catalogo-acoes">
            <Button onClick={confirmar}>Confirmar</Button>
          </div>
        </>
      ) : null}

      {podeAbrir ? (
        <>
          <p className="catalogo-descricao">Seu catálogo está pronto para compartilhar.</p>
          <p className="catalogo-link mono">{link}</p>
          <div className="catalogo-acoes">
            <Button onClick={copiar}>{copiado ? "Copiado!" : "Copiar link"}</Button>
            <a className="btn btn-primary" href={link} target="_blank" rel="noopener noreferrer">
              Abrir link
            </a>
          </div>
        </>
      ) : null}
    </Modal>
  );
}
