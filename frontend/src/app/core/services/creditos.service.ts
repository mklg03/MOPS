import { Injectable, inject, signal } from '@angular/core';

import { SesionService } from './sesion.service';

import {
    MovimientoCredito,
    TipoMovimientoCredito
} from '../models/movimiento-credito.model';

interface ReservaCredito {

    solicitudId: string;
    autorId: string;
    cantidad: number;

    estado: 'reservada' | 'transferida' | 'devuelta';

}

@Injectable({
    providedIn: 'root'
})
export class CreditosService {

    private sesion = inject(SesionService);

    private movimientos = signal<MovimientoCredito[]>([]);

    private reservas = signal<ReservaCredito[]>([]);

    obtenerSaldo(usuarioId: string): number {

        return this.sesion.obtenerSaldo(usuarioId);

    }

    obtenerMovimientos(usuarioId: string): MovimientoCredito[] {

        return this.movimientos()
            .filter(movimiento =>
                movimiento.usuarioId === usuarioId
            )
            .reverse();

    }

    obtenerCreditosReservados(usuarioId: string): number {

        return this.reservas()
            .filter(reserva =>
                reserva.autorId === usuarioId &&
                reserva.estado === 'reservada'
            )
            .reduce(
                (total, reserva) => total + reserva.cantidad,
                0
            );

    }

    tieneSaldoSuficiente(
        usuarioId: string,
        cantidad: number
    ): boolean {

        return !!this.sesion.obtenerUsuarioPorId(usuarioId) &&
            Number.isSafeInteger(cantidad) &&
            cantidad > 0 &&
            this.obtenerSaldo(usuarioId) >= cantidad;

    }

    private registrarMovimiento(
        usuarioId: string,
        tipo: TipoMovimientoCredito,
        cantidad: number,
        saldoAnterior: number,
        saldoPosterior: number,
        descripcion: string,
        solicitudId?: string
    ): void {

        const movimiento: MovimientoCredito = {

            id: crypto.randomUUID(),
            usuarioId,
            tipo,
            cantidad,
            saldoAnterior,
            saldoPosterior,
            descripcion,
            fecha: new Date().toISOString(),
            solicitudId

        };

        this.movimientos.update(actuales => [
            ...actuales,
            movimiento
        ]);

    }

    registrarBienvenida(usuarioId: string): boolean {

        const usuario =
            this.sesion.obtenerUsuarioPorId(usuarioId);

        const registrada = this.movimientos().some(
            movimiento =>
                movimiento.usuarioId === usuarioId &&
                movimiento.tipo === 'bienvenida'
        );

        if (!usuario || registrada || usuario.tokens !== 3) {
            return false;
        }

        this.registrarMovimiento(
            usuarioId,
            'bienvenida',
            3,
            0,
            3,
            'Bonificación de bienvenida a MOPS'
        );

        return true;

    }

    reservarCreditos(
        solicitudId: string,
        autorId: string,
        cantidad: number
    ): boolean {

        const existe = this.reservas().some(
            reserva => reserva.solicitudId === solicitudId
        );

        if (
            !solicitudId ||
            existe ||
            cantidad < 1 ||
            cantidad > 3 ||
            !this.tieneSaldoSuficiente(autorId, cantidad)
        ) {
            return false;
        }

        const saldoAnterior = this.obtenerSaldo(autorId);

        const saldoPosterior = saldoAnterior - cantidad;

        const actualizado = this.sesion.actualizarSaldoUsuario(
            autorId,
            saldoPosterior
        );

        if (!actualizado) {
            return false;
        }

        const reserva: ReservaCredito = {

            solicitudId,
            autorId,
            cantidad,
            estado: 'reservada'

        };

        this.reservas.update(actuales => [
            ...actuales,
            reserva
        ]);

        this.registrarMovimiento(
            autorId,
            'reserva',
            -cantidad,
            saldoAnterior,
            saldoPosterior,
            'Reserva de créditos para solicitud de retroalimentación',
            solicitudId
        );

        return true;

    }

    transferirRecompensa(
        solicitudId: string,
        autorId: string,
        evaluadorId: string
    ): boolean {

        const reserva = this.reservas().find(
            reserva => reserva.solicitudId === solicitudId
        );

        if (
            !reserva ||
            reserva.estado !== 'reservada' ||
            reserva.autorId !== autorId ||
            reserva.autorId === evaluadorId ||
            !this.sesion.obtenerUsuarioPorId(evaluadorId)
        ) {
            return false;
        }

        const saldoAnterior = this.obtenerSaldo(evaluadorId);

        const saldoPosterior =
            saldoAnterior + reserva.cantidad;

        const actualizado = this.sesion.actualizarSaldoUsuario(
            evaluadorId,
            saldoPosterior
        );

        if (!actualizado) {
            return false;
        }

        this.reservas.update(actuales =>

            actuales.map(actual =>

                actual.solicitudId === solicitudId

                    ? { ...actual, estado: 'transferida' }

                    : actual

            )

        );

        this.registrarMovimiento(
            evaluadorId,
            'recompensa',
            reserva.cantidad,
            saldoAnterior,
            saldoPosterior,
            'Recompensa por evaluación completada',
            solicitudId
        );

        return true;

    }

    devolverCreditos(
        solicitudId: string,
        autorId: string
    ): boolean {

        const reserva = this.reservas().find(
            reserva => reserva.solicitudId === solicitudId
        );

        if (
            !reserva ||
            reserva.autorId !== autorId ||
            reserva.estado !== 'reservada'
        ) {
            return false;
        }

        const saldoAnterior = this.obtenerSaldo(autorId);

        const saldoPosterior =
            saldoAnterior + reserva.cantidad;

        const actualizado = this.sesion.actualizarSaldoUsuario(
            autorId,
            saldoPosterior
        );

        if (!actualizado) {
            return false;
        }

        this.reservas.update(actuales =>

            actuales.map(actual =>

                actual.solicitudId === solicitudId

                    ? { ...actual, estado: 'devuelta' }

                    : actual

            )

        );

        this.registrarMovimiento(
            autorId,
            'devolucion',
            reserva.cantidad,
            saldoAnterior,
            saldoPosterior,
            'Devolución de créditos por solicitud cancelada',
            solicitudId
        );

        return true;

    }

}