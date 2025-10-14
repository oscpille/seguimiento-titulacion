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