import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { SesionService } from '../../../core/services/sesion.service';

@Component({
    selector: 'app-mis-trabajos',
    imports: [RouterLink],
    templateUrl: './mis-trabajos.html',
    styleUrl: './mis-trabajos.less'
})
export class MisTrabajos {

    private servicio = inject(SolicitudesService);
    private sesion = inject(SesionService);

    trabajos = computed(() =>
        this.servicio.obtenerMisTrabajos(
            this.sesion.usuarioId()
        )
    );

}