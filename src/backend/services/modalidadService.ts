import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";


export async function obtener_modalidades(fastify: FastifyInstance): Promise<any> {
  try {
    const result = await fastify.pg.query(
      `SELECT id_modalidad, nombre FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY nombre`
    );
    return result.rows;
  } catch (error) {
    console.error("Error al obtener modalidades:", error);
    throw new Error("Error al obtener modalidades");
  }
}