import { FastifyInstance } from "fastify";

export async function obtener_alumnos(
  fastify: FastifyInstance,
  limit: number = 10,
  page: number = 1
): Promise<{ alumnos: any; total: any }> {
  try {
    const offset = (page - 1) * limit;
    const alumnos = await fastify.pg.query(
      `SELECT
        a.id_alumno,
        a.nombre,
        a.apellido_paterno,
        a.apellido_materno,
        c.nombre as carrera
      FROM alumnos a
      JOIN carreras c ON a.clave_carrera = c.clave_carrera
      ORDER BY a.id_alumno
      LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = await fastify.pg.query(`SELECT COUNT(*) FROM alumnos`);

    return { alumnos: alumnos.rows, total: total.rows[0].count };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los alumnos");
  }
}
