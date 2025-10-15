import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";

export async function obtener_observaciones(fastify: FastifyInstance, id_alumno: string, page: number, limit: number): Promise<any> {
  try {
    const offset = (page - 1) * limit;

    const result = await fastify.pg.query(
      `SELECT 
        o.id_observacion,
        to_char(o.fecha_hora, 'YYYY-MM-DD') AS fecha,
        to_char(o.fecha_hora, 'HH24:MI') AS hora,
        a.id AS numero_cuenta,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) AS nombre_completo,
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS usuario_asignado,
        COALESCE(t_obs.tipo_observacion, 'Nota') as tipo_observacion,
        o.detalle,
        o.atendido,
        'Observaciones' AS estatus,
        u.nombre || ' ' || u.apellido_paterno AS atendido_por,
        he.comentario AS accion_historial
      FROM ${SCHEMAS.TITULACION}.observaciones o 
      LEFT JOIN ${SCHEMAS.TITULACION}.citas c ON o.id_cita = c.id_cita
      LEFT JOIN ${SCHEMAS.TITULACION}.tipo_observaciones t_obs ON o.id_tipo_observacion = t_obs.id_tipo_observacion
      LEFT JOIN ${SCHEMAS.TITULACION}.usuarios u ON c.id_receptor = u.id_usuario
      LEFT JOIN LATERAL (
          SELECT he.comentario FROM ${SCHEMAS.TITULACION}.historial_expedientes he
          WHERE he.id_expediente = o.id_expediente 
          ORDER BY he.fecha_hora DESC
          LIMIT 1
      ) he ON true
      JOIN ${SCHEMAS.TITULACION}.expedientes e ON o.id_expediente = e.id_expediente
      JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
      LEFT JOIN ${SCHEMAS.TITULACION}.usuarios ur ON e.id_responsable = ur.id_usuario
      WHERE e.id_alumno = $1
      ORDER BY o.fecha_hora DESC
      LIMIT $2 OFFSET $3;`,
      [id_alumno, limit, offset]
    );

    const countResult = await fastify.pg.query(
      `SELECT COUNT(*) FROM ${SCHEMAS.TITULACION}.observaciones o
       JOIN ${SCHEMAS.TITULACION}.expedientes e ON o.id_expediente = e.id_expediente
       WHERE e.id_alumno = $1`,
      [id_alumno]
    );

    return { observaciones: result.rows, total: parseInt(countResult.rows[0].count, 10) };
  } catch (error) {
    console.error("Error al obtener observaciones:", error);
    throw error; // Re-lanzar el error para que el manejador de errores de la ruta lo capture
  }
}

export async function agregar_observacion(fastify: FastifyInstance, id_expediente: number, id_tipo_observacion: number, detalle: string): Promise<void> {
  try {
    await fastify.pg.query(
      `INSERT INTO ${SCHEMAS.TITULACION}.observaciones (id_expediente, id_tipo_observacion, detalle, fecha_hora, atendido)
       VALUES ($1, $2, $3, NOW(), false)`,
      [id_expediente, id_tipo_observacion, detalle]
    );
  } catch (error) {
    console.error("Error al agregar la observación:", error);
    throw new Error("Error al agregar la observación");
  }
}

export async function agregar_observacion_para_alumno(fastify: FastifyInstance, id_alumno: string, id_tipo_observacion: number, detalle: string): Promise<void> {
    let id_expediente;
    try {
        // Verificar si ya existe un expediente para el alumno
        const expedienteExistente = await fastify.pg.query(`SELECT id_expediente FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_alumno = $1`, [id_alumno]);

        if (expedienteExistente.rows.length > 0) {
            id_expediente = expedienteExistente.rows[0].id_expediente;
        } else {
            // Si no existe, crear un nuevo expediente
            const nuevoExpediente = await fastify.pg.query(
                `INSERT INTO ${SCHEMAS.TITULACION}.expedientes (id_alumno, id_status) VALUES ($1, $2) RETURNING id_expediente`,
                [id_alumno, 2] // 2 es el id_status para 'Nuevas Solicitudes'
            );
            id_expediente = nuevoExpediente.rows[0].id_expediente;
        }

        // Agregar la observación
        await agregar_observacion(fastify, id_expediente, id_tipo_observacion, detalle);

        // Si la observación no es de tipo "Nota", actualizar la revisión académica
        const tipoObsResult = await fastify.pg.query(`SELECT tipo_observacion FROM ${SCHEMAS.TITULACION}.tipo_observaciones WHERE id_tipo_observacion = $1`, [id_tipo_observacion]);
        if (tipoObsResult.rows.length > 0 && tipoObsResult.rows[0].tipo_observacion !== 'Nota') {
            await fastify.pg.query(`UPDATE ${SCHEMAS.TITULACION}.expedientes SET id_rev_acad = 2 WHERE id_expediente = $1`, [id_expediente]);
        }

    } catch (error) {
        console.error("Error al agregar la observación para el alumno:", error);
        throw new Error("Error al agregar la observación para el alumno");
    }
}

export async function marcar_observacion_atendida(fastify: FastifyInstance, id_observacion: number, atendido: boolean): Promise<void> {
  try {
    await fastify.pg.query(
      `UPDATE ${SCHEMAS.TITULACION}.observaciones SET atendido = $1 WHERE id_observacion = $2`,
      [atendido, id_observacion]
    );
  } catch (error) {
    
    throw new Error("Error al actualizar la observación");
  }
}

export async function obtener_todas_observaciones(
  fastify: FastifyInstance, 
  page: number, 
  limit: number,
  filters: { cuenta?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string, tipo_observacion?: string }
): Promise<any> {
  try {
    const offset = (page - 1) * limit;

    let whereClauses: string[] = [];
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
    if (filters.tipo_observacion) {
      whereClauses.push(`o.id_tipo_observacion = $${paramIndex++}`);
      params.push(filters.tipo_observacion);
    }

    const whereString = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const queryParams = [...params, limit, offset];

    const query = 
      `SELECT 
        o.id_observacion,
        to_char(o.fecha_hora, 'YYYY-MM-DD') AS fecha,
        to_char(o.fecha_hora, 'HH24:MI') AS hora,
        a.id AS numero_cuenta,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) AS nombre_completo,
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS usuario_asignado,
        COALESCE(t_obs.tipo_observacion, 'Nota') as tipo_observacion,
        o.detalle,
        o.atendido,
        'Observaciones' AS estatus,
        u.nombre || ' ' || u.apellido_paterno AS atendido_por,
        he.comentario AS accion_historial
      FROM ${SCHEMAS.TITULACION}.observaciones o 
      LEFT JOIN ${SCHEMAS.TITULACION}.citas c ON o.id_cita = c.id_cita
      LEFT JOIN ${SCHEMAS.TITULACION}.tipo_observaciones t_obs ON o.id_tipo_observacion = t_obs.id_tipo_observacion
      LEFT JOIN ${SCHEMAS.TITULACION}.usuarios u ON c.id_receptor = u.id_usuario
      LEFT JOIN LATERAL (
          SELECT comentario FROM ${SCHEMAS.TITULACION}.historial_expedientes he
          WHERE he.id_expediente = o.id_expediente
          ORDER BY fecha_hora DESC
          LIMIT 1
      ) he ON true
      JOIN ${SCHEMAS.TITULACION}.expedientes e ON o.id_expediente = e.id_expediente
      JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
      LEFT JOIN ${SCHEMAS.TITULACION}.citas ci ON e.id_cita = ci.id_cita
      LEFT JOIN ${SCHEMAS.ACADEMICO}.carrera car ON ci.id_carrera = car.id
      LEFT JOIN ${SCHEMAS.TITULACION}.usuarios ur ON e.id_responsable = ur.id_usuario
      ${whereString}
      ORDER BY o.fecha_hora DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2};`;

    const result = await fastify.pg.query(query, queryParams);

    const countResult = await fastify.pg.query(
      `SELECT COUNT(*) 
       FROM ${SCHEMAS.TITULACION}.observaciones o
       JOIN ${SCHEMAS.TITULACION}.expedientes e ON o.id_expediente = e.id_expediente
       JOIN ${SCHEMAS.ACADEMICO}.alumno a ON e.id_alumno = a.id
       LEFT JOIN ${SCHEMAS.TITULACION}.citas ci ON e.id_cita = ci.id_cita
       LEFT JOIN ${SCHEMAS.ACADEMICO}.carrera car ON ci.id_carrera = car.id
       LEFT JOIN ${SCHEMAS.TITULACION}.tipo_observaciones t_obs ON o.id_tipo_observacion = t_obs.id_tipo_observacion
       ${whereString}`,
      params
    );

    return { observaciones: result.rows, total: parseInt(countResult.rows[0].count, 10) };
  } catch (error) {
    
    throw new Error(`Error al obtener todas las observaciones: ${error}`);
  }
}
