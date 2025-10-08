import { FastifyInstance } from "fastify";
import {SCHEMAS} from "../config/config";


export async function obtener_carreras(fastify: FastifyInstance): Promise<any> {
  try {
    const result = await fastify.pg.query(
      `SELECT id, nombre FROM ${SCHEMAS.ACADEMICO}.carrera`
    );
    return result.rows;
  } catch (error) {
    console.error("Error al obtener carreras:", error);
    throw new Error("Error al obtener carreras");
  }
}
