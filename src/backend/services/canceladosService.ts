import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
import { obtener_expedientes } from "./expedienteService";

export async function obtener_cancelados(
  fastify: FastifyInstance,
  page: number,
  limit: number
): Promise<{ expedientes: any; total: any; modalidades: any[], responsables: any[], formas_titulacion: any[] }> {
  try {
    const offset = (page - 1) * limit;
    const whereString = `WHERE e.id_status = 12`;

    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY nombre, tipo`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);
    const formasTitulacionResult: any[] = []; // Tabla ya no existe

    const selectFields = [
      'e.id_status as forma_titulacion',
      `STRING_AGG(DISTINCT (he.fecha_hora::text || ' - ' || he.comentario), '; ') AS historial`
    ];

    const { expedientes, total } = await obtener_expedientes(fastify, page, limit, whereString, selectFields);

    return { 
      expedientes: expedientes, 
      total: total, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows,
      formas_titulacion: formasTitulacionResult };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes Cancelados");
  }
}