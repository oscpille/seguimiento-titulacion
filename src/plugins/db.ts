import fp from 'fastify-plugin';
import fastifyPostgres from '@fastify/postgres';

export default fp(async (fastify) => {
  fastify.register(fastifyPostgres, {
    
    connectionString: `postgres://${process.env.PG_USER}:${process.env.PG_PASSWORD}@${process.env.PG_HOST}:${process.env.PG_PORT}/${process.env.PG_NAME}`,
  });
});
