import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SolicitudesService } from '../../../core/services/solicitudes.service';

@Component({
    selector: 'app-mis-trabajos',
    imports: [RouterLink],
    templateUrl: './mis-trabajos.html',
    styleUrl: './mis-trabajos.less'
})
export class MisTrabajos {

    private servicio = inject(SolicitudesService);

    private usuarioId = 'user004';

    trabajos = computed(
        () => this.servicio.obtenerMisTrabajos(this.usuarioId)
    );

}