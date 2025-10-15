import { FastifyInstance } from "fastify";

export async function getAllCarreras(fastify: FastifyInstance): Promise<any[]> {
  try {
    const result = await fastify.pg.query(
      'SELECT id, nombre FROM public.carrera ORDER BY nombre'
    );
    return result.rows;
  } catch (error) {
    console.error("Error al obtener las carreras:", error);
    throw new Error("Error al obtener las carreras");
  }
}

export async function searchCarreras(fastify: FastifyInstance, term: string): Promise<any[]> {
  try {
    const result = await fastify.pg.query(
      'SELECT id, nombre FROM public.carrera WHERE id ILIKE $1 OR nombre ILIKE $1 ORDER BY nombre LIMIT 10',
      [`%${term}%`]
    );
    return result.rows;
  } catch (error) {
    console.error("Error al buscar carreras:", error);
    throw new Error("Error al buscar carreras");
  }
}