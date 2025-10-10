import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";

export async function buscar_alumnos(
  fastify: FastifyInstance,
  searchParams: { [key: string]: string }
): Promise<any[]> {
  try {
    let query = `
      SELECT
        a.id,
        a.nombre,
        a.primer_apellido,
        a.segundo_apellido,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) as nombre_completo,
      FROM ${SCHEMAS.ACADEMICO}.alumno a
    `;
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    for (const key in searchParams) {
      if (searchParams[key]) {
        if (key === 'carrera') {
          conditions.push(`a.id_carrera = $${paramIndex++}`);
          values.push(searchParams[key]);
        } else {
          conditions.push(`a.${key} ILIKE $${paramIndex++}`);
          values.push(`%${searchParams[key]}%`);
        }
      }
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY a.id LIMIT 50';

    const result = await fastify.pg.query(query, values);
    return result.rows;
  } catch (error) {
    console.error(error);
    throw new Error("Error al buscar alumnos");
  }
}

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
      FROM public.alumno a
      ORDER BY a.id
      LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = await fastify.pg.query(`SELECT COUNT(*) FROM public.alumno`);

    return { alumnos: alumnos.rows, total: total.rows[0].count };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los alumnos");
  }
}