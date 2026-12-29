export const environment = {
  production: true,
  /**
   * Netlify no tiene /api; publish e imágenes van al Worker.
   * Enlace compartible: hectornr.pages.dev/i/:id (Netlify sin créditos de build)
   */
  apiBaseUrl: 'https://linkcard-publish.hectornr.workers.dev',
  publicSiteUrl: 'https://hectornr.pages.dev',
};
