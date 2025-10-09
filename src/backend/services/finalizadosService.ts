import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
import { obtener_expedientes } from "./expedienteService";

export async function obtener_finalizados(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ expedientes: any; total: any; }> {
  try {
    const offset = (page - 1) * limit;
    const whereString = `WHERE e.id_status = 11`;

    const selectFields = [
      "to_char(ep.fecha_examen, 'YYYY-MM-DD') AS fecha_examen"
    ];

    const { expedientes, total } = await obtener_expedientes(fastify, page, limit, whereString, selectFields);


    return { 
      expedientes: expedientes, 
      total: total
    };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes Finalizados");
  }
}