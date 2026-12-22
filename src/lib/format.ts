const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dec = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtBRL = (v: number) => brl.format(v === 0 ? 0 : v);
export const fmtDecimal = (v: number) => dec.format(v);
export const fmtSinal = (v: number) => (v > 0 ? '+' : '') + fmtBRL(v);

/** "2026-11-23" vira "23/11/2026". Sem Date: evita virar o dia pelo fuso. */
export function fmtData(iso: string) {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : iso;
}
export const fmtDiaMes = (iso: string) => fmtData(iso).slice(0, 5);
export const fmtHora = (h: string) => h.slice(0, 5);

/** Digitação de centavos: "1234" vira "12,34". */
export function mascaraDinheiro(texto: string) {
  const n = texto.replace(/\D/g, '').slice(0, 11);
  return n ? dec.format(Number(n) / 100) : '';
}
export function lerDinheiro(texto: string): number {
  const n = texto.replace(/\D/g, '');
  return n ? Number(n) / 100 : 0;
}

export const soDigitos = (t: string) => t.replace(/\D/g, '');

export function mascaraCpf(t: string) {
  return soDigitos(t)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}
export function mascaraCnpj(t: string) {
  return soDigitos(t)
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}
export const mascaraDocumento = (t: string) => (soDigitos(t).length > 11 ? mascaraCnpj(t) : mascaraCpf(t));
export function mascaraFone(t: string) {
  return soDigitos(t)
    .slice(0, 11)
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d)(\d{4})$/, '$1-$2');
}
export const mascaraCep = (t: string) => soDigitos(t).slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');

export function cpfValido(t: string) {
  const c = soDigitos(t);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const digito = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i);
    return ((s * 10) % 11) % 10;
  };
  return digito(9) === Number(c[9]) && digito(10) === Number(c[10]);
}

export function agora() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return {
    data: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    hora: `${p(d.getHours())}:${p(d.getMinutes())}`,
  };
}
