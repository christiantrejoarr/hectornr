export const environment = {
  production: false,
  /**
   * También al Worker: en local no hace falta el proxy :3335
   * para publicar o leer la tarjeta.
   */
  apiBaseUrl: 'https://linkcard-publish.hectornr.workers.dev',
  publicSiteUrl: 'https://hectornr.netlify.app',
};
