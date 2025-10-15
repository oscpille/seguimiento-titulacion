import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
import { obtener_expedientes } from "./expedienteService";

export async function obtener_cancelados(
  fastify: FastifyInstance,
  page: number,
  limit: number,
  filters: { cuenta?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string }
): Promise<{ expedientes: any; total: any; modalidades: any[], responsables: any[], revisiones: any[], formas_titulacion: any[] }> {
  try {
    const offset = (page - 1) * limit;
    let whereClauses = [`e.id_status = 11`];
    const params: (string | number)[] = [];
    let paramIndex = 1;

    if (filters.cuenta) {
      whereClauses.push(`a.id ILIKE $${paramIndex++}`);
      params.push(`%${filters.cuenta}%`);
    }
    if (filters.nombre) {
      whereClauses.push(`a.nombre ILIKE $${paramIndex++}`);
      params.push(`%${filters.nombre}%`);
    }
    if (filters.primer_apellido) {
      whereClauses.push(`a.primer_apellido ILIKE $${paramIndex++}`);
      params.push(`%${filters.primer_apellido}%`);
    }
    if (filters.segundo_apellido) {
      whereClauses.push(`a.segundo_apellido ILIKE $${paramIndex++}`);
      params.push(`%${filters.segundo_apellido}%`);
    }
    if (filters.carrera) {
      whereClauses.push(`car.id = $${paramIndex++}`);
      params.push(filters.carrera);
    }

    const whereString = `WHERE ${whereClauses.join(' AND ')}`;

    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY nombre, tipo`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);
    const revisionesResult = await fastify.pg.query(`SELECT id_revision, rev_estatus FROM ${SCHEMAS.TITULACION}.revision ORDER BY id_revision`);
    const formasTitulacionResult: any[] = []; // Tabla ya no existe

    const selectFields = [
      "to_char(ep.fecha_examen, 'YYYY-MM-DD') AS fecha_examen",
      `STRING_AGG(DISTINCT (he.fecha_hora::text || ' - ' || he.comentario), '; ') AS historial`
    ];

    const { expedientes, total } = await obtener_expedientes(fastify, page, limit, whereString, selectFields, params);

    return { 
      expedientes: expedientes, 
      total: total, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows,
      revisiones: revisionesResult.rows,
      formas_titulacion: formasTitulacionResult };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes Cancelados");
  }
}