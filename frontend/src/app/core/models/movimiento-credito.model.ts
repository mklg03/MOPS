export type TipoMovimientoCredito =
    | 'bienvenida'
    | 'reserva'
    | 'recompensa'
    | 'devolucion';

export interface MovimientoCredito {

    id: string;

    usuarioId: string;

    tipo: TipoMovimientoCredito;

    cantidad: number;

    saldoAnterior: number;

    saldoPosterior: number;

    descripcion: string;

    fecha: string;

    solicitudId?: string;

}