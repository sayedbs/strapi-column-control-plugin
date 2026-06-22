export default {
  type: 'admin',
  routes: [
    {
      method: 'GET',
      path: '/grid-config',
      handler: 'config.gridConfig',
      config: {
        policies: ['admin::isAuthenticatedAdmin'],
      },
    },
  ],
};
