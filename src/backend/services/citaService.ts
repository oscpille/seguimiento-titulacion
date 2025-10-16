import { FastifyInstance } from "fastify";
import { SCHEMAS } from "../config/config";


export async function crear_cita(fastify: FastifyInstance, id_alumno: string, fecha_hora: string, id_carrera: number): Promise<any> {
  try {
    const citaResult = await fastify.pg.query(
      `INSERT INTO ${SCHEMAS.TITULACION}.citas (id_alumno, fecha_hora, asistencia, documentacion, id_carrera) VALUES ($1, $2, false, false, $3) RETURNING id_cita`,
      [id_alumno, fecha_hora, id_carrera]
    );

    await fastify.pg.query(
      `INSERT INTO ${SCHEMAS.TITULACION}.historial_expedientes (id_alumno, comentario, campo_status) VALUES ($1, 'Se ha registrado una nueva cita.', 'Cita')`,
      [id_alumno]
    );

    return citaResult.rows[0];
  } catch (error) {
    console.error("Error al crear la cita:", error);
    throw new Error("Error al crear la cita");
  }
}

export async function obtener_citas(
  fastify: FastifyInstance,
  limit: number = 10,
  page: number = 1,
  filters: { cuenta?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string } = {}
) {
  try {
    const offset = (page - 1) * limit;

    const whereConditions: string[] = ["(c.asistencia = false OR c.documentacion = false)"];
    const params: (string | number)[] = [];
    let paramIndex = 1;

    if (filters.cuenta) {
        whereConditions.push(`a.id ILIKE $${paramIndex++}`);
        params.push(`%${filters.cuenta}%`);
    }
    if (filters.nombre) {
        whereConditions.push(`a.nombre ILIKE $${paramIndex++}`);
        params.push(`%${filters.nombre}%`);
    }
    if (filters.primer_apellido) {
        whereConditions.push(`a.primer_apellido ILIKE $${paramIndex++}`);
        params.push(`%${filters.primer_apellido}%`);
    }
    if (filters.segundo_apellido) {
        whereConditions.push(`a.segundo_apellido ILIKE $${paramIndex++}`);
        params.push(`%${filters.segundo_apellido}%`);
    }
    if (filters.carrera) {
        whereConditions.push(`c.id_carrera = $${paramIndex++}`);
        params.push(filters.carrera);
    }
    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    const query = `
      SELECT 
        c.id_cita,
        e.id_expediente,
        to_char(c.fecha_hora, 'YYYY-MM-DD') AS fecha,
        to_char(c.fecha_hora, 'HH24:MI') AS "hora",
        a.id AS numero_cuenta,
        a.nombre || ' ' || a.primer_apellido || ' ' || COALESCE(a.segundo_apellido, '') AS nombre_alumno,
        CONCAT(car.id, ' - ', car.nombre) AS carrera,
        c.asistencia,
        COALESCE(u.nombre || ' ' || u.apellido_paterno, '') AS atendido_por,
        c.documentacion,
        COALESCE(string_agg(obs.detalle, ' | '), '') AS observaciones
      FROM ${SCHEMAS.TITULACION}.citas c
      JOIN ${SCHEMAS.ACADEMICO}.alumno a ON c.id_alumno = a.id
      JOIN ${SCHEMAS.ACADEMICO}.carrera car ON c.id_carrera = car.id
      LEFT JOIN ${SCHEMAS.TITULACION}.expedientes e ON a.id = e.id_alumno
      LEFT JOIN ${SCHEMAS.TITULACION}.usuarios u ON c.id_receptor = u.id_usuario
      LEFT JOIN ${SCHEMAS.TITULACION}.observaciones obs ON e.id_expediente = obs.id_expediente
      ${whereClause}
      GROUP BY 
        c.id_cita, e.id_expediente, c.fecha_hora, a.id, a.nombre, a.primer_apellido, a.segundo_apellido,
        car.id, car.nombre, c.asistencia, u.nombre, u.apellido_paterno, c.documentacion, c.id_carrera
      ORDER BY c.fecha_hora desc
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const queryParams = [...params, limit, offset];

    const countQuery = `SELECT COUNT(DISTINCT c.id_cita) FROM ${SCHEMAS.TITULACION}.citas c JOIN ${SCHEMAS.ACADEMICO}.alumno a ON c.id_alumno = a.id ${whereClause}`;

    const result = await fastify.pg.query(query, queryParams);
    const total = await fastify.pg.query(countQuery, params);

    return { citas: result.rows, total: total.rows[0].count };
  } catch (error) {
    console.error("Error al obtener citas:", error);
    throw new Error("Error al obtener citas");
  }
}

export async function actualizar_cita(fastify: FastifyInstance, cita: { id: number, asistencia: boolean, atentido_por: string, documentacion: boolean, observaciones: string, id_tipo_observacion?: number }): Promise<void> {
  const { asistencia, atentido_por, documentacion, observaciones, id } = cita;
  console.log("Updating cita with id:", id);
  try {
    // HACK: This is not ideal, but we need to get the user id from the name.
    // This assumes that the user name is unique.
    const userResult = await fastify.pg.query(
      `SELECT id_usuario FROM ${SCHEMAS.TITULACION}.usuarios WHERE lower(trim(nombre || ' ' || COALESCE(apellido_paterno, ''))) = lower(trim($1))`,
      [atentido_por.trim()]
    );

    let id_receptor = null;
    if (userResult.rowCount > 0) {
      id_receptor = userResult.rows[0].id_usuario;
    } else if (atentido_por && atentido_por.trim() !== '') {
      // Si se proporcionó un nombre pero no se encontró, lanzar un error.
      throw new Error(`El usuario "${atentido_por}" no fue encontrado.`);
    }

    const result = await fastify.pg.query(
      `UPDATE ${SCHEMAS.TITULACION}.citas SET asistencia = $1, id_receptor = $2, documentacion = $3 WHERE id_cita = $4`,
      [asistencia, id_receptor, documentacion, id]
    );

    if (result.rowCount === 0) {
      throw new Error('Cita no encontrada');
    }

    // Lógica de creación/obtención de expediente
    let id_expediente = null;
    let fueExpedienteNuevo = false;
    const citaResult = await fastify.pg.query(
      `SELECT id_alumno, id_carrera FROM ${SCHEMAS.TITULACION}.citas WHERE id_cita = $1`,
      [id]
    );
    const { id_alumno, id_carrera } = citaResult.rows[0];
    
    // 1. Buscar si ya existe un expediente para ESTA cita específica.
    let expedienteResult = await fastify.pg.query( // Se cambia para obtener también el status
      `SELECT id_expediente, id_status FROM ${SCHEMAS.TITULACION}.expedientes WHERE id_cita = $1`,
      [id]
    );

    if (expedienteResult.rowCount > 0) {
      id_expediente = expedienteResult.rows[0].id_expediente;
      const currentStatus = expedienteResult.rows[0].id_status;
      // Si el expediente ya existe con estatus 1 y ahora se cumplen las condiciones, se actualiza a estatus 2
      if (currentStatus === 1 && asistencia && documentacion) {
        await fastify.pg.query(`UPDATE ${SCHEMAS.TITULACION}.expedientes SET id_status = 2 WHERE id_expediente = $1`, [id_expediente]);
      }
    } else {
      // 2. Si no, buscar si existe un expediente para el alumno en la misma carrera.
      expedienteResult = await fastify.pg.query(
        `SELECT e.id_expediente, e.id_status FROM ${SCHEMAS.TITULACION}.expedientes e JOIN ${SCHEMAS.TITULACION}.citas c ON e.id_cita = c.id_cita WHERE e.id_alumno = $1 AND c.id_carrera = $2`,
        [id_alumno, id_carrera]
      );
      if (expedienteResult.rowCount > 0) {
        id_expediente = expedienteResult.rows[0].id_expediente;
        const currentStatus = expedienteResult.rows[0].id_status;
        // Misma lógica de actualización si se encuentra un expediente relacionado
        if (currentStatus === 1 && asistencia && documentacion) {
          await fastify.pg.query(`UPDATE ${SCHEMAS.TITULACION}.expedientes SET id_status = 2 WHERE id_expediente = $1`, [id_expediente]);
        }
      }
    }

    // 3. Si no existe expediente y se está realizando alguna acción (observación, asistencia, etc.), se crea uno.
    if (!id_expediente && (asistencia || documentacion || (observaciones && observaciones.trim()))) {
      const nuevoStatus = (asistencia && documentacion) ? 2 : 1; // Determina el estatus inicial
      const newExpedienteResult = await fastify.pg.query(
        `INSERT INTO ${SCHEMAS.TITULACION}.expedientes (id_alumno, id_cita, id_modalidad, fecha_inicio, id_status) VALUES ($1, $2, NULL, NOW(), $3) RETURNING id_expediente`,
        [id_alumno, id, nuevoStatus]
      );
      id_expediente = newExpedienteResult.rows[0].id_expediente;
      fueExpedienteNuevo = true;
    }

    // Generar y registrar el comentario detallado en el historial
    let comentarioHistorial = '';
    if (asistencia && documentacion) {
      comentarioHistorial = `El alumno asistió en tiempo y forma y se recibieron documentos.`;
      if (observaciones) {
        comentarioHistorial += ` Quien atendió dejó la nota: '${observaciones}'.`;
      } else {
        comentarioHistorial += ` Quien atendió no dejó comentario alguno.`;
      }
      if (fueExpedienteNuevo) {
        comentarioHistorial += ` Nueva Solicitud creada.`;
      }
    } else if (asistencia && !documentacion) {
      comentarioHistorial = `El alumno asiste pero no se reciben documentos.`;
      if (observaciones) {
        comentarioHistorial += ` Quien atendió dejó la nota: '${observaciones}'.`;
      }
      comentarioHistorial += ` Se espera una reagendación próxima.`;
    } else { // No asistió
      comentarioHistorial = `El alumno no asistió, no se recibieron documentos.`;
      if (observaciones) {
        comentarioHistorial += ` Se agregó el comentario: '${observaciones}'.`;
      }
      comentarioHistorial += ` Se espera una reagendación próxima.`;
    }

    // Si hay una observación, guardarla en la tabla de observaciones
    if (observaciones && observaciones.trim() && id_expediente) {
      await fastify.pg.query(
        `INSERT INTO ${SCHEMAS.TITULACION}.observaciones (id_expediente, id_cita, fecha_hora, id_tipo_observacion, detalle, atendido) VALUES ($1, $2, NOW(), $3, $4, false)`,
        [id_expediente, id, cita.id_tipo_observacion, observaciones.trim()]
      );
    }

    await fastify.pg.query(
      `INSERT INTO ${SCHEMAS.TITULACION}.historial_expedientes (id_expediente, id_alumno, comentario, id_usuario_accion, campo_status) VALUES ($1, $2, $3, $4, 'Cita')`,
      [id_expediente, id_alumno, comentarioHistorial, id_receptor]
    );

  } catch (error) {
    throw new Error('Error al actualizar la cita:' + error);
  }
}
