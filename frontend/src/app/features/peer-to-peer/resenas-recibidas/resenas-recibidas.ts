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

    cargando = this.servicio.cargando;
    procesando = this.servicio.procesando;

    solicitudPorConfirmar = signal<string | null>(null);

    niveles = [1, 2, 3, 4, 5];

    // =====================================================
    // RESEÑAS RECIBIDAS
    // =====================================================

    resenas = computed(() =>

        this.servicio.obtenerResenasRecibidas(
            this.sesion.usuarioId()
        ).map(resena => ({

            ...resena,

            solicitud: this.servicio.obtenerPorId(
                resena.solicitudId
            ),

           evaluadorNombre:
    resena.evaluadorNombre || 'Usuario no disponible'

        })).sort((a, b) =>

            new Date(b.fechaCreacion).getTime() -
            new Date(a.fechaCreacion).getTime()

        )

    );

    // =====================================================
    // INICIALIZACIÓN
    // =====================================================

    ngOnInit(): void {

        void this.cargarResenas();

    }

    async cargarResenas(): Promise<void> {

        this.error.set('');

        const cargadas =
            await this.servicio.cargarSolicitudes();

        if (!cargadas && this.servicio.error()) {

            this.error.set(this.servicio.error());

        }

    }

    // =====================================================
    // VALORACIONES CUANTITATIVAS
    // =====================================================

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

    // =====================================================
    // CONFIRMAR RECEPCIÓN
    // =====================================================

    async confirmarRecepcion(
        solicitudId: string
    ): Promise<void> {

        if (this.procesando() || this.cargando()) {
            return;
        }

        this.error.set('');
        this.mensaje.set('');

        const usuarioId = this.sesion.usuarioId();

        const solicitud =
            this.servicio.obtenerPorId(solicitudId);

        if (
            !solicitud ||
            solicitud.autorId !== usuarioId ||
            solicitud.estado !== 'entregada'
        ) {

            this.error.set(
                'La solicitud no está disponible para confirmación.'
            );

            return;

        }

        this.solicitudPorConfirmar.set(solicitudId);

        try {

            const completada =
                await this.servicio.completarSolicitud(
                    solicitudId,
                    usuarioId
                );

            if (usuarioId !== this.sesion.usuarioId()) {
                return;
            }

            if (!completada) {

                const mensaje =
                    this.servicio.error() ||
                    'No se pudo confirmar la recepción de la reseña.';

                await this.cargarResenas();

                this.error.set(mensaje);

                return;

            }

            this.mensaje.set(
                `Recepción confirmada. Se transfirieron ${solicitud.recompensa} créditos al evaluador.`
            );

        } finally {

            this.solicitudPorConfirmar.set(null);

        }

    }

}