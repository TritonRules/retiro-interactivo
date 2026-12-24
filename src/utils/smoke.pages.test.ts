import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

describe('smoke source pages', () => {
  it('incluye la portada del mapa', () => {
    const indexPath = join(process.cwd(), 'src/pages/index.astro');
    expect(existsSync(indexPath)).toBe(true);
    const content = readFileSync(indexPath, 'utf8');
    expect(content).toContain('MapExplorer');
    expect(content).toContain('mapa');
  });

  it('incluye página acerca-de y ruta dinámica de lugares', () => {
    expect(existsSync(join(process.cwd(), 'src/pages/acerca-de.astro'))).toBe(true);
    expect(existsSync(join(process.cwd(), 'src/pages/lugares/[slug].astro'))).toBe(true);
  });

  it('incluye página 404, robots.txt y noindex en el layout', () => {
    expect(existsSync(join(process.cwd(), 'src/pages/404.astro'))).toBe(true);
    expect(existsSync(join(process.cwd(), 'public/robots.txt'))).toBe(true);
    expect(readFileSync(join(process.cwd(), 'public/robots.txt'), 'utf8')).toBe(
      'User-agent: *\nDisallow: /\n',
    );
    const layout = readFileSync(join(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(layout).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(existsSync(join(process.cwd(), 'public/sitemap.xml'))).toBe(false);
    expect(existsSync(join(process.cwd(), 'src/pages/sitemap.xml.ts'))).toBe(false);
  });

  it('incluye rutas y agenda', () => {
    expect(existsSync(join(process.cwd(), 'src/pages/rutas/index.astro'))).toBe(true);
    expect(existsSync(join(process.cwd(), 'src/pages/rutas/[slug].astro'))).toBe(true);
    expect(existsSync(join(process.cwd(), 'src/pages/agenda/index.astro'))).toBe(true);
    expect(existsSync(join(process.cwd(), 'src/pages/agenda/[slug].astro'))).toBe(true);
    const index = readFileSync(join(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(index).toContain('initialRouteSlug');
    expect(index).toContain('ruta');
  });
});
