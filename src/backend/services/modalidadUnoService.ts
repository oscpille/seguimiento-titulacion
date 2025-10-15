import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";
import { obtener_expedientes } from "./expedienteService";

export async function obtener_modalidadUno(
  fastify: FastifyInstance,
  page: number,
  limit: number,
  filters: { cuenta?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string }
): Promise<{ modalidadUno: any; total: any; modalidades: any[], responsables: any[], revisiones: any[] }> {
  try {
    const offset = (page - 1) * limit;

    const modalidadIds: { [key: string]: number[] } = {
      '1': [1, 74, 81, 127],
      '2': [6, 7, 10, 5, 8, 279],
      '3': [9, 278, 282, 280]
    };

    // Filtro permanente para Modalidad 1
    const idsModalidadUno = modalidadIds['1'];
    let whereClauses = [
      `e.id_modalidad IN (${idsModalidadUno.join(',')})`,
      `e.id_responsable IS NOT NULL`,
      // Ocultar solo si es VERDAD que las 3 revisiones son 1 (Aprobado)
      `((e.id_rev_ofic = 1 AND e.id_rev_jefe = 1 AND e.id_rev_acad = 1) IS NOT TRUE)`
    ];
    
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

    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY tipo, nombre`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`); // prettier-ignore
    const revisionesResult = await fastify.pg.query(`SELECT id_revision, rev_estatus FROM ${SCHEMAS.TITULACION}.revision ORDER BY id_revision`);

    const selectFields = [
      "COALESCE(m.nombre, 'No asignada') AS tipo_modalidad",
      "COALESCE(m.tipo, 'Inicio de trámite') AS opcion_titulacion",
      'e.id_rev_ofic', 'e.id_rev_jefe', 'e.id_rev_acad',
      `COALESCE((SELECT rev_estatus FROM ${SCHEMAS.TITULACION}.revision WHERE id_revision = e.id_rev_ofic), 'No asignado') AS texto_revision_oficinista`,
      `COALESCE((SELECT rev_estatus FROM ${SCHEMAS.TITULACION}.revision WHERE id_revision = e.id_rev_jefe), 'No asignado') AS texto_revision_jefe`,
      `COALESCE((SELECT rev_estatus FROM ${SCHEMAS.TITULACION}.revision WHERE id_revision = e.id_rev_acad), 'No asignado') AS texto_revision_liberacion`,
      `STRING_AGG(DISTINCT (he.fecha_hora::text || ' - ' || he.comentario), '; ') AS historial`,
      `EXISTS (SELECT 1 FROM ${SCHEMAS.TITULACION}.observaciones o JOIN ${SCHEMAS.TITULACION}.tipo_observaciones tobs ON o.id_tipo_observacion = tobs.id_tipo_observacion WHERE o.id_expediente = e.id_expediente AND o.atendido = false AND tobs.tipo_observacion != 'Nota') AS tiene_observacion_pendiente`
    ];

    const whereString = `WHERE ${whereClauses.join(' AND ')}`;
    const { expedientes, total } = await obtener_expedientes(fastify, page, limit, whereString, selectFields, params);

    return { 
      modalidadUno: expedientes, 
      total: total, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows,
      revisiones: revisionesResult.rows };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener las Modalidades Uno");
  }
}