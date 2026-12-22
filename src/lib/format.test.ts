import { describe, expect, it } from 'vitest';
import { cpfValido, fmtData, lerDinheiro, mascaraCnpj, mascaraCpf, mascaraDinheiro, mascaraFone } from './format';

describe('dinheiro', () => {
  it('digita em centavos e lê de volta', () => {
    expect(mascaraDinheiro('123456')).toBe('1.234,56');
    expect(lerDinheiro('1.234,56')).toBe(1234.56);
    expect(mascaraDinheiro('5')).toBe('0,05');
    expect(mascaraDinheiro('')).toBe('');
  });
});
describe('máscaras', () => {
  it('formata documentos e telefone', () => {
    expect(mascaraCpf('52998224725')).toBe('529.982.247-25');
    expect(mascaraCnpj('12345678000199')).toBe('12.345.678/0001-99');
    expect(mascaraFone('11987654321')).toBe('(11) 98765-4321');
  });
  it('confere dígito do CPF', () => {
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('529.982.247-26')).toBe(false);
    expect(cpfValido('111.111.111-11')).toBe(false);
  });
  it('não troca o dia da data', () => expect(fmtData('2026-11-01')).toBe('01/11/2026'));
});
