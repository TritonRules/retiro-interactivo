# Dependencia `--legacy-peer-deps`

## Estado actual (Oleada 3)

`@vite-pwa/astro@2.0.5` declara peer `astro: ^5.0.0 || ^6.0.0 || ^7.0.0`.
El proyecto usa **Astro 7.5.3**, así que el peer de la integración PWA ya es válido.

Los workflows de CI y Pages siguen usando `npm ci --legacy-peer-deps` para no
cambiar el despliegue en esta oleada. La instalación local también funciona con
ese flag.

## Historia

`@vite-pwa/astro@1.2.0` declaraba peer `astro` solo hasta `^5.0.0`. Con Astro 7,
`npm install` fallaba sin `--legacy-peer-deps`.

## Auditoría

Las 10 vulnerabilidades previas venían de:

- `astro@7.5.3` → `svgo@4.1.0` → `css-select@6.0.0` → `css-what@7.0.0` y `domutils@3.2.2`
- `vite-plugin-pwa@1.3.0` → `workbox-build@7.4.1` → `glob@11.1.0` → `minimatch@10.2.6`

Resolución aplicada:

- Subir a `@vite-pwa/astro@2.0.5` (usa `@vite-pwa/workbox-build@8`, sin `glob` vulnerable).
- `overrides` de npm: `css-what@8.1.0` y `domutils@4.1.2`, compatibles con `css-select@6` y `svgo@4`.

`npm audit fix --force` no se usa: propone bajar a `astro@5.15.9`.
