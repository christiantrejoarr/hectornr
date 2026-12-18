export const environment = {
  production: true,
  /**
   * Publish e imágenes van al Worker (Netlify no tiene /api).
   * El enlace compartible sigue en hectornr.netlify.app/i/:id
   */
  apiBaseUrl: 'https://linkcard-publish.hectornr.workers.dev',
  publicSiteUrl: 'https://hectornr.netlify.app',
};
