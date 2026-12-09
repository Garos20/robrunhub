/** Normaliza texto para buscar sin mayúsculas ni acentos. */
export function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Ordena con los valores desconocidos (null) siempre al final. */
export function compareNullable(a: number | null, b: number | null, desc: boolean) {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return desc ? b - a : a - b;
}
