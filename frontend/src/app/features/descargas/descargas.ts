import {
    Component,
    inject,
    signal,
    computed
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';

import { DescargasService } from '../../core/services/descargas.service';
import { ObrasService } from '../../core/services/obras.service';
import { SesionService } from '../../core/services/sesion.service';

@Component({
    selector: 'app-descargas',
    imports: [RouterLink, DatePipe],
    templateUrl: './descargas.html',
    styleUrl: './descargas.less'
})
export class Descargas {

    private servicioDescargas = inject(DescargasService);
    private servicioObras = inject(ObrasService);
    private sesion = inject(SesionService);

    error = signal('');
    mensaje = signal('');
    descargandoId = signal('');

    historial = computed(() =>
        this.servicioDescargas
            .obtenerMisDescargas(this.sesion.usuarioId())
            .map(descarga => ({
                ...descarga,
                obra: this.servicioObras.obtenerObraAccesible(
                    descarga.obraId,
                    this.sesion.usuarioId()
                )
            }))
    );

    totalDescargas = computed(() =>
        this.historial().length
    );

    totalObras = computed(() =>
        new Set(
            this.historial().map(descarga => descarga.obraId)
        ).size
    );

    async volverADescargar(obraId: string): Promise<void> {

        if (this.descargandoId()) {
            return;
        }

        this.error.set('');
        this.mensaje.set('');
        this.descargandoId.set(obraId);

        try {

            const descargada =
                await this.servicioDescargas.descargarObra(
                    obraId,
                    this.sesion.usuarioId()
                );

            if (descargada) {
                this.mensaje.set(
                    'Descarga iniciada correctamente.'
                );
            } else {
                this.error.set(
                    'No se pudo descargar la obra.'
                );
            }

        } finally {

            this.descargandoId.set('');

        }

    }

}