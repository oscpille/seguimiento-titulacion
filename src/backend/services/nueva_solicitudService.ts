import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
import { obtener_expedientes } from "./expedienteService";

export async function obtener_nuevas_solicitudes(
  fastify: FastifyInstance,
  page: number,
  limit: number,
  filters: { cuenta?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string }
): Promise<{ solicitudes: any; total: any; modalidades: any[], responsables: any[] }> {
  try {
    const offset = (page - 1) * limit;
    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY tipo, nombre`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);

    let whereClause = `
      WHERE e.id_status = 2 
      AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)
    `;

    const params: (string | number)[] = [];
    let paramIndex = 1; // Start with the existing params from obtener_expedientes

    if (filters.cuenta) {
      whereClause += ` AND a.id ILIKE $${paramIndex++}`;
      params.push(`%${filters.cuenta}%`);
    }
    if (filters.nombre) {
      whereClause += ` AND a.nombre ILIKE $${paramIndex++}`;
      params.push(`%${filters.nombre}%`);
    }
    if (filters.primer_apellido) {
      whereClause += ` AND a.primer_apellido ILIKE $${paramIndex++}`;
      params.push(`%${filters.primer_apellido}%`);
    }
    if (filters.segundo_apellido) {
      whereClause += ` AND a.segundo_apellido ILIKE $${paramIndex++}`;
      params.push(`%${filters.segundo_apellido}%`);
    }
    if (filters.carrera) {
      whereClause += ` AND car.id = $${paramIndex++}`;
      params.push(filters.carrera);
    }

    const selectFields = [
      'e.id_status as estatus',
      `STRING_AGG(DISTINCT (he.fecha_hora::text || ' - ' || he.comentario), '; ') AS historial`
    ];

    const { expedientes, total } = await obtener_expedientes(fastify, page, limit, whereClause, selectFields, params);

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
