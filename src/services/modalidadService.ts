import { FastifyInstance } from "fastify";

export async function obtener_modalidades(fastify: FastifyInstance): Promise<any> {
  try {
    const result = await fastify.pg.query(
      `SELECT id_modalidad, nombre, descripcion FROM modalidades`
    );
    return result.rows;
  } catch (error) {
    console.error("Error al obtener modalidades:", error);
    throw new Error("Error al obtener modalidades");
  }
}
