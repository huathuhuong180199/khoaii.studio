import { describe, expect, it } from 'vitest';
import { normalizeVi } from './normalizeVi';

describe('normalizeVi', () => {
  it('strips all Vietnamese tone and vowel marks', () => {
    expect(normalizeVi('Túi cói đan tay')).toBe('tui coi dan tay');
    expect(normalizeVi('ắằẳẵặ ấầẩẫậ ếềểễệ ốồổỗộ ớờởỡợ ứừửữự')).toBe(
      'aaaaa aaaaa eeeee ooooo ooooo uuuuu',
    );
    expect(normalizeVi('ơ ư ă â ê ô')).toBe('o u a a e o');
  });

  it('maps đ and Đ to d', () => {
    expect(normalizeVi('Đèn đá')).toBe('den da');
  });

  it('lowercases, trims and collapses whitespace', () => {
    expect(normalizeVi('  Vòng   TAY\tgỗ \n')).toBe('vong tay go');
  });

  it('handles precomposed and decomposed input the same way', () => {
    const precomposed = 'Thổ cẩm'.normalize('NFC');
    const decomposed = 'Thổ cẩm'.normalize('NFD');
    expect(normalizeVi(precomposed)).toBe(normalizeVi(decomposed));
  });

  it('returns empty string for empty input', () => {
    expect(normalizeVi('   ')).toBe('');
  });
});
