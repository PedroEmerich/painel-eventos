import { expect, test } from 'vitest';
import { marcas } from './graficos';

test('marcas do eixo são redondas e cobrem o maior valor', () => {
  expect(marcas(4810)).toEqual([0, 2000, 4000, 6000]);
  expect(marcas(1000)).toEqual([0, 250, 500, 750, 1000]);
  expect(marcas(0)).toEqual([0, 1]);
  for (const v of [0.3, 7, 99, 1234, 98765]) expect(marcas(v).at(-1)).toBeGreaterThanOrEqual(v);
});
