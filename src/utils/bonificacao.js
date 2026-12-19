// Leitura, formatação e texto da bonificação.
// Padrão brasileiro: ponto separa milhar e vírgula separa decimal ("1.234,56").
// Qualquer outro formato ("34.50", "1.5", "1e3") é recusado em vez de adivinhado.
const NUMERO_BR = /^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/;

export function parseNumero(valor) {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : NaN;
  const texto = String(valor ?? "").trim();
  if (!NUMERO_BR.test(texto)) return NaN;
  const numero = Number(texto.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(numero) ? numero : NaN;
}

export function formatarDecimal(valor, { casas = 2, vazio = "—" } = {}) {
  const numero = typeof valor === "number" ? valor : parseNumero(valor);
  if (!Number.isFinite(numero)) return vazio;
  return numero.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

export function formatarMoeda(valor, opcoes) {
  const texto = formatarDecimal(valor, opcoes);
  return texto === (opcoes?.vazio ?? "—") ? texto : `R$ ${texto}`;
}

export function textoBonificacao(b) {
  const cliente = [b.codPdv, b.razaoSocial].filter(Boolean).join(" - ");

  return [
    "*INCLUSÃO DE BONIFICAÇÃO*",
    "",
    `Número do Pedido: ${b.numeroPedido ?? ""}`,
    `Cliente: ${cliente}`,
    "",
    `Cód. Produto: ${b.codProduto ?? ""}`,
    `Nome Produto: ${b.nomeProduto ?? ""}`,
    `QTD Venda: ${b.qtdVenda ?? ""}`,
    `QTD Bonificação: ${b.qtdBonificacao ?? ""}`,
    `Preço: ${formatarDecimal(b.preco)}`,
    `Tabela: ${b.tabela ?? ""}`,
    `Vlr Desconto: ${formatarDecimal(b.vlrDesconto)}`,
    `PM: ${formatarDecimal(b.pm)}`,
    `Preço Final: ${formatarDecimal(b.precoFinal)}`,
    "",
    "MOTIVO DO PAGAMENTO",
    b.motivoPagamento ?? "",
    b.detalheMotivo ?? "",
  ].join("\n");
}
