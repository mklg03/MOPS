import { Component, inject, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SolicitudesService } from '../../../core/services/solicitudes.service';

@Component({
    selector: 'app-resenas-recibidas',
    imports: [RouterLink, DatePipe],
    templateUrl: './resenas-recibidas.html',
    styleUrl: './resenas-recibidas.less'
})
export class ResenasRecibidas {

    private servicio = inject(SolicitudesService);

    private usuarioId = 'user001';

    error = signal('');

    resenas = computed(() =>
        this.servicio.obtenerResenasRecibidas(this.usuarioId)
            .map(resena => ({
                ...resena,
                solicitud: this.servicio.obtenerPorId(
                    resena.solicitudId
                )
            }))
    );

    confirmarRecepcion(solicitudId: string): void {

        this.error.set('');

        const completada = this.servicio.completarSolicitud(
            solicitudId,
            this.usuarioId
        );

        if (!completada) {
            this.error.set(
                'No se pudo confirmar la recepción de la reseña.'
            );
        }

    }

}