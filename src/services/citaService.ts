// src/services/citaService.ts
import { FastifyInstance } from "fastify";

export async function obtener_citas(fastify: FastifyInstance, fecha: string, limit: number = 10, page: number = 1) {
    try {
        const query = `
            SELECT 
                c.id_cita as "id_cita",
                to_char(c.fecha_hora, 'YYYY-MM-DD') as fecha,
                to_char(c.fecha_hora, 'HH24:MI') as horario,
                a.id_alumno as "numeroCuenta",
                a.nombre || ' ' || a.apellido_paterno || ' ' || COALESCE(a.apellido_materno, '') as "nombreAlumno",
                ca.nombre as carrera,
                c.asistio as "sustentanteVino",
                u.nombre || ' ' || u.apellido_paterno as "quienAtendio",
                c.documentos_recibidos as "documentacionRecibida",
                obs.detalle as "observaciones"
            FROM citas c
            JOIN alumnos a ON c.id_alumno = a.id_alumno
            JOIN carreras ca ON a.clave_carrera = ca.clave_carrera
            LEFT JOIN usuarios u ON c.id_receptor = u.id_usuario -- Asegúrate que la tabla se llame 'usuarios'
            LEFT JOIN observaciones obs ON c.id_cita = obs.id_cita
            WHERE c.fecha_hora::date = $1
            ORDER BY c.fecha_hora ASC
        `;
        const result = await fastify.pg.query(query, [fecha]);
        return result.rows;
    } catch (error) {
        console.error("Error al obtener citas:", error);
        throw new Error("Error al obtener citas");
    }
}
