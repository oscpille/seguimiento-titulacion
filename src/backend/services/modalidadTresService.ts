import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";

export async function obtener_modalidadTres(
  fastify: FastifyInstance,
  page: number,
  limit: number,
  filters: { cuenta?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string }
): Promise<{ modalidadTres: any; total: any; modalidades: any[], responsables: any[], revisiones: any[] }> {
  try {
    const offset = (page - 1) * limit;

    const modalidadIds: { [key: string]: number[] } = {
      '1': [1, 74, 81, 127],
      '2': [6, 7, 10, 5, 8, 279],
      '3': [9, 278, 282, 280]
    };

    // Filtro permanente para Modalidad 3
    const idsModalidadTres = modalidadIds['3'];
    let whereClauses = [
      `e.id_modalidad IN (${idsModalidadTres.join(',')})`,
      `e.id_responsable IS NOT NULL`,
      // Añadir esta línea para ocultar expedientes ya aprobados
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

    const whereString = `WHERE ${whereClauses.join(' AND ')}`;
    const queryParams = [...params, limit, offset];

    const modalidadesResult = await fastify.pg.query(`SELECT id_modalidad, nombre, tipo FROM ${SCHEMAS.TITULACION}.modalidades ORDER BY tipo, nombre`);
    const responsablesResult = await fastify.pg.query(`SELECT id_usuario, CONCAT(nombre, ' ', apellido_paterno) as nombre_completo FROM ${SCHEMAS.TITULACION}.usuarios WHERE rol IN ('oficinista', 'administrador') ORDER BY nombre_completo`);
    const revisionesResult = await fastify.pg.query(`SELECT id_revision, rev_estatus FROM ${SCHEMAS.TITULACION}.revision ORDER BY id_revision`);
    
    const modalidadTresResult = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        a.id AS cuenta,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) AS nombre_completo,
        CONCAT(car.id, ' - ', car.nombre) AS carrera,
        COALESCE(m.nombre, 'No asignada') AS tipo_modalidad,
        COALESCE(m.tipo, 'Inicio de trámite') AS opcion_titulacion,
        e.id_rev_ofic,
        e.id_rev_jefe,
        e.id_rev_acad,
        COALESCE(r_ofic.rev_estatus, 'No asignado') AS texto_revision_oficinista,
        COALESCE(r_jefe.rev_estatus, 'No asignado') AS texto_revision_jefe,
        COALESCE(r_acad.rev_estatus, 'No asignado') AS texto_revision_liberacion,
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS responsable,
        STRING_AGG(DISTINCT (he.fecha_hora::text || ' - ' || he.comentario), '; ') AS historial,
        COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos,
        a.id,
        EXISTS (
            SELECT 1
            FROM ${SCHEMAS.TITULACION}.observaciones o
            JOIN ${SCHEMAS.TITULACION}.tipo_observaciones tobs ON o.id_tipo_observacion = tobs.id_tipo_observacion
            WHERE o.id_expediente = e.id_expediente
            AND o.atendido = false
            AND tobs.tipo_observacion != 'Nota'
        ) AS tiene_observacion_pendiente
    FROM ${SCHEMAS.TITULACION}.expedientes e
    JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
    JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita
    JOIN ${SCHEMAS.ACADEMICO}.carrera car ON c.id_carrera = car.id
    LEFT JOIN ${SCHEMAS.TITULACION}.modalidades m ON e.id_modalidad = m.id_modalidad
    LEFT JOIN ${SCHEMAS.TITULACION}.usuarios ur ON e.id_responsable = ur.id_usuario
    LEFT JOIN ${SCHEMAS.TITULACION}.revision r_ofic ON e.id_rev_ofic = r_ofic.id_revision
    LEFT JOIN ${SCHEMAS.TITULACION}.revision r_jefe ON e.id_rev_jefe = r_jefe.id_revision
    LEFT JOIN ${SCHEMAS.TITULACION}.revision r_acad ON e.id_rev_acad = r_acad.id_revision
    LEFT JOIN ${SCHEMAS.TITULACION}.historial_expedientes he ON e.id_expediente = he.id_expediente
    ${whereString}
    GROUP BY 
        e.id_expediente, a.id, c.id_carrera, a.nombre, a.primer_apellido, a.segundo_apellido,
        car.id, car.nombre, m.tipo, e.id_status, m.nombre, 
        e.id_rev_ofic, e.id_rev_jefe, e.id_rev_acad,
        r_ofic.rev_estatus, r_jefe.rev_estatus, r_acad.rev_estatus,
        ur.nombre, ur.apellido_paterno, m.id_modalidad
    ORDER BY e.fecha_inicio DESC, e.id_expediente
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      queryParams
    );

    const countQuery = `
      SELECT COUNT(DISTINCT e.id_expediente) as count
      FROM ${SCHEMAS.TITULACION}.expedientes e
      JOIN public.citas ci ON e.id_cita = ci.id_cita
      JOIN public.alumno a ON ci.id_alumno = a.id
      JOIN public.carrera car ON ci.id_carrera = car.id
      ${whereString}
    `;

    const total = await fastify.pg.query(countQuery, params);

    return { 
      modalidadTres: modalidadTresResult.rows, 
      total: total.rows[0].count, 
      modalidades: modalidadesResult.rows, 
      responsables: responsablesResult.rows,
      revisiones: revisionesResult.rows };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener las Modalidades Tres");
  }
}