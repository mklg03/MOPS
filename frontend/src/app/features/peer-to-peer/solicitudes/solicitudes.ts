import { Component, inject, computed, signal } from '@angular/core';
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

    error = signal('');

    cargando = this.servicio.cargando;
    cargandoObras = this.servicioObras.cargando;

    private imagenesRenovadas = new Set<string>();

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

    ngOnInit(): void {

        void this.cargarSolicitudes();

    }

    async cargarSolicitudes(): Promise<void> {

        this.error.set('');
        this.imagenesRenovadas.clear();

        const [solicitudesCargadas] = await Promise.all([

            this.servicio.cargarSolicitudes(),
            this.servicioObras.cargarObras()

        ]);

        if (!solicitudesCargadas && this.servicio.error()) {

            this.error.set(this.servicio.error());

        }

    }

    async renovarImagen(
        evento: Event,
        obraId: string
    ): Promise<void> {

        const imagen = evento.target as HTMLImageElement;
        const urlAnterior = imagen.src;
        const usuarioId = this.sesion.usuarioId();

        if (this.imagenesRenovadas.has(obraId)) {

            imagen.style.display = 'none';

            return;

        }

        this.imagenesRenovadas.add(obraId);

        const obra =
            await this.servicioObras.cargarObra(obraId);

        if (usuarioId !== this.sesion.usuarioId()) {
            return;
        }

        if (
            !obra?.imagen ||
            obra.imagen === urlAnterior
        ) {

            imagen.style.display = 'none';

        } else {

            imagen.style.display = '';

        }

    }

}