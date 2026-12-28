import { Component, inject, computed, signal } from '@angular/core';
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

    cargando = this.servicio.cargando;
    error = signal('');

    trabajos = computed(() =>

        this.servicio.obtenerMisTrabajos(
            this.sesion.usuarioId()
        )

    );

    ngOnInit(): void {

        void this.cargarTrabajos();

    }

    async cargarTrabajos(): Promise<void> {

        this.error.set('');

        const cargados =
            await this.servicio.cargarSolicitudes();

        if (!cargados && this.servicio.error()) {

            this.error.set(this.servicio.error());

        }

    }

}