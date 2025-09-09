import fp from 'fastify-plugin';
import fastifyPostgres from '@fastify/postgres';

export default fp(async (fastify) => {
  // La configuración se tomará automáticamente de las variables de entorno
  // PGHOST, PGUSER, PGPASSWORD, PGDATABASE, PGPORT si no se especifican aquí.
  // Para mayor claridad y seguridad, es mejor definirlas explícitamente.
  try {
    await fastify.register(fastifyPostgres, {
      host: process.env.PG_HOST,
      port: Number(process.env.PG_PORT),
      user: process.env.PG_USER,
      password: process.env.PG_PASSWORD,
      database: process.env.PG_NAME,
    });
    console.log("Database connection successful");
  } catch (error) {
    console.error("Database connection error:", error);
    throw error;
  }
});
