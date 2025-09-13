import { FastifyInstance } from "fastify";

export async function obtener_carreras(fastify: FastifyInstance): Promise<any> {
  try {
    const result = await fastify.pg.query(
      `SELECT clave_carrera, nombre FROM carreras`
    );
    return result.rows;
  } catch (error) {
    console.error("Error al obtener carreras:", error);
    throw new Error("Error al obtener carreras");
  }
}
