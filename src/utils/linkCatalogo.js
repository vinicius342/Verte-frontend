// Validação de FORMATO do link do catálogo. A lista de domínios permitidos fica
// só no backend (uma única fonte): erros de domínio voltam com o código
// "link-catalogo-invalido" e a mensagem do backend é exibida no campo.

const TAMANHO_MAXIMO = 500;
const ESQUEMA = /^([a-z][a-z0-9+.-]*):/i;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const DOMINIO_LOCAL = /\.(?:local|internal|lan)$/i;

export function validarLinkCatalogo(texto) {
  const bruto = typeof texto === "string" ? texto.trim() : "";

  if (!bruto) return { valido: true, erro: null, link: null };
  if (bruto.length > TAMANHO_MAXIMO) {
    return { valido: false, erro: "O link deve ter no máximo 500 caracteres.", link: null };
  }
  // \s pega espaços (inclusive NBSP e quebras de linha); o resto pega controles e "\".
  if (/[\s\u0000-\u001f\u007f-\u009f\\]/.test(bruto)) {
    return {
      valido: false,
      erro: "O link não pode conter espaços ou caracteres inválidos.",
      link: null,
    };
  }

  // Checa o esquema ANTES de prefixar: "//host", "javascript:", "http:", etc.
  const encontrado = ESQUEMA.exec(bruto);
  if (bruto.startsWith("//") || (encontrado && encontrado[1].toLowerCase() !== "https")) {
    return { valido: false, erro: "Use apenas links seguros (https).", link: null };
  }

  // Alguns punycodes inválidos fazem new URL lançar antes da checagem do hostname.
  const hostBruto = bruto.replace(ESQUEMA, "").replace(/^\/\//, "").split(/[/?#]/)[0].toLowerCase();
  if (hostBruto.split(".").some((rotulo) => rotulo.startsWith("xn--"))) {
    return { valido: false, erro: "Esse domínio não é permitido.", link: null };
  }

  let url;
  try {
    url = new URL(encontrado ? bruto : `https://${bruto}`);
  } catch {
    return { valido: false, erro: "Link inválido.", link: null };
  }

  if (url.protocol !== "https:") {
    return { valido: false, erro: "Use apenas links seguros (https).", link: null };
  }
  if (url.username || url.password) {
    return { valido: false, erro: "Links com usuário ou senha não são permitidos.", link: null };
  }
  if (url.port && url.port !== "443") {
    return { valido: false, erro: "Links com porta não são permitidos.", link: null };
  }

  const hostname = url.hostname.toLowerCase();
  const rotulos = hostname.split(".");
  if (hostname.startsWith("[") || IPV4.test(hostname)) {
    return { valido: false, erro: "Links com IP não são permitidos.", link: null };
  }
  if (hostname === "localhost" || hostname.endsWith(".localhost") || DOMINIO_LOCAL.test(hostname)) {
    return { valido: false, erro: "Links locais não são permitidos.", link: null };
  }
  if (!hostname.includes(".") || rotulos.some((rotulo) => !rotulo)) {
    return { valido: false, erro: "Informe um domínio válido.", link: null };
  }
  // new URL converte domínios internacionais para punycode; barrar os dois casos.
  if (rotulos.some((rotulo) => rotulo.startsWith("xn--"))) {
    return { valido: false, erro: "Esse domínio não é permitido.", link: null };
  }

  return { valido: true, erro: null, link: url.href };
}

export function linkCatalogoSeguro(link) {
  const { valido, link: normalizado } = validarLinkCatalogo(link);
  return valido && Boolean(normalizado);
}
