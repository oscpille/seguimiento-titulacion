export interface Expediente {
    id_expediente: number;
    id_alumno: string;
    id_modalidad: number;
    id_responsable?: number;
    id_cita?: number;
    estatus?: string;
    fecha_inicio?: Date;
    fecha_examen?: Date;
    recepcion_acta?: Date;
    envio_acta?: Date;
}

export interface NewExpediente {
    id_alumno: string;
    id_modalidad: number;
    id_responsable?: number;
    id_cita?: number;
    estatus?: string;
    fecha_inicio?: Date;
    fecha_examen?: Date;
    recepcion_acta?: Date;
    envio_acta?: Date;
}
