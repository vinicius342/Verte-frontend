import { useCallback, useEffect, useState } from "react";
import { listarBonificacoes } from "../services/bonificacaoService";
import { escutarAlteracoes } from "../services/apiFetch";
import { useAuth } from "./useAuth";

export function useBonificacoes() {
  const { revendedoraId } = useAuth();
  const [bonificacoes, setBonificacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    if (!revendedoraId) return;
    try {
      setBonificacoes(await listarBonificacoes(revendedoraId));
      setErro(null);
    } catch (e) {
      console.error("Falha ao carregar bonificações:", e);
      setErro(
        e?.code === "permission-denied"
          ? "Você não tem permissão para ver as bonificações."
          : "Não foi possível carregar as bonificações.",
      );
    } finally {
      setLoading(false);
    }
  }, [revendedoraId]);

  useEffect(() => {
    if (!revendedoraId) return;
    setLoading(true);
    carregar();
    const pararAlteracoes = escutarAlteracoes("bonificacoes", carregar);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") carregar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      pararAlteracoes();
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [revendedoraId, carregar]);

  return { bonificacoes, loading, erro, recarregar: carregar };
}
