import { FastifyInstance } from "fastify";
import { getIdByFullName } from "./userService";

export async function searchExpedientes(
  fastify: FastifyInstance,
  criteria: { id_alumno?: string, nombre?: string, primer_apellido?: string, segundo_apellido?: string, carrera?: string, id_status?: string, modalidad?: string, id_responsable?: string, con_observaciones?: string, con_examen?: string, estado_general?: string }
): Promise<any[]> {
  try {
    let query = `
      SELECT
        e.id_expediente,
        e.id_status,
        a.id as id_alumno,
        CONCAT(a.nombre, ' ', a.primer_apellido, ' ', a.segundo_apellido) as nombre_completo,
        CONCAT(c.id, ' - ', c.nombre) as carrera,
        s.tipo_status as estatus_actual,
        m.nombre as modalidad,
        m.tipo as opcion_titulacion,
        CONCAT(u.nombre, ' ', u.apellido_paterno) as usuario_encargado,
        EXISTS (SELECT 1 FROM public.observaciones o WHERE o.id_expediente = e.id_expediente AND o.atendido = false AND o.id_tipo_observacion != 1) as tiene_observaciones_pendientes,
        EXISTS (SELECT 1 FROM public.examen_profesional ep WHERE ep.id_examen = e.id_examen AND ep.fecha_examen IS NOT NULL AND ep.aprobacion IS NOT TRUE) as tiene_examen_pendiente
      FROM public.expedientes e
      JOIN public.citas ci ON e.id_cita = ci.id_cita
      JOIN public.alumno a ON ci.id_alumno = a.id
      JOIN public.carrera c ON ci.id_carrera = c.id
      LEFT JOIN public.modalidades m ON e.id_modalidad = m.id_modalidad
      LEFT JOIN public.status s ON e.id_status = s.id_status
      LEFT JOIN public.usuarios u ON e.id_responsable = u.id_usuario
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (criteria.id_alumno) {
      query += ` AND a.id = $${paramIndex++}`;
      params.push(criteria.id_alumno);
    }
    if (criteria.nombre) {
      query += ` AND a.nombre ILIKE $${paramIndex++}`;
      params.push(`%${criteria.nombre}%`);
    }
    if (criteria.primer_apellido) {
      query += ` AND a.primer_apellido ILIKE $${paramIndex++}`;
      params.push(`%${criteria.primer_apellido}%`);
    }
    if (criteria.segundo_apellido) {
      query += ` AND a.segundo_apellido ILIKE $${paramIndex++}`;
      params.push(`%${criteria.segundo_apellido}%`);
    }
    if (criteria.carrera) {
      query += ` AND c.id = $${paramIndex++}`;
      params.push(criteria.carrera);
    }
    if (criteria.id_status) {
      // Se busca una coincidencia exacta para cualquier estatus seleccionado.
      query += ` AND e.id_status = $${paramIndex++}`;
      params.push(criteria.id_status);
    }
    if (criteria.modalidad) {
      query += ` AND m.nombre = $${paramIndex++}`;
      params.push(criteria.modalidad);
    }
    if (criteria.id_responsable) {
      query += ` AND e.id_responsable = $${paramIndex++}`;
      params.push(criteria.id_responsable);
    }
    if (criteria.con_observaciones) {
        query += ` AND EXISTS (SELECT 1 FROM public.observaciones o WHERE o.id_expediente = e.id_expediente AND o.atendido = false AND o.id_tipo_observacion != 1)`
    }
    if (criteria.con_examen) {
        query += ` AND EXISTS (SELECT 1 FROM public.examen_profesional ep WHERE ep.id_examen = e.id_examen AND ep.aprobacion IS NULL)`
    }
    if (criteria.estado_general) {
        if (criteria.estado_general === 'en_proceso') {
            query += ` AND e.id_status NOT IN (10, 11)`;
        } else if (criteria.estado_general === 'finalizado') {
            query += ` AND e.id_status = 10`;
        } else if (criteria.estado_general === 'cancelado') {
            query += ` AND e.id_status = 11`;
        }
    }

    query += ` LIMIT 40`;

    const result = await fastify.pg.query(query, params);
    return result.rows;
  } catch (error) {
    console.error(error);
    throw new Error("Error al buscar expedientes");
  }
}


export async function getExpedienteById(fastify: FastifyInstance, id_expediente: number): Promise<any> {
  try {
    const expedienteQuery = `
      SELECT
        e.*
        a.nombre as nombre_alumno,
        a.primer_apellido,
        a.segundo_apellido,
        c.nombre as nombre_carrera,
        m.nombre as nombre_modalidad,
        s.tipo_status as estatus,
        u.nombre as nombre_responsable
      FROM public.expedientes e
      LEFT JOIN public.citas ci ON e.id_cita = ci.id_cita
      LEFT JOIN public.alumno a ON ci.id_alumno = a.id
      LEFT JOIN public.carrera c ON ci.id_carrera = c.id
      LEFT JOIN public.modalidades m ON e.id_modalidad = m.id_modalidad
      LEFT JOIN public.status s ON e.id_status = s.id_status
      LEFT JOIN public.usuarios u ON e.id_responsable = u.id_usuario
      WHERE e.id_expediente = $1
    `;
    const expedienteResult = await fastify.pg.query(expedienteQuery, [id_expediente]);
    if (expedienteResult.rowCount === 0) {
      return null;
    }
    const expediente = expedienteResult.rows[0];

    // Get revision details
    if (expediente.id_rev_ofic) {
      const revOficResult = await fastify.pg.query(`SELECT rev_estatus FROM public.revision WHERE id_revision = $1`, [expediente.id_rev_ofic]);
      expediente.rev_ofic_estatus = revOficResult.rows[0]?.rev_estatus;
    }
    if (expediente.id_rev_jefe) {
      const revJefeResult = await fastify.pg.query(`SELECT rev_estatus FROM public.revision WHERE id_revision = $1`, [expediente.id_rev_jefe]);
      expediente.rev_jefe_estatus = revJefeResult.rows[0]?.rev_estatus;
    }
    if (expediente.id_rev_acad) {
      const revAcadResult = await fastify.pg.query(`SELECT rev_estatus FROM public.revision WHERE id_revision = $1`, [expediente.id_rev_acad]);
      expediente.rev_acad_estatus = revAcadResult.rows[0]?.rev_estatus;
    }

    // Get examen profesional details
    if (expediente.id_examen) {
      const examenResult = await fastify.pg.query(`SELECT * FROM public.examen_profesional WHERE id_examen = $1`, [expediente.id_examen]);
      expediente.examen_profesional = examenResult.rows[0];
    }

    // Get historial
    const historialResult = await fastify.pg.query(`SELECT * FROM public.historial_expedientes WHERE id_expediente = $1 ORDER BY fecha_hora DESC`, [expediente.id_expediente]);
    expediente.historial = historialResult.rows;

    // Get observaciones
    const observacionesResult = await fastify.pg.query(`SELECT * FROM public.observaciones WHERE id_expediente = $1 ORDER BY fecha_hora DESC`, [expediente.id_expediente]);
    expediente.observaciones = observacionesResult.rows;

    return expediente;

  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener el expediente");
  }
}

export async function actualizar_expediente(fastify: FastifyInstance, id_expediente: number, id_modalidad: number | null, responsable: string | null, id_rev_ofic: number | null, id_rev_jefe: number | null, id_rev_acad: number | null, comentario: string | null, id_usuario_accion: number, fecha_examen?: string, aprobacion?: boolean, id_tipo_observacion?: number, liberado?: boolean, impresion_acta?: boolean, dgae?: boolean): Promise<void> {
  console.log('actualizar_expediente called with:', { id_expediente, id_modalidad, responsable });
  try {
    let id_responsable = null;
    if (responsable && responsable.trim() !== '') {
      id_responsable = await getIdByFullName(fastify, responsable); // Esto puede ser null si no se encuentra
      if (!id_responsable) {
        throw new Error(`Responsable con nombre "${responsable}" no encontrado.`);
      }
    }

    // Si se proporcionan datos del examen, actualizamos la tabla examen_profesional
    if (fecha_examen || typeof aprobacion === 'boolean') {
        const expedienteResult = await fastify.pg.query(`SELECT id_examen, id_alumno FROM public.expedientes WHERE id_expediente = $1`, [id_expediente]);
        
        if (expedienteResult.rowCount > 0) {
            let id_examen = expedienteResult.rows[0].id_examen;
            const id_alumno_exp = expedienteResult.rows[0].id_alumno;

            // Si no hay un examen asociado, lo creamos.
            if (!id_examen) {
                console.log(`No se encontró id_examen para el expediente ${id_expediente}. Creando uno nuevo.`);
                const nuevoExamenResult = await fastify.pg.query(
                    `INSERT INTO public.examen_profesional (id_exa_alumno, fecha_examen, aprobacion) VALUES ($1, $2, $3) RETURNING id_examen`,
                    [id_alumno_exp, fecha_examen || null, aprobacion]
                );
                id_examen = nuevoExamenResult.rows[0].id_examen;
                // Asociamos el nuevo examen al expediente
                await fastify.pg.query(`UPDATE public.expedientes SET id_examen = $1 WHERE id_expediente = $2`, [id_examen, id_expediente]);
            }
            await fastify.pg.query(`UPDATE public.examen_profesional SET fecha_examen = $1, aprobacion = $2 WHERE id_examen = $3`, [fecha_examen || null, aprobacion, id_examen]);
        }
    }

    // Obtener estado actual para generar el comentario
    const expedienteActual = await fastify.pg.query(`SELECT * FROM public.expedientes WHERE id_expediente = $1`, [id_expediente]);
    if (expedienteActual.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }
    const { id_alumno, id_cita, id_status: estatus_anterior, id_modalidad: id_modalidad_anterior, id_responsable: id_responsable_anterior, id_rev_ofic: id_rev_ofic_anterior, id_rev_jefe: id_rev_jefe_anterior, id_rev_acad: id_rev_acad_anterior } = expedienteActual.rows[0];

    // --- VALIDACIÓN DE OBSERVACIONES PENDIENTES ---
    // Si se están marcando las 3 revisiones como "Correcto" (ID 1)
    if (id_rev_ofic === 1 && id_rev_jefe === 1 && id_rev_acad === 1) {
      const obsPendientesResult = await fastify.pg.query(
        `SELECT t_obs.tipo_observacion
         FROM public.observaciones o
         JOIN public.tipo_observaciones t_obs ON o.id_tipo_observacion = t_obs.id_tipo_observacion
         WHERE o.id_expediente = $1 AND o.atendido = false AND o.id_tipo_observacion != 1
         LIMIT 1`,
        [id_expediente]
      );

      if (obsPendientesResult.rowCount > 0) {
        const tipoObservacionPendiente = obsPendientesResult.rows[0].tipo_observacion;
        throw new Error(`Hay Observaciones del Tipo "${tipoObservacionPendiente}" sin revisar, para poder avanzar al siguiente paso es necesario revisar y ATENDER las observaciones pendientes.`);
      }
    }

    // --- VALIDACIÓN DE RESPONSABLE ---
    // Si un expediente ya está en una etapa posterior a "Nuevas Solicitudes" (id_status > 2),
    // no debe permitirse que se quede sin responsable.
    const proximoResponsable = id_responsable ?? id_responsable_anterior;
    if (estatus_anterior > 2 && !proximoResponsable) {
        // Se está intentando quitar el responsable de un expediente que ya está en proceso.
        throw new Error("No se puede quitar el responsable de un expediente que ya está en una etapa avanzada. Por favor, asigne un responsable.");
    }
    // --- FIN DE VALIDACIÓN ---

    // Determinar el nuevo estatus si cambia la forma de titulación
    let nuevoEstatusId = estatus_anterior;

    // Lógica para avanzar de "Nuevas Solicitudes" a una modalidad de titulación.
    // Este bloque es exclusivo para expedientes que provienen de "Nuevas Solicitudes".
    if (estatus_anterior === 2) {
      const proximaModalidad = id_modalidad ?? id_modalidad_anterior;
      const proximoResponsable = id_responsable ?? id_responsable_anterior;

      if (proximaModalidad && proximoResponsable) {
        const modalidadIds: { [key: string]: number[] } = {
          '1': [1, 74, 81, 127],
          '2': [6, 7, 10, 5, 8, 279],
          '3': [9, 278, 282, 280]
        };

        if (modalidadIds['1'].includes(proximaModalidad)) {
          nuevoEstatusId = 3; // Modalidad 1
        } else if (modalidadIds['2'].includes(proximaModalidad)) {
          nuevoEstatusId = 4; // Modalidad 2
        } else if (modalidadIds['3'].includes(proximaModalidad)) {
          nuevoEstatusId = 5; // Modalidad 3
        } else {
          nuevoEstatusId = 2; // Si la modalidad no coincide, permanece en Nuevas Solicitudes
        }
      } else {
        nuevoEstatusId = 2; // Permanece en Nuevas Solicitudes
      }
    } else {
      // Para todos los demás estados, se aplica la lógica secuencial de actualización de estatus.
      const revisionActual = id_rev_ofic ?? id_rev_ofic_anterior;
      if (revisionActual && ![6, 7, 8, 9, 10, 11].includes(estatus_anterior)) {
        const revisionRes = await fastify.pg.query(`SELECT rev_estatus FROM public.revision WHERE id_revision = $1`, [revisionActual]);
        if (revisionRes.rowCount > 0) {
          const nuevoEstatusTexto = revisionRes.rows[0].rev_estatus;
          const statusRes = await fastify.pg.query(`SELECT id_status FROM public.status WHERE tipo_status = $1`, [nuevoEstatusTexto]);
          if (statusRes.rowCount > 0) {
            nuevoEstatusId = statusRes.rows[0].id_status;
          }
        }
      }

      const revOficFinal = id_rev_ofic ?? id_rev_ofic_anterior;
      const revJefeFinal = id_rev_jefe ?? id_rev_jefe_anterior;
      const revAcadFinal = id_rev_acad ?? id_rev_acad_anterior;

      if (revOficFinal === 1 && revJefeFinal === 1 && revAcadFinal === 1 && ![6, 7, 8].includes(estatus_anterior)) {
        nuevoEstatusId = 6; // ID para 'Liberados'
      }

      if (liberado === true && estatus_anterior === 6) {
        const modalidadIds: { [key: string]: number[] } = {
          '1': [1, 74, 81, 127],
          '2': [6, 7, 10, 5, 8, 279],
          '3': [9, 278, 282, 280]
        };
        if (id_modalidad_anterior && modalidadIds['1'].includes(id_modalidad_anterior)) {
          nuevoEstatusId = 7; // Examen Profesional
        } else if (id_modalidad_anterior && (modalidadIds['2'].includes(id_modalidad_anterior) || modalidadIds['3'].includes(id_modalidad_anterior))) {
          nuevoEstatusId = 8; // Impresión de Acta
        }
      } else if (typeof liberado === 'boolean' && liberado === false) {
        nuevoEstatusId = 6; // Revertir a Liberado
      }

      if (impresion_acta === true && estatus_anterior === 8) {
        nuevoEstatusId = 9; // Envío DGAE
      } else if (impresion_acta === false && estatus_anterior === 9) {
        nuevoEstatusId = 8; // Revertir a Impresión de Acta
      }

      if (dgae === true && estatus_anterior === 9) {
        nuevoEstatusId = 10; // Finalizados
      } else if (dgae === false && estatus_anterior === 10) {
        nuevoEstatusId = 9; // Revertir a Envío DGAE
      }

      if (aprobacion === true) {
        nuevoEstatusId = 8; // ID para 'Impresión de Acta'
      }
    }


      // Para todos los demás estados, se aplica la lógica secuencial de actualización de estatus.
      const revisionActual = id_rev_ofic ?? id_rev_ofic_anterior;
      if (revisionActual && ![6, 7, 8, 9, 10, 11].includes(estatus_anterior)) {
        const revisionRes = await fastify.pg.query(`SELECT rev_estatus FROM public.revision WHERE id_revision = $1`, [revisionActual]);
        if (revisionRes.rowCount > 0) {
          const nuevoEstatusTexto = revisionRes.rows[0].rev_estatus;
          const statusRes = await fastify.pg.query(`SELECT id_status FROM public.status WHERE tipo_status = $1`, [nuevoEstatusTexto]);
          if (statusRes.rowCount > 0) {
            nuevoEstatusId = statusRes.rows[0].id_status;
          }
        }
      }

      const revOficFinal = id_rev_ofic ?? id_rev_ofic_anterior;
      const revJefeFinal = id_rev_jefe ?? id_rev_jefe_anterior;
      const revAcadFinal = id_rev_acad ?? id_rev_acad_anterior;

      if (revOficFinal === 1 && revJefeFinal === 1 && revAcadFinal === 1 && ![6, 7, 8].includes(estatus_anterior)) {
        nuevoEstatusId = 6; // ID para 'Liberados'
      }

      if (liberado === true && estatus_anterior === 6) {
        const modalidadIds: { [key: string]: number[] } = {
          '1': [1, 74, 81, 127],
          '2': [6, 7, 10, 5, 8, 279],
          '3': [9, 278, 282, 280]
        };
        if (id_modalidad_anterior && modalidadIds['1'].includes(id_modalidad_anterior)) {
          nuevoEstatusId = 7; // Examen Profesional
        } else if (id_modalidad_anterior && (modalidadIds['2'].includes(id_modalidad_anterior) || modalidadIds['3'].includes(id_modalidad_anterior))) {
          nuevoEstatusId = 8; // Impresión de Acta
        }
      } else if (typeof liberado === 'boolean' && liberado === false) {
        nuevoEstatusId = 6; // Revertir a Liberado
      }

      if (impresion_acta === true && estatus_anterior === 8) {
        nuevoEstatusId = 9; // Envío DGAE
      } else if (impresion_acta === false && estatus_anterior === 9) {
        nuevoEstatusId = 8; // Revertir a Impresión de Acta
      }

      if (dgae === true && estatus_anterior === 9) {
        nuevoEstatusId = 10; // Finalizados
      } else if (dgae === false && estatus_anterior === 10) {
        nuevoEstatusId = 9; // Revertir a Envío DGAE
      }

      if (aprobacion === true) {
        nuevoEstatusId = 8; // ID para 'Impresión de Acta'
      }

    // Desde la tabla de Examen Profesional, solo se actualiza la modalidad.
    // Los demás campos como responsable o revisiones se manejan en otras tablas.
    const result = await fastify.pg.query(
      `UPDATE public.expedientes 
       SET 
         id_modalidad = COALESCE($1, id_modalidad),
         id_responsable = COALESCE($2, id_responsable),
         id_rev_ofic = COALESCE($3, id_rev_ofic),
         id_rev_jefe = COALESCE($4, id_rev_jefe),
         id_rev_acad = COALESCE($5, id_rev_acad),
         id_status = $7, -- Aquí se guarda el ID numérico
         liberado = COALESCE($8, liberado),
         impresion_acta = COALESCE($9, impresion_acta),
         dgae = COALESCE($10, dgae),
         fecha_fin = CASE WHEN $7 IN (10, 11) AND fecha_fin IS NULL THEN NOW() ELSE fecha_fin END
       WHERE id_expediente = $6
       RETURNING *`,
      [id_modalidad, id_responsable, id_rev_ofic, id_rev_jefe, id_rev_acad, id_expediente, nuevoEstatusId, liberado, impresion_acta, dgae]
    );

    if (result.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }

    // Generar comentario detallado para el historial
    const cambios = [];
    if (id_modalidad && id_modalidad !== id_modalidad_anterior) {
      const res = await fastify.pg.query(`SELECT nombre FROM public.modalidades WHERE id_modalidad = $1`, [id_modalidad]);
      cambios.push(`Opción de Titulación actualizada a: '${res.rows[0].nombre}'`);
    }
    if (id_responsable && id_responsable !== id_responsable_anterior) {
      cambios.push(`Responsable actualizado a: '${responsable}'`);
    }
    if (id_rev_ofic && id_rev_ofic !== id_rev_ofic_anterior) {
      const res = await fastify.pg.query(`SELECT rev_estatus FROM public.revision WHERE id_revision = $1`, [id_rev_ofic]);
      cambios.push(`Estatus actualizado a: '${res.rows[0].rev_estatus}'`);
    }
    if (id_rev_jefe && id_rev_jefe !== id_rev_jefe_anterior) {
      const res = await fastify.pg.query(`SELECT rev_estatus FROM public.revision WHERE id_revision = $1`, [id_rev_jefe]);
      cambios.push(`Revisión Jefe actualizada a: '${res.rows[0].rev_estatus}'`);
    }
    if (id_rev_acad && id_rev_acad !== id_rev_acad_anterior) {
      const res = await fastify.pg.query(`SELECT rev_estatus FROM public.revision WHERE id_revision = $1`, [id_rev_acad]);
      cambios.push(`Revisión Académica actualizada a: '${res.rows[0].rev_estatus}'`);
    }
    if (liberado === true && estatus_anterior === 6) {
      cambios.push(`Expediente liberado, avanzando a siguiente etapa.`);
    }
    if (impresion_acta === true && estatus_anterior === 8) {
      cambios.push(`Impresión de Acta marcada, avanzando a Envío DGAE.`);
    }
    if (dgae === true && estatus_anterior === 9) {
      cambios.push(`Envío a DGAE marcado, expediente finalizado.`);
    }
    if (aprobacion === true && estatus_anterior === 7) {
      cambios.push(`Examen Profesional aprobado, avanzando a Impresión de Acta.`);
    }

    if (nuevoEstatusId !== estatus_anterior) {
      cambios.push(`Estatus del expediente cambió a '${(await fastify.pg.query(`SELECT tipo_status FROM public.status WHERE id_status = $1`, [nuevoEstatusId])).rows[0].tipo_status}'.`);
    }

    // Si hay cambios o un comentario, se registra en el historial.
    if (cambios.length > 0 || (comentario && comentario.trim())) {
      let comentarioHistorial = `${cambios.join(', ')}.`;
      if (comentario && comentario.trim()) {
        // Si solo hay comentario, se usa solo ese. Si hay cambios, se anexa.
        comentarioHistorial = cambios.length > 0 ? `${comentarioHistorial} Comentario adicional: '${comentario.trim()}'.` : comentario.trim();
      }

      // Obtener el texto del estatus anterior para el historial usando el id_status guardado
      let estatusAnteriorTexto = 'Desconocido';
      const estatusAnteriorRes = await fastify.pg.query(`SELECT tipo_status FROM public.status WHERE id_status = $1`, [estatus_anterior]);
      if (estatusAnteriorRes.rowCount > 0) {
        estatusAnteriorTexto = estatusAnteriorRes.rows[0].tipo_status;
      }

      await fastify.pg.query(
        `INSERT INTO public.historial_expedientes (id_expediente, id_alumno, comentario, id_usuario_accion, campo_status)
         VALUES ($1, $2, $3, $4, $5)`,
        [id_expediente, id_alumno, comentarioHistorial, id_usuario_accion, estatusAnteriorTexto]
      );
    }

    // Si se proporcionó un comentario, guardarlo también en la tabla de observaciones
    if (comentario && comentario.trim()) {
      await fastify.pg.query(
        `INSERT INTO public.observaciones (id_expediente, id_cita, fecha_hora, id_tipo_observacion, detalle, atendido) VALUES ($1, $2, NOW(), $3, $4, false)`,
        [id_expediente, id_cita, id_tipo_observacion, comentario.trim()]
      );

      // Si la observación no es de tipo "Nota" (ID 1), actualizar la revisión académica a "En revisión" (ID 2)
      if (id_tipo_observacion && id_tipo_observacion !== 1) {
        await fastify.pg.query(
          `UPDATE public.expedientes SET id_rev_acad = 2 WHERE id_expediente = $1`,
          [id_expediente]
        );
      }
    }

  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : "Error al actualizar el expediente";
    throw new Error(errorMessage);
  }
}

export async function agregar_observacion_expediente_con_usuario(db: any, id_expediente: number, comentario: string, id_usuario: number): Promise<any> {
  try {
    const expedienteResult = await db.query(`SELECT id_alumno, id_cita FROM public.expedientes WHERE id_expediente = $1`, [id_expediente]);
    if (expedienteResult.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }
    const id_alumno = expedienteResult.rows[0].id_alumno;
    const id_cita = expedienteResult.rows[0].id_cita;

    // También insertamos en la tabla de observaciones para mantener la consistencia
    await db.query(
      `INSERT INTO public.observaciones (id_expediente, id_cita, fecha_hora, id_tipo_observacion, detalle, atendido) VALUES ($1, $2, NOW(), 1, $3, false)`, // id_tipo_observacion = 1 para 'Nota'
      [id_expediente, id_cita, comentario]
    );

    const result = await db.query(
      `INSERT INTO public.historial_expedientes (id_expediente, id_alumno, comentario, id_usuario_accion, campo_status)
       VALUES ($1, $2, $3, $4, (SELECT s.tipo_status FROM public.status s JOIN public.expedientes e ON s.id_status = e.id_status WHERE e.id_expediente = $1))
       RETURNING id_historial`,
      [id_expediente, id_alumno, `Observación: ${comentario}`, id_usuario]
    );
    return result;
  } catch (error) {
    console.error("Error al agregar observación al expediente:", error);
    throw new Error("Error al agregar observación al expediente");
  }
}

export async function obtener_expedientes(
  fastify: FastifyInstance,
  page: number,
  limit: number,
  whereClause: string = '',
  selectFields: string[] = [],
  params: (string | number)[] = []
): Promise<{ expedientes: any; total: any; }> {
  try {
    const offset = (page - 1) * limit;

    const defaultFields = [
      'e.id_expediente', 'a.id AS cuenta',
      "CONCAT(a.nombre, ' ', a.primer_apellido, ' ', COALESCE(a.segundo_apellido, '')) AS nombre_completo",
      "CONCAT(car.id, ' - ', car.nombre) AS carrera",
      "COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS usuario", // Alias para el responsable
      "COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS responsable",
      "COALESCE(m.tipo, 'No asignada') AS opcion_titulacion",
      "to_char(e.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio",
      "to_char(e.fecha_fin, 'YYYY-MM-DD') AS fecha_fin",
      "COALESCE(m.nombre, 'Inicio de trámite') AS tipo_modalidad",
      `CONCAT(
        EXTRACT(YEAR FROM age(COALESCE(e.fecha_fin, NOW()), e.fecha_inicio)), 'a, ',
        EXTRACT(MONTH FROM age(COALESCE(e.fecha_fin, NOW()), e.fecha_inicio)), 'm, ',
        FLOOR(EXTRACT(DAY FROM age(COALESCE(e.fecha_fin, NOW()), e.fecha_inicio))), 'd'
      ) AS tiempo_total`,
      'a.id'
    ];

    const fieldsToSelect = [...defaultFields, ...selectFields].join(',\n');

    // Añadir JOIN dinámicamente si se necesitan campos de examen_profesional
    let dynamicJoins = '';
    if (selectFields.some(field => field.includes('ep.'))) {
      dynamicJoins = 'LEFT JOIN public.examen_profesional ep ON e.id_examen = ep.id_examen';
    }

    const queryParams = [...params];
    queryParams.push(limit, offset);

    const expedientesResult = await fastify.pg.query(
      {
        text: `SELECT
        ${fieldsToSelect},
        COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos
      FROM public.expedientes e 
      JOIN public.citas ci ON e.id_cita = ci.id_cita
      JOIN public.alumno a ON ci.id_alumno = a.id
      JOIN public.carrera car ON ci.id_carrera = car.id
      LEFT JOIN public.modalidades m ON e.id_modalidad = m.id_modalidad
      LEFT JOIN public.usuarios ur ON e.id_responsable = ur.id_usuario
      LEFT JOIN public.modalidades m_group ON e.id_modalidad = m_group.id_modalidad
      LEFT JOIN public.historial_expedientes he ON e.id_expediente = he.id_expediente
      ${dynamicJoins}
      ${whereClause}
      GROUP BY 
          e.id_expediente, a.id, a.nombre, a.primer_apellido, a.segundo_apellido,
          car.id, car.nombre, m.nombre, m.tipo, ur.nombre, ur.apellido_paterno, e.id_rev_ofic, e.id_rev_jefe, e.id_rev_acad ${dynamicJoins ? ', ep.id_examen' : ''}
      ORDER BY e.fecha_inicio DESC, e.id_expediente, a.id
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        values: queryParams
      }
    );

    const countQuery = `
      SELECT COUNT(DISTINCT e.id_expediente) as count 
      FROM public.expedientes e
      JOIN public.citas ci ON e.id_cita = ci.id_cita
      ${dynamicJoins}
      JOIN public.alumno a ON ci.id_alumno = a.id
      JOIN public.carrera car ON ci.id_carrera = car.id
      ${whereClause}
    `;

    const total = await fastify.pg.query(countQuery, params);

    return { 
      expedientes: expedientesResult.rows, 
      total: total.rows[0].count
    };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener los expedientes");
  }
}