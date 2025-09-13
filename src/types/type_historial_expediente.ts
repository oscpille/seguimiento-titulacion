export interface HistorialExpediente {
    id_historial: number;
    id_alumno: string;
    id_expediente: number;
    id_usuario_accion: number;
    fecha_hora: Date;
    accion: string;
    campo_afectado?: string;
    valor_anterior?: string;
    valor_nuevo?: string;
    comentario?: string;
}
