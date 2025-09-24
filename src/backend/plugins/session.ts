import fp from 'fastify-plugin';
import fastifyCookie from '@fastify/cookie';
import fastifySession from '@fastify/session';
import { FastifyInstance } from 'fastify';

export default fp(async function (fastify: FastifyInstance) {
  fastify.register(fastifyCookie);

  fastify.register(fastifySession, {
    secret: process.env.SESSION_SECRET || '21232f297a57a5a743894a0e4a801fc3',
    cookie: {
      secure: false, // true si usas HTTPS
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24, // 1 día
    },
    saveUninitialized: false,
  });
});
