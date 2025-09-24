export interface Observacion {
    id_observacion: number;
    id_expediente?: number;
    id_cita?: number;
    fecha_hora: Date;
    tipo?: string;
    detalle?: string;
    atendido?: boolean;
}

export interface NewObservacion {
    id_expediente?: number;
    id_cita?: number;
    fecha_hora: Date;
    tipo?: string;
    detalle?: string;
    atendido?: boolean;
}
