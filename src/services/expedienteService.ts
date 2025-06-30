import {FastifyInstance} from "fastify";

export async function obtener_expedientes(fastify: FastifyInstance, limit: number = 10): Promise<{ expedientes: any; total: any; }> {
  try {
    const expedientes = await fastify.pg.query(
      `SELECT * FROM expedientes ORDER BY fecha DESC LIMIT $1`,
      [limit]
    );
    const total = await fastify.pg.query(
      `SELECT COUNT(*) FROM expedientes`
    );
    return { expedientes: expedientes.rows, total: total.rows[0].count };
  } catch (error) {
    throw new Error('Error al obtener los expedientes');
  }
}

export async function obtener_nuevas_solicitudes(fastify: FastifyInstance): Promise<{ solicitudes: any; total: any; }> {
  try {
    const solicitudes = await fastify.pg.query(
      `select * from citas where asistio is true and recibido is true order by fecha,horario`,
      
    );
    const total = await fastify.pg.query(
      `select * from citas where asistio is true and recibido is true`,
    );
    return { solicitudes: solicitudes.rows, total: total.rows[0].count };
  } catch (error) {
    throw new Error('Error al obtener las nuevas solicitudes');
  }
}