import { describe, expect, it } from 'vitest';
import { projectId } from './setup';

describe('entorno de tests de reglas', () => {
  it('usa un proyecto demo-: no puede tocar recursos reales (Art. V)', () => {
    expect(projectId).toMatch(/^demo-/);
  });
});
