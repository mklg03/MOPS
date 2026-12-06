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

    solicitudPorCancelar = signal<string | null>(null);

    solicitudes = computed(() =>

        this.servicio.obtenerMisSolicitudes(
            this.sesion.usuarioId()
        )

    );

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

    solicitarCancelacion(solicitud: Solicitud): void {

        this.error.set('');
        this.mensaje.set('');

        if (solicitud.estado !== 'disponible') {
            return;
        }

        this.solicitudPorCancelar.set(solicitud.id);

    }

    mantenerSolicitud(): void {

        this.solicitudPorCancelar.set(null);

    }

    confirmarCancelacion(solicitud: Solicitud): void {

        this.error.set('');
        this.mensaje.set('');

        if (this.solicitudPorCancelar() !== solicitud.id) {
            return;
        }

        const cancelada = this.servicio.cancelarSolicitud(
            solicitud.id,
            this.sesion.usuarioId()
        );

        if (!cancelada) {

            this.error.set(
                'No se pudo cancelar la solicitud.'
            );

            this.solicitudPorCancelar.set(null);

            return;

        }

        this.mensaje.set(
            `Solicitud cancelada. Se devolvieron ${solicitud.recompensa} créditos a tu saldo.`
        );

        this.solicitudPorCancelar.set(null);

    }

}