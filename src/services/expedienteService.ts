import { FastifyInstance } from "fastify";

export async function obtener_expedientes(
  fastify: FastifyInstance,
  limit: number = 10,
  page: number = 1
): Promise<{ expedientes: any; total: any }> {
  try {
    const offset = (page - 1) * limit;
    const expedientes = await fastify.pg.query(
      `SELECT
    u.turno AS turno_escolar,
    a.id_alumno AS cuenta,
    CONCAT(a.nombre, ' ', a.apellido_paterno, ' ', a.apellido_materno) AS nombre_completo,
    car.nombre AS carrera,
    m.nombre AS modalidad,
    e.estatus AS opcion_titulacion,
    CONCAT(ur.nombre, ' ', ur.apellido_paterno) AS responsable,
    -- Historial concatenado de cada expediente
    STRING_AGG(
        he.fecha_hora || ' - ' || he.accion || ' - ' || COALESCE(he.campo_afectado,'') || ' ' || COALESCE(he.valor_anterior,'') || '->' || COALESCE(he.valor_nuevo,'') || ' (' || COALESCE(he.comentario,'') || ')',
        '; ' ORDER BY he.fecha_hora
    ) AS historial,
    -- Días transcurridos desde inicio del expediente hasta hoy
    COALESCE(EXTRACT(DAY FROM NOW() - e.fecha_inicio), 0) AS dias_transcurridos
FROM expedientes e
JOIN alumnos a ON e.id_alumno = a.id_alumno
JOIN carreras car ON a.clave_carrera = car.clave_carrera
JOIN modalidades m ON e.id_modalidad = m.id_modalidad
JOIN usuarios ur ON e.id_responsable = ur.id_usuario
LEFT JOIN usuarios u ON e.id_responsable = u.id_usuario  -- Para mostrar turno
LEFT JOIN historial_expedientes he ON e.id_expediente = he.id_expediente
JOIN citas c ON e.id_cita = c.id_cita
WHERE c.asistio = TRUE
  AND c.documentos_recibidos = TRUE
GROUP BY
    u.turno,
    a.id_alumno,
    a.nombre,
    a.apellido_paterno,
    a.apellido_materno,
    car.nombre,
    m.nombre,
    e.estatus,
    ur.nombre,
    ur.apellido_paterno,
    e.fecha_inicio
ORDER BY a.id_alumno
LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = await fastify.pg.query(`SELECT COUNT(*) FROM expedientes`);

    return { expedientes: expedientes.rows, total: total.rows[0].count };
  } catch (error) {
    console.error("Error al obtener los expedientes:", error);
    throw new Error("Error al obtener los expedientes");
  }
}

export async function actualizar_expediente(fastify: FastifyInstance, id_expediente: number, id_modalidad: number | null, responsable: string | null, estatus: string | null): Promise<void> {
  try {
    let id_responsable = null;
    if (responsable) {
        const userResult = await fastify.pg.query(
          `SELECT id_usuario FROM usuarios WHERE nombre || ' ' || COALESCE(apellido_paterno, '') = $1`,
          [responsable]
        );

        if (userResult.rowCount > 0) {
          id_responsable = userResult.rows[0].id_usuario;
        }
    }

    await fastify.pg.query(
      `UPDATE expedientes SET id_modalidad = $1, id_responsable = $2, estatus = $3 WHERE id_expediente = $4`,
      [id_modalidad, id_responsable, estatus, id_expediente]
    );

  } catch (error) {
    console.error(error);
    throw new Error("Error al actualizar el expediente");
  }
}

export async function agregar_observacion_expediente(fastify: FastifyInstance, id_expediente: number, comentario: string, id_usuario: number): Promise<any> {
  try {
    const result = await fastify.pg.query(
      `INSERT INTO historial_expedientes (id_expediente, accion, comentario, id_usuario_accion)
       VALUES ($1, 'Observación', $2, $3)
       RETURNING id_historial`,
      [id_expediente, comentario, id_usuario]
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
    GROUP BY
        e.id_expediente,
        a.id_alumno,
        nombre_completo,
        car.clave_carrera,
        car.nombre,
        m.nombre,
        e.estatus,
        responsable,
        e.fecha_inicio,
        c.asistio,
        c.documentos_recibidos
    ORDER BY e.fecha_inicio DESC`
    );

    const total = await fastify.pg.query(
      `SELECT COUNT(*) AS count
       FROM expedientes e
       JOIN citas c ON e.id_cita = c.id_cita
       WHERE c.asistio = TRUE AND c.documentos_recibidos = TRUE`
    );

    return { solicitudes: solicitudesResult.rows, total: total.rows[0].count };
  } catch (error) {
    console.error(error);
    throw new Error("Error al obtener las nuevas solicitudes");
  }
}

const opcionesMap = new Map<string, string[]>([
    ['Mod1: Trabajo Escrito y Réplica Oral', [
        '001,TESIS O TESINA Y EXAMEN PROFESIONAL',
        '074,TESINA',
        '081,TESIS',
        '127,INVESTIGACIÓN'
    ]],
    ['Mod2: Trabajo Escrito sin Replica Oral', [
        '006,ACTIVIDAD DE APOYO A LA DOCENCIA',
        '007,TRABAJO PROFESIONAL',
        '010,SERVICIO SOCIAL',
        '280,ACTIVIDAD DE INVESTIGACIÓN EN SU ALTERNATIVA DE ARTÍCULO ACADÉMICO',
        '279,ACTIVIDAD DE INVESTIGACIÓN EN SU ALTERNATIVA DE TESIS O TESINA'
    ]],
    ['Mod3: Sin Trabajo Escrito ni Réplica Oral', [
        '005,TOTALIDAD DE CRÉDITOS Y ALTO NIVEL ACADÉMICO',
        '008,ESTUDIOS EN POSGRADO',
        '009,AMPLIACIÓN Y PROFUNDIZACIÓN DE CONOCIMIENTOS',
        '278,AMPLIACIÓN Y PROFUNDIZACIÓN DE CONOCIMIENTOS EN SU ALTERNATIVA DE CURSOS O DIPLOMADOS DE EDUCACIÓN CONTINUA',
        '282,AMPLIACIÓN Y PROFUNDIZACIÓN DE CONOCIMIENTOS EN SU ALTERNATIVA DE SEMESTRE ADICIONAL'
    ]]
]);

export async function obtener_opciones_por_modalidad(fastify: FastifyInstance, id_modalidad: number): Promise<string[]> {
  try {
    if (!id_modalidad) {
      return [];
    }

    // 1. Get the name of the modality from its ID
    const modalityResult = await fastify.pg.query(
      `SELECT nombre FROM modalidades WHERE id_modalidad = $1`,
      [id_modalidad]
    );

    if (modalityResult.rowCount === 0) {
      return []; // No modality found for this ID
    }
    const modalityName = modalityResult.rows[0].nombre;

    // 2. Return the hard-coded options based on the name
    return opcionesMap.get(modalityName) || [];

  } catch (error) {
    console.error("Error fetching titration options by modality:", error);
    throw new Error("Error fetching titration options by modality");
  }
}
