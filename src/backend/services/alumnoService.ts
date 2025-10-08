import { FastifyInstance } from "fastify";
import {SCHEMAS} from "../config/config";


export async function obtener_alumnos(
  fastify: FastifyInstance,
  limit: number = 10,
  page: number = 1
): Promise<{ alumnos: any; total: any }> {
  try {
    const offset = (page - 1) * limit;
    const alumnos = await fastify.pg.query(
      `SELECT
        a.id,
        a.nombre,
        a.primer_apellido,
        a.segundo_apellido,
        c.nombre as carrera
      FROM ${SCHEMAS.ACADEMICO}.alumno a
      join ${SCHEMAS.TITULACION}.citas c on a.id = c.id_alumno
      JOIN ${SCHEMAS.ACADEMICO}carrera car ON car.id = c.id_carrera
      ORDER BY a.id
      LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = await fastify.pg.query(`SELECT COUNT(*) FROM ${SCHEMAS.ACADEMICO}.alumnos`);

    return { alumnos: alumnos.rows, total: total.rows[0].count };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los alumnos");
  }
}
