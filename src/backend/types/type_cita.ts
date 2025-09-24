export interface Cita {
    id_cita: number;
    fecha_hora: Date;
    id_alumno: string;
    id_receptor: number;
    asistio?: boolean;
    documentos_recibidos?: boolean;
}

export interface NewCita {
    fecha_hora: Date;
    id_alumno: string;
    id_receptor: number;
    asistio?: boolean;
    documentos_recibidos?: boolean;
}
