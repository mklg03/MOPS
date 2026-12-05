import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SolicitudesService } from '../../../core/services/solicitudes.service';

@Component({
    selector: 'app-mis-solicitudes',
    imports: [RouterLink],
    templateUrl: './mis-solicitudes.html',
    styleUrl: './mis-solicitudes.less'
})
export class MisSolicitudes {

    private servicio = inject(SolicitudesService);

    private usuarioId = 'user001';

    solicitudes = computed(
        () => this.servicio.obtenerMisSolicitudes(this.usuarioId)
    );

    disponibles = computed(
        () => this.solicitudes().filter(
            solicitud => solicitud.estado === 'disponible'
        ).length
    );

    enProgreso = computed(
        () => this.solicitudes().filter(
            solicitud => solicitud.estado === 'aceptada'
        ).length
    );

    entregadas = computed(
        () => this.solicitudes().filter(
            solicitud => solicitud.estado === 'entregada'
        ).length
    );

    completadas = computed(
        () => this.solicitudes().filter(
            solicitud => solicitud.estado === 'completada'
        ).length
    );

}