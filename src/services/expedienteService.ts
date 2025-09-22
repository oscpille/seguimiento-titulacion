import { FastifyInstance } from "fastify";
import { getIdByFullName } from "./userService";


const opcionesMap = new Map<string, number>([
    ['Tesis o Tesina y Exámen Profesional', 1],
    ['Tesina', 74],
    ['Tesis', 81],
    ['Investigación', 127],
    ['Actividad de Apoyo a la Docencia', 6],
    ['Trabajo Profesional', 7],
    ['Servicio Social', 10],
    ['Actividad de Investigación en su Alternativa de Tésis o Tesina', 279],
    ['Totalidad de Créditos y Alto Nivel Académico', 5],
    ['Estudios en Posgrado', 8],
    ['Ampliación y Profundización de Conocimientos', 9],
    ['Ampliación y Profundización de Conocimientos en su Alternativa de Cursos o Diplomados de Educación Continua', 278],
    ['Ampliación y Profundización de Conocimientos en su Alternativa de Semestre Adicional', 282],
    ['Actividad de Investigación en su Alternativa de Artículo Académico', 280],
]);


export async function actualizar_expediente(fastify: FastifyInstance, id_expediente: number, opcion_titulacion: string | null, responsable: string | null): Promise<void> {
  try {
    let id_responsable = null;
    let id_modalidad = null;
    let estatus = null;

    if (responsable) {
      id_responsable = await getIdByFullName(fastify, responsable);
      if (!id_responsable) {
        throw new Error(`Responsable con nombre "${responsable}" no encontrado.`);
      }
    }

    if (opcion_titulacion) {
      id_modalidad = opcionesMap.get(opcion_titulacion) || null;
      if (!id_modalidad) {
        throw new Error(`Opción de titulación "${opcion_titulacion}" no es válida o no tiene un id_modalidad asociado.`);
      }
      // El estatus ahora es la opción de titulación
      estatus = opcion_titulacion;
    }

    const result = await fastify.pg.query(
      `UPDATE expedientes 
       SET 
         id_modalidad = $1, 
         id_responsable = $2, 
         estatus = $3 
       WHERE id_expediente = $4`,
      [id_modalidad, id_responsable, estatus, id_expediente]
    );

    if (result.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }

  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : "Error al actualizar el expediente";
    throw new Error(errorMessage);
  }
}

export { opcionesMap };


export async function agregar_observacion_expediente(fastify: FastifyInstance, id_expediente: number, comentario: string, id_usuario: number): Promise<any> {
  try {
    // Obtenemos el id_alumno para mantener la consistencia en la tabla de historial
    const expedienteResult = await fastify.pg.query(`SELECT id_alumno FROM expedientes WHERE id_expediente = $1`, [id_expediente]);
    if (expedienteResult.rowCount === 0) {
      throw new Error(`Expediente con id ${id_expediente} no encontrado.`);
    }
    const id_alumno = expedienteResult.rows[0].id_alumno;

    const result = await fastify.pg.query(
      `INSERT INTO historial_expedientes (id_expediente, id_alumno, accion, comentario, id_usuario_accion)
       VALUES ($1, $2, 'Observación', $3, $4)
       RETURNING id_historial`,
      [id_expediente, id_alumno, comentario, id_usuario]
    );
    console.log('Insert result:', result);
    return result;
  } catch (error) {
    console.error("Error al agregar observación al expediente:", error);
    throw new Error("Error al agregar observación al expediente");
  }
}


export async function obtener_nuevas_solicitudes(
  fastify: FastifyInstance
): Promise<{ solicitudes: any; total: any }> {
  try {
    // Una "Nueva Solicitud" es un expediente que aún no tiene modalidad o responsable asignado.
    // Esta consulta es similar a obtener_expedientes pero filtrada para estos casos.
    const solicitudesResult = await fastify.pg.query(
      `SELECT
        e.id_expediente,
        a.id_alumno AS cuenta,
        e.id_modalidad,
        CONCAT(a.nombre, ' ', a.apellido_paterno, ' ', COALESCE(a.apellido_materno, '')) AS nombre_completo,
        CONCAT(car.clave_carrera, ' - ', car.nombre) AS carrera,
        COALESCE(m.nombre, 'No asignada') AS modalidad,
        COALESCE(e.estatus, 'Inicio de trámite') AS opcion_titulacion,
        COALESCE(CONCAT(ur.nombre, ' ', ur.apellido_paterno), 'No asignado') AS responsable,
        -- Historial concatenado
        STRING_AGG(
            he.fecha_hora::text || ' - ' || he.accion,
            '; ' ORDER BY he.fecha_hora
        ) AS historial,
        -- Días transcurridos
        COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos,
        a.id_alumno -- Se necesita para el botón de observaciones
    FROM expedientes e
    JOIN alumnos a ON e.id_alumno = a.id_alumno
    JOIN carreras car ON a.clave_carrera = car.clave_carrera
    LEFT JOIN modalidades m ON e.id_modalidad = m.id_modalidad
    LEFT JOIN usuarios ur ON e.id_responsable = ur.id_usuario
    LEFT JOIN historial_expedientes he ON e.id_expediente = he.id_expediente
    JOIN citas c ON e.id_cita = c.id_cita
    WHERE c.asistio = TRUE AND c.documentos_recibidos = TRUE
    -- Opcional: filtrar explícitamente por lo que se considera "nuevo"
    -- AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)
    GROUP BY
        e.id_expediente,
        a.id_alumno,
        a.nombre, a.apellido_paterno, a.apellido_materno,
        car.clave_carrera, car.nombre,
        m.nombre, e.estatus, ur.nombre, ur.apellido_paterno
    ORDER BY e.fecha_inicio DESC`
    );

    const total = await fastify.pg.query(
      `SELECT COUNT(*) AS count
       FROM expedientes e
       JOIN citas c ON e.id_cita = c.id_cita
       WHERE c.asistio = TRUE AND c.documentos_recibidos = TRUE
       -- Opcional: Alinear el conteo con el filtro de "nuevas"
       -- AND (e.id_modalidad IS NULL OR e.id_responsable IS NULL)`
    );

    return { solicitudes: solicitudesResult.rows, total: total.rows[0].count };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener las nuevas solicitudes");
  }
}
