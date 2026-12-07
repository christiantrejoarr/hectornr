# Héctor Navarro Rico

Réplica en Angular 19 del portal [hectornr.com](https://hectornr.com): misma estructura, paleta, tipografía (Montserrat y Bebas Neue) y flujos, incluido el Radar de Marca simulado.

## Requisitos

- Node.js 20 o superior
- npm

## Ejecución

```bash
npm install
npm start
```

La aplicación queda en `http://localhost:4200/`.

Compilación de producción:

```bash
npm run build
```

## Estructura

- `src/app/core` — datos del sitio y `RadarService` (estados `idle`, `loading`, `analyzing`, `done`)
- `src/app/shared` — botón, card, icono, header, footer y directivas de aparición
- `src/app/features` — una sección por bloque de la landing
- `src/styles/site.css` — hoja visual extraída del sitio original
- `public/assets` — logo, fotos, logos de marcas y video del hero
