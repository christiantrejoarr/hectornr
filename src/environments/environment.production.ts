export const environment = {
  production: true,
  /**
   * Netlify no tiene /api; publish e imágenes van al Worker.
   * El enlace compartible sigue en hectornr.netlify.app/i/:id
   */
  apiBaseUrl: 'https://linkcard-publish.hectornr.workers.dev',
  publicSiteUrl: 'https://hectornr.netlify.app',
};
