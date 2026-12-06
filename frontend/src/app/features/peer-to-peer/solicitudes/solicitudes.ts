import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { SesionService } from '../../../core/services/sesion.service';
import { ObrasService } from '../../../core/services/obras.service';

@Component({
    selector: 'app-solicitudes',
    imports: [RouterLink],
    templateUrl: './solicitudes.html',
    styleUrl: './solicitudes.less'
})
export class Solicitudes {

    private servicio = inject(SolicitudesService);
    private sesion = inject(SesionService);
    private servicioObras = inject(ObrasService);

    solicitudes = computed(() =>

        this.servicio.obtenerDisponibles(
            this.sesion.usuarioId()
        ).map(solicitud => ({

            ...solicitud,

            obra: this.servicioObras.obtenerObraAccesible(
                solicitud.obraId,
                this.sesion.usuarioId()
            )

        }))

    );

    ocultarImagen(evento: Event): void {

        const imagen = evento.target as HTMLImageElement;

        imagen.style.display = 'none';

    }

}