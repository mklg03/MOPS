import { Component, inject, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SolicitudesService } from '../../../core/services/solicitudes.service';

@Component({
    selector: 'app-detalle-solicitud',
    imports: [RouterLink],
    templateUrl: './detalle-solicitud.html',
    styleUrl: './detalle-solicitud.less'
})
export class DetalleSolicitud {

    private servicio = inject(SolicitudesService);
    private ruta = inject(ActivatedRoute);
    private router = inject(Router);

    private usuarioId = 'user004';

    id = this.ruta.snapshot.paramMap.get('id') ?? '';

    solicitud = computed(
        () => this.servicio.obtenerPorId(this.id)
    );

    aceptar(): void {
        const aceptada = this.servicio.aceptarSolicitud(
            this.id,
            this.usuarioId
        );

        if (aceptada) {
            this.router.navigate(['/peer-to-peer/mis-trabajos']);
        }
    }

}