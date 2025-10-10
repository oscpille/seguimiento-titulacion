import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
import { obtener_expedientes } from "./expedienteService";

export async function obtener_nuevas_solicitudes(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ solicitudes: any; total: any; modalidades: any[], responsables: any[] }> {
  try {
    const offset = (page - 1) * limit;
    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY tipo, nombre`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);

    const whereClause = `
      WHERE e.id_status = 2 
      AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)
    `;

    const selectFields = [
      "COALESCE(m.nombre, 'No asignada') AS opcion_titulacion", // Corregido
      "COALESCE(m.tipo, 'Inicio de trámite') AS tipo_modalidad", // Corregido
      'e.id_status as estatus',
      `STRING_AGG(DISTINCT (he.fecha_hora::text || ' - ' || he.comentario), '; ') AS historial`
    ];

    const { expedientes, total } = await obtener_expedientes(fastify, page, limit, whereClause, selectFields);

    return { 
      solicitudes: expedientes, 
      total: total, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows };
  } catch (error) {
    console.error(error);
    throw new Error(`Error al obtener las nuevas solicitudes ${error}`);
  }
}
