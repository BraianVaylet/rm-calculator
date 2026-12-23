import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// SEC-1: invariantes de seguridad de los workflows de GitHub Actions. Lee el repo real.

const dir = join('.github', 'workflows');
const workflows = readdirSync(dir)
  .filter((name) => /\.ya?ml$/.test(name))
  .map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));

/** Bloque de un job de primer nivel (indentado con dos espacios bajo `jobs:`). */
const jobBlock = (text: string, job: string): string => {
  const start = text.indexOf(`\n  ${job}:\n`);
  if (start < 0) return '';
  const rest = text.slice(start + 1);
  const next = rest.slice(1).search(/\n {2}[\w-]+:\n/);
  return next < 0 ? rest : rest.slice(0, next + 1);
};

describe('workflows de CI/CD', () => {
  it('ninguno usa disparadores que corren con privilegios sobre código ajeno', () => {
    for (const { name, text } of workflows) {
      expect(text, name).not.toMatch(/^\s*(pull_request_target|workflow_run)\s*:/m);
    }
  });

  it('ninguno lee credenciales: el deploy se autentica por Workload Identity Federation', () => {
    // Única excepción, con nombre: el WhatsApp de «Ayuda» (CTA-A15). No da acceso a nada; va como
    // secret para que no salga en los logs, que son públicos.
    const allowed = /VITE_SUPPORT_WHATSAPP: \$\{\{ secrets\.VITE_SUPPORT_WHATSAPP \}\}/;
    for (const { name, text } of workflows) {
      const deploy = name === 'ci.yml' ? jobBlock(text, 'deploy') : '';
      const rest = text.replace(deploy, deploy.replace(allowed, ''));
      expect(rest, name).not.toMatch(/\$\{\{[^}]*\bsecrets\b/);
    }
  });

  it('el deploy corre en ci.yml después del gate y la E2E, solo en push a main', () => {
    const ci = workflows.find((w) => w.name === 'ci.yml')?.text ?? '';
    const deploy = jobBlock(ci, 'deploy');
    expect(deploy).toMatch(/needs:\s*\[gate, e2e\]/);
    expect(deploy).toContain("github.event_name == 'push'");
    expect(deploy).toContain("github.ref == 'refs/heads/main'");
    expect(deploy).toContain('environment: production');
  });

  it('solo el job de deploy pide un token de identidad', () => {
    for (const { name, text } of workflows) {
      const withToken = (text.match(/id-token:\s*write/g) ?? []).length;
      const inDeploy = (jobBlock(text, 'deploy').match(/id-token:\s*write/g) ?? []).length;
      expect(withToken, name).toBe(inDeploy);
    }
  });
});
