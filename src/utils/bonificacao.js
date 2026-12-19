// Regras de cálculo da bonificação (espelham o backend).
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

// Vlr Desconto = QTD Bonificação × Preço
export function calcularVlrDesconto(qtdBonificacao, preco) {
  if (!Number.isFinite(qtdBonificacao) || !Number.isFinite(preco)) return NaN;
  return Math.round((preco * qtdBonificacao + Number.EPSILON) * 100) / 100;
}

// Preço Final = Preço × QTD Venda / (QTD Venda + QTD Bonificação), truncado em 2 casas
// (igual ao ERP: 34,50 × 108 / 112 = 33,2678... → 33,26).
export function calcularPrecoFinal(qtdVenda, qtdBonificacao, preco) {
  const total = (Number.isFinite(qtdVenda) ? qtdVenda : 0) + (Number.isFinite(qtdBonificacao) ? qtdBonificacao : 0);
  if (!Number.isFinite(preco) || total <= 0) return NaN;
  const venda = Number.isFinite(qtdVenda) ? qtdVenda : 0;
  return Math.floor((preco * venda / total + 1e-9) * 100) / 100;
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
