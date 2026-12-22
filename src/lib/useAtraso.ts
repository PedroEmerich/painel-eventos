import { useEffect, useState } from 'react';
/** Espera parar de digitar antes de buscar. */
export function useAtraso<T>(v: T, ms = 300) {
  const [a, setA] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setA(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return a;
}
