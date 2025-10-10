import { FastifyInstance } from "fastify";

export async function obtener_carreras(fastify: FastifyInstance): Promise<any> {
  try {
    const result = await fastify.pg.query(
      `SELECT id, nombre FROM public.carrera`
    );
    return result.rows;
  } catch (error) {
    console.error("Error al obtener carreras:", error);
    throw new Error("Error al obtener carreras");
  }
}
