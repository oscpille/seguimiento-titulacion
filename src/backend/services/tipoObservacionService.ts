import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";

export async function obtener_tipos_observacion(fastify: FastifyInstance): Promise<any[]> {
  try {
    const result = await fastify.pg.query(`SELECT id_tipo_observacion, tipo_observacion FROM ${SCHEMAS.TITULACION}.tipo_observaciones ORDER BY tipo_observacion`);
    return result.rows;
  } catch (error) {
    console.error("Error al obtener los tipos de observación:", error);
    throw error;
  }
}
