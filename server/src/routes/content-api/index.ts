export default {
  type: 'content-api',
  routes: [
    {
      method: 'POST',
      path: '/map',
      handler: 'render.map',
      config: {
        auth: false,
        policies: [],
      },
    },
  ],
};
