import { Component, inject, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { SesionService } from '../../../core/services/sesion.service';

@Component({
    selector: 'app-resenas-recibidas',
    imports: [RouterLink, DatePipe],
    templateUrl: './resenas-recibidas.html',
    styleUrl: './resenas-recibidas.less'
})
export class ResenasRecibidas {

    private servicio = inject(SolicitudesService);
    private sesion = inject(SesionService);

    error = signal('');
    mensaje = signal('');

    niveles = [1, 2, 3, 4, 5];

    resenas = computed(() =>

        this.servicio.obtenerResenasRecibidas(
            this.sesion.usuarioId()
        ).map(resena => ({

            ...resena,

            solicitud: this.servicio.obtenerPorId(
                resena.solicitudId
            ),

            evaluadorNombre: this.sesion.obtenerUsuarioPorId(
                resena.evaluadorId
            )?.nombre ?? 'Usuario no disponible'

        }))

    );

    obtenerRellenoEstrella(
    puntuacion: number,
    nivel: number
): number {

    return Math.max(
        0,
        Math.min(1, puntuacion - nivel + 1)
    ) * 100;

}
obtenerEtiqueta(puntuacion: number): string {

    switch (puntuacion) {

        case 1:
            return 'Muy deficiente';

        case 1.5:
            return 'Entre muy deficiente y deficiente';

        case 2:
            return 'Deficiente';

        case 2.5:
            return 'Entre deficiente y aceptable';

        case 3:
            return 'Aceptable';

        case 3.5:
            return 'Entre aceptable y bueno';

        case 4:
            return 'Bueno';

        case 4.5:
            return 'Entre bueno y excelente';

        case 5:
            return 'Excelente';

        default:
            return 'Sin valoración';

    }

}

    confirmarRecepcion(solicitudId: string): void {

        this.error.set('');
        this.mensaje.set('');

        const completada = this.servicio.completarSolicitud(
            solicitudId,
            this.sesion.usuarioId()
        );

        if (!completada) {

            this.error.set(
                'No se pudo confirmar la recepción de la reseña.'
            );

            return;

        }

        this.mensaje.set(
            'Recepción confirmada. Los créditos fueron transferidos al evaluador.'
        );

    }

}