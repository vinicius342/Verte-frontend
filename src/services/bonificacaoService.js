import { apiFetch } from "./apiFetch";

export async function criarBonificacao(revendedoraId, dados) {
  return apiFetch("bonificacoes/criar", { method: "POST", body: { revendedoraId, dados } });
}

export async function atualizarBonificacao(revendedoraId, id, dados) {
  return apiFetch("bonificacoes/atualizar", { method: "PUT", body: { revendedoraId, id, dados } });
}

export async function excluirBonificacao(revendedoraId, id) {
  await apiFetch("bonificacoes/excluir", { method: "DELETE", params: { revendedoraId, id } });
}

export async function listarBonificacoes(revendedoraId) {
  return apiFetch("bonificacoes/listar", { params: { revendedoraId } });
}
