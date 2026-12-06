import { Component, inject, computed, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { SesionService } from '../../../core/services/sesion.service';
import { ObrasService } from '../../../core/services/obras.service';

@Component({
    selector: 'app-detalle-solicitud',
    imports: [RouterLink],
    templateUrl: './detalle-solicitud.html',
    styleUrl: './detalle-solicitud.less'
})
export class DetalleSolicitud {

    imagenError = signal(false);

    private servicioObras = inject(ObrasService);
    private servicio = inject(SolicitudesService);
    private sesion = inject(SesionService);
    private ruta = inject(ActivatedRoute);
    private router = inject(Router);

    private id = this.ruta.snapshot.paramMap.get('id') ?? '';

    solicitud = computed(() =>
        this.servicio.obtenerPorId(this.id)
    );

    obra = computed(() => {

    const solicitud = this.solicitud();

    if (!solicitud) {
        return undefined;
    }

    return this.servicioObras.obtenerObraAccesible(
        solicitud.obraId,
        this.sesion.usuarioId()
    );

});


    puedeAceptar = computed(() => {

        const solicitud = this.solicitud();
        const usuarioId = this.sesion.usuarioId();

        return !!solicitud &&
            !!usuarioId &&
            solicitud.estado === 'disponible' &&
            solicitud.autorId !== usuarioId;

    });

    aceptar(): void {

        if (!this.puedeAceptar()) {
            return;
        }

        const aceptada = this.servicio.aceptarSolicitud(
            this.id,
            this.sesion.usuarioId()
        );

        if (aceptada) {
            this.router.navigate(['/peer-to-peer/mis-trabajos']);
        }

    }

}