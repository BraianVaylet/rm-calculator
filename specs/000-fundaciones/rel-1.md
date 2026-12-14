# REL-1 — Primer deploy a producción (verificación y tareas)

**Referencia:** DoD de `REL-1` en [`docs/ACTION_PLAN.md`](../../docs/ACTION_PLAN.md) · deuda anotada para `REL-1` en la bitácora (INF-5, FE-8, TEST-1, INF-4, SEC-1).

## Resultados automáticos (2026-12-13, contra `rm-calculator-bv.web.app`)

| Qué | Resultado |
| --- | --- |
| Deploy desde CI | ✓ run 49153678355: gate, E2E y deploy por WIF |
| `/__/auth/handler` y `/__/auth/iframe` | ✓ los sirve Hosting (reservado), sin nuestra CSP ni `frame-ancestors` |
| Cabeceras y caché | ✓ las de INF-5; `/assets` immutable, `/icons` 1 día, resto `no-cache` |
| Lighthouse móvil `/login` | Antes: accesibilidad 100 · buenas prácticas 73 · SEO 82. Después del fix (run 49155735647): **100 · 77 · 100**. Lo que queda es la cookie de reCAPTCHA y el aviso de `eval` bloqueado en scripts de Google, sin error |
| Carga en frío, Slow 4G + CPU 4× | First paint 1,9 s · FCP 3,3 s · 695 kB transferidos (reCAPTCHA incluido) |
| Con service worker | LCP 0,9 s |
| Anti-parpadeo con throttling | ✓ `data-theme="dark"` aplicado antes de `interactive` |

## Decisiones

1. **`authDomain` = `rm-calculator-bv.web.app`.** Lighthouse encontró la CSP bloqueando el iframe de Auth: `authDomain` estaba en `firebaseapp.com`, cargado mal en INF-3, aunque `inf-5.md` ya pedía el dominio de la app. Con el mismo dominio:
   - alcanza `frame-src 'self'`;
   - el redirect de Google no depende de almacenamiento de terceros, que Safari y Chrome particionan.

   Requisito 👤: el cliente OAuth web de Google tiene que aceptar `https://rm-calculator-bv.web.app/__/auth/handler` como URI de redirección. Va **antes** del próximo deploy.
2. **`meta description` y `robots.txt`.** El rewrite de la SPA servía `index.html` como `robots.txt`. Ahora es un archivo estático, y la descripción sale de `BRAND.tagline` (`brandHtml.ts`).
3. **Presupuesto del bundle: 360 kB en gzip** sobre el total de JS y CSS. Primera medición: 341 kB, casi todo Firebase. Lo exige `scripts/bundle-size.mjs` en CI. Code splitting no por ahora: un chunk diferido que falte offline es peor que 0,3 s más en la primera carga.
4. **Source maps públicos.** El repo es público y no exponen nada que no esté en GitHub. Ya aceptado en SEC-1.
5. **Sin acción:**
   - cookie de terceros `_GRECAPTCHA`, propia de reCAPTCHA;
   - `llms.txt` ausente: no aplica a una app con login.

## Tareas

- [x] T1 · Verificar `/__/auth/*`, cabeceras y caché en producción.
- [x] T2 · Lighthouse y carga con throttling.
- [x] T3 · `authDomain` en la variable de repo; meta description y `robots.txt` con test; presupuesto del bundle.
- [x] T4 · 👤 URI de redirección en el cliente OAuth y `authDomain` en `.env.local`; merge y deploy (PR #4). El iframe de Auth carga desde `rm-calculator-bv.web.app/__/auth/iframe`.
- [ ] T5 · 👤 Login real con Google en Android y en iOS, instalada y en el navegador (redirect en standalone, popup en el navegador).
- [ ] T6 · 👤 Instalación real: prompt de Chrome en Android y «Agregar a inicio» en iPhone.
- [ ] T7 · `audit-website`: necesita la CLI `squirrel`, que no está instalada 👤.
- [ ] T8 · Lighthouse de las pantallas con sesión (Home, detalle), con una cuenta de prueba del autor.
