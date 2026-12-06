import {
    Component,
    inject,
    computed,
    signal,
    effect,
    untracked
} from '@angular/core';

import {
    ActivatedRoute,
    RouterLink
} from '@angular/router';

import { DescargasService } from '../../core/services/descargas.service';

import { toSignal } from '@angular/core/rxjs-interop';
import { DatePipe, Location } from '@angular/common';

import { ObrasService } from '../../core/services/obras.service';
import { SesionService } from '../../core/services/sesion.service';
import { SolicitudesService } from '../../core/services/solicitudes.service';

@Component({
    selector: 'app-detalle-obra',
    imports: [RouterLink, DatePipe],
    templateUrl: './detalle-obra.html',
    styleUrl: './detalle-obra.less'
})
export class DetalleObra {

  niveles = [1, 2, 3, 4, 5];

    private servicioObras = inject(ObrasService);
    private servicioSolicitudes = inject(SolicitudesService);
    private sesion = inject(SesionService);
    private servicioDescargas = inject(DescargasService);

descargando = signal(false);

errorDescarga = signal('');
mensajeDescarga = signal('');

    private ruta = inject(ActivatedRoute);
    private location = inject(Location);

    private parametros = toSignal(
        this.ruta.paramMap,
        {
            initialValue: this.ruta.snapshot.paramMap
        }
    );

    obraId = computed(() =>
        this.parametros().get('id') ?? ''
    );

    obra = computed(() =>
        this.servicioObras.obtenerObraAccesible(
            this.obraId(),
            this.sesion.usuarioId()
        )
    );

    esPropietario = computed(() => {

        const obra = this.obra();

        return !!obra &&
            obra.autorId === this.sesion.usuarioId();

    });

   resenas = computed(() => {

    if (!this.esPropietario()) {
        return [];
    }

    return this.servicioSolicitudes
        .obtenerResenasPorObra(this.obraId())
        .map(resena => ({

            ...resena,

            evaluadorNombre: this.sesion.obtenerUsuarioPorId(
                resena.evaluadorId
            )?.nombre ?? 'Usuario no disponible'

        }))
        .sort((a, b) =>
            b.fechaCreacion.localeCompare(a.fechaCreacion)
        );

});

    totalResenas = computed(() =>
        this.resenas().length
    );

    imagenError = signal(false);

    async descargar(): Promise<void> {

    if (this.descargando()) {
        return;
    }

    this.errorDescarga.set('');
    this.mensajeDescarga.set('');

    const obra = this.obra();

    if (!obra) {
        return;
    }

    this.descargando.set(true);

    try {

        const descargada =
            await this.servicioDescargas.descargarObra(
                obra.id,
                this.sesion.usuarioId()
            );

        if (descargada) {

            this.mensajeDescarga.set(
                'Descarga iniciada correctamente.'
            );

        } else {

            this.errorDescarga.set(
                'No se pudo descargar la obra.'
            );

        }

    } finally {

        this.descargando.set(false);

    }

}

    constructor() {

        effect(() => {

            const id = this.obraId();
            const usuarioId = this.sesion.usuarioId();

            this.imagenError.set(false);

            if (id && usuarioId) {

                untracked(() => {

                    this.servicioObras.registrarVisualizacion(
                        id,
                        usuarioId
                    );

                });

            }

        });

    }

    obtenerRellenoEstrella(
    puntuacion: number,
    nivel: number
): number {

    return Math.max(
        0,
        Math.min(1, puntuacion - nivel + 1)
    ) * 100;

}

    volver(): void {

        this.location.back();

    }

}