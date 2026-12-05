import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SolicitudesService } from '../../../core/services/solicitudes.service';

@Component({
    selector: 'app-solicitudes',
    imports: [RouterLink],
    templateUrl: './solicitudes.html',
    styleUrl: './solicitudes.less'
})
export class Solicitudes {

    private servicio = inject(SolicitudesService);

    solicitudes = computed(
        () => this.servicio.obtenerDisponibles()
    );

}
