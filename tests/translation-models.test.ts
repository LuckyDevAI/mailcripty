import { describe, expect, it } from 'vitest';
import { TRANSLATION_PAIRS, translationSteps } from '../src/lib/localTranslate';

describe('modelli di traduzione locale', () => {
  it('fissa ogni modello a un commit esatto', () => {
    expect(TRANSLATION_PAIRS).toHaveLength(20);
    for (const pair of TRANSLATION_PAIRS) {
      const [source = '', target = ''] = pair.split('>');
      const steps = translationSteps(source, target);
      expect(steps, pair).not.toBeNull();
      for (const step of steps ?? []) expect(step.revision, pair).toMatch(/^[0-9a-f]{40}$/);
    }
  });
  it("passa dall'inglese quando manca il modello diretto", () => {
    expect(translationSteps('de', 'it')?.map((step) => step.model)).toEqual(['Xenova/opus-mt-de-en', 'Xenova/opus-mt-en-it']);
  });
  it('rifiuta le coppie non offerte', () => {
    expect(translationSteps('zh', 'it')).toBeNull();
  });
});
