export interface Solicitud {

    id: string;

    obraId: string;

    autorId: string;
    autorNombre: string;

    titulo: string;
    descripcion: string;

    aspectos: string[];

    recompensa: number;

    estado:
        | 'disponible'
        | 'aceptada'
        | 'entregada'
        | 'cancelada'
        | 'completada';

    evaluadorId?: string;

}