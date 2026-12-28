import { Component, inject, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { SesionService } from '../../../core/services/sesion.service';
import { Solicitud } from '../../../core/models/solicitud.model';

@Component({
    selector: 'app-mis-solicitudes',
    imports: [RouterLink],
    templateUrl: './mis-solicitudes.html',
    styleUrl: './mis-solicitudes.less'
})
export class MisSolicitudes {

    private servicio = inject(SolicitudesService);
    private sesion = inject(SesionService);

    error = signal('');
    mensaje = signal('');

    cargando = this.servicio.cargando;
    procesando = this.servicio.procesando;

    solicitudPorCancelar = signal<string | null>(null);

    // =====================================================
    // SOLICITUDES
    // =====================================================

    solicitudes = computed(() =>

        this.servicio.obtenerMisSolicitudes(
            this.sesion.usuarioId()
        )

    );

    // =====================================================
    // INDICADORES
    // =====================================================

    disponibles = computed(() =>
        this.solicitudes().filter(
            solicitud => solicitud.estado === 'disponible'
        ).length
    );

    enProgreso = computed(() =>
        this.solicitudes().filter(
            solicitud => solicitud.estado === 'aceptada'
        ).length
    );

    entregadas = computed(() =>
        this.solicitudes().filter(
            solicitud => solicitud.estado === 'entregada'
        ).length
    );

    completadas = computed(() =>
        this.solicitudes().filter(
            solicitud => solicitud.estado === 'completada'
        ).length
    );

    canceladas = computed(() =>
        this.solicitudes().filter(
            solicitud => solicitud.estado === 'cancelada'
        ).length
    );

    // =====================================================
    // INICIALIZACIÓN
    // =====================================================

    ngOnInit(): void {

        void this.cargarSolicitudes();

    }

    async cargarSolicitudes(): Promise<void> {

        this.error.set('');

        const cargadas =
            await this.servicio.cargarSolicitudes();

        if (!cargadas && this.servicio.error()) {

            this.error.set(this.servicio.error());

        }

    }

    // =====================================================
    // SOLICITAR CANCELACIÓN
    // =====================================================

    solicitarCancelacion(solicitud: Solicitud): void {

        if (this.procesando() || this.cargando()) {
            return;
        }

        this.error.set('');
        this.mensaje.set('');

        if (
            solicitud.estado !== 'disponible' ||
            solicitud.autorId !== this.sesion.usuarioId()
        ) {
            return;
        }

        this.solicitudPorCancelar.set(solicitud.id);

    }

    mantenerSolicitud(): void {

        if (this.procesando()) {
            return;
        }

        this.solicitudPorCancelar.set(null);

    }

    // =====================================================
    // CONFIRMAR CANCELACIÓN
    // =====================================================

    async confirmarCancelacion(
        solicitud: Solicitud
    ): Promise<void> {

        if (this.procesando() || this.cargando()) {
            return;
        }

        this.error.set('');
        this.mensaje.set('');

        const usuarioId = this.sesion.usuarioId();

        if (
            this.solicitudPorCancelar() !== solicitud.id ||
            solicitud.estado !== 'disponible' ||
            solicitud.autorId !== usuarioId
        ) {
            return;
        }

        const cancelada =
            await this.servicio.cancelarSolicitud(
                solicitud.id,
                usuarioId
            );

        if (usuarioId !== this.sesion.usuarioId()) {
            return;
        }

        this.solicitudPorCancelar.set(null);

        if (!cancelada) {

            const mensaje =
                this.servicio.error() ||
                'No se pudo cancelar la solicitud.';

            await this.cargarSolicitudes();

            this.error.set(mensaje);

            return;

        }

        this.mensaje.set(
            `Solicitud cancelada. Se devolvieron ${solicitud.recompensa} créditos a tu saldo.`
        );

    }

}