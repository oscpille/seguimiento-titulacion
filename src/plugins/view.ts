import fp from 'fastify-plugin';
import fastifyView from '@fastify/view';
import path from 'path';

export default fp(async (fastify, opts) => {
  const { log } = fastify;

  fastify.register(fastifyView, {
    engine: {
      ejs: require('ejs'),
    },
    root: path.join(__dirname, '..', 'views'),
    layout: 'layout.ejs',
  });

  log.info('Plugin de vistas (EJS) registrado correctamente.');
});
