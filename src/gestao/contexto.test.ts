import { expect, test } from 'vitest';
import { periodo, situacaoDoEvento } from './contexto';

const dia = (diaInicial: string, horaInicial: string, diaFinal: string, horaFinal: string) => ({ id: diaInicial, diaInicial, horaInicial, diaFinal, horaFinal });
const dias = [dia('2026-12-20', '18:00', '2026-12-21', '02:00'), dia('2026-12-22', '12:00', '2026-12-22', '23:00')];

test('situação do evento sai dos dias, inclusive virando a meia-noite', () => {
  const em = (data: string, hora: string) => situacaoDoEvento(dias, { data, hora }).texto;
  expect(em('2026-12-10', '10:00')).toBe('Abre em 10 dias');
  expect(em('2026-12-19', '23:00')).toBe('Abre amanhã');
  expect(em('2026-12-20', '10:00')).toBe('Abre hoje às 18:00');
  expect(em('2026-12-21', '01:30')).toBe('Acontecendo agora');
  expect(em('2026-12-21', '02:00')).toBe('Abre amanhã');
  expect(em('2026-12-22', '23:00')).toBe('Encerrado');
  expect(situacaoDoEvento([]).texto).toBe('Sem dias programados');
  expect(periodo(dias)).toBe('20/12 a 22/12');
});
