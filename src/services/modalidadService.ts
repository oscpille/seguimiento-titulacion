import { FastifyInstance } from "fastify";

export async function obtener_modalidades(fastify: FastifyInstance): Promise<any> {
  try {
    const result = await fastify.pg.query(
      `SELECT id_modalidad, nombre, tipo FROM modalidades`
    );
    return { modalidades: result.rows };
  } catch (error) {
    console.error("Error al obtener modalidades:", error);
    throw new Error("Error al obtener modalidades");
  }
}
