import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";

export async function getAllStatus(fastify: FastifyInstance): Promise<{ id_status: number, tipo_status: string }[]> {
  try {
    const result = await fastify.pg.query(
      `SELECT id_status, tipo_status FROM ${SCHEMAS.TITULACION}.status ORDER BY id_status`
    );
    return result.rows;
  } catch (error) {
    console.error("Error fetching all status:", error);
    throw new Error("Error fetching all status");
  }
}
