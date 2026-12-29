export const environment = {
  production: true,
  /**
   * Publish e imágenes van al Worker (Netlify no tiene /api).
   * Enlace compartible: hectornr.pages.dev/i/:id
   */
  apiBaseUrl: 'https://linkcard-publish.hectornr.workers.dev',
  publicSiteUrl: 'https://hectornr.pages.dev',
};
