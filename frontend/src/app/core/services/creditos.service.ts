import {
    Injectable,
    inject,
    signal,
    effect,
    untracked
} from '@angular/core';

import {
    HttpClient,
    HttpHeaders
} from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import { SesionService } from './sesion.service';

import {
    MovimientoCredito
} from '../models/movimiento-credito.model';

interface RespuestaResumen {

    success: boolean;
    saldoDisponible: number;
    creditosReservados: number;

}

interface RespuestaMovimientos {

    success: boolean;
    movimientos: MovimientoCredito[];

}

@Injectable({
    providedIn: 'root'
})
export class CreditosService {

    private http = inject(HttpClient);
    private sesion = inject(SesionService);

    private readonly API_URL =
        'http://127.0.0.1:3000/api/creditos';

    private movimientos = signal<MovimientoCredito[]>([]);

    private reservados = signal(0);

    private versionSesion = 0;
    private versionCarga = 0;

    cargando = signal(false);
    error = signal('');

    constructor() {

        effect(() => {

            const usuarioId = this.sesion.usuarioId();

            this.versionSesion++;
            this.versionCarga++;

            this.movimientos.set([]);
            this.reservados.set(0);

            this.cargando.set(false);
            this.error.set('');

            if (usuarioId) {

                untracked(() => {

                    void this.cargarCreditos();

                });

            }

        });

    }

    // =====================================================
    // AUTENTICACIÓN
    // =====================================================

    private async obtenerHeaders(): Promise<HttpHeaders> {

        const token = await this.sesion.obtenerToken();

        if (!token) {

            throw new Error('Debes iniciar sesión.');

        }

        return new HttpHeaders({

            Authorization: `Bearer ${token}`

        });

    }

    private sesionVigente(
        usuarioId: string,
        version: number
    ): boolean {

        return (
            usuarioId === this.sesion.usuarioId() &&
            version === this.versionSesion
        );

    }

    // =====================================================
    // CARGAR INFORMACIÓN ECONÓMICA
    // =====================================================

    async cargarCreditos(): Promise<boolean> {

        const usuarioId = this.sesion.usuarioId();
        const version = this.versionSesion;
        const carga = ++this.versionCarga;

        if (!usuarioId) {
            return false;
        }

        this.cargando.set(true);
        this.error.set('');

        try {

            const headers = await this.obtenerHeaders();

            if (!this.sesionVigente(usuarioId, version)) {
                return false;
            }

            const [resumen, historial] = await Promise.all([

                firstValueFrom(

                    this.http.get<RespuestaResumen>(
                        `${this.API_URL}/resumen`,
                        { headers }
                    )

                ),

                firstValueFrom(

                    this.http.get<RespuestaMovimientos>(
                        `${this.API_URL}/movimientos`,
                        { headers }
                    )

                )

            ]);

            if (
                !this.sesionVigente(usuarioId, version) ||
                carga !== this.versionCarga
            ) {
                return false;
            }

            this.reservados.set(
                resumen.creditosReservados
            );

            this.movimientos.set(
                historial.movimientos
            );

            // Sincronizar el saldo del perfil y del header.

            await this.sesion.actualizarPerfil();

            if (
                !this.sesionVigente(usuarioId, version) ||
                carga !== this.versionCarga
            ) {
                return false;
            }

            return true;

        } catch (error) {

            if (
                this.sesionVigente(usuarioId, version) &&
                carga === this.versionCarga
            ) {

                this.error.set(
                    this.obtenerMensajeError(error)
                );

            }

            return false;

        } finally {

            if (
                this.sesionVigente(usuarioId, version) &&
                carga === this.versionCarga
            ) {

                this.cargando.set(false);

            }

        }

    }

    // =====================================================
    // CONSULTAR SALDO
    // =====================================================

    obtenerSaldo(usuarioId: string): number {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return 0;
        }

        return this.sesion.obtenerSaldo(usuarioId);

    }

    // =====================================================
    // CONSULTAR MOVIMIENTOS
    // =====================================================

    obtenerMovimientos(
        usuarioId: string
    ): MovimientoCredito[] {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return [];
        }

        return this.movimientos()

            .filter(movimiento =>
                movimiento.usuarioId === usuarioId
            )

            .sort((a, b) =>

                new Date(b.fecha).getTime() -
                new Date(a.fecha).getTime()

            );

    }

    // =====================================================
    // CONSULTAR CRÉDITOS RESERVADOS
    // =====================================================

    obtenerCreditosReservados(
        usuarioId: string
    ): number {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return 0;
        }

        return this.reservados();

    }

    // =====================================================
    // COMPROBAR SALDO DISPONIBLE
    // =====================================================

    tieneSaldoSuficiente(
        usuarioId: string,
        cantidad: number
    ): boolean {

        return (

            !!usuarioId &&

            usuarioId === this.sesion.usuarioId() &&

            Number.isSafeInteger(cantidad) &&

            cantidad > 0 &&

            this.obtenerSaldo(usuarioId) >= cantidad

        );

    }

    // =====================================================
    // COMPATIBILIDAD TEMPORAL
    // =====================================================

    registrarBienvenida(
        usuarioId: string
    ): boolean {

        return false;

    }

    reservarCreditos(
        solicitudId: string,
        autorId: string,
        cantidad: number
    ): boolean {

        return false;

    }

    transferirRecompensa(
        solicitudId: string,
        autorId: string,
        evaluadorId: string
    ): boolean {

        return false;

    }

    devolverCreditos(
        solicitudId: string,
        autorId: string
    ): boolean {

        return false;

    }

    // =====================================================
    // ERRORES
    // =====================================================

    private obtenerMensajeError(error: any): string {

        if (error?.status === 0) {

            return 'No se pudo establecer conexión con el servidor de MOPS.';

        }

        return error?.error?.error
            || error?.message
            || 'No se pudo consultar la información de créditos.';

    }

}