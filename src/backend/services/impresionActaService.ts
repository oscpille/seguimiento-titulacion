import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
import { obtener_expedientes } from "./expedienteService";

export async function obtener_impresionActa(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ expedientes: any; total: any; modalidades: any[], responsables: any[], revisiones: any[] }> {
  try {
    const offset = (page - 1) * limit;

    const whereString = `WHERE e.id_status = 8`;

    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY nombre, tipo`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);
    const revisionesResult = await fastify.pg.query(`SELECT id_revision, rev_estatus FROM ${SCHEMAS.TITULACION}.revision ORDER BY id_revision`);

    const selectFields = [
      'e.impresion_acta'
    ];

    const { expedientes, total } = await obtener_expedientes(fastify, page, limit, whereString, selectFields);

    return { 
      expedientes: expedientes, 
      total: total, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows,
      revisiones: revisionesResult.rows };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes para Impresión de Acta");
  }
}