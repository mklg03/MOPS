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

    obra = computed(() => {

    if (!this.accesoConfirmado()) {
        return undefined;
    }

    return this.servicioObras.obtenerObraAccesible(
        this.obraId(),
        this.sesion.usuarioId()
    );

});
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

          evaluadorNombre:
    resena.evaluadorNombre || 'Usuario no disponible'

        }))
        .sort((a, b) =>
            b.fechaCreacion.localeCompare(a.fechaCreacion)
        );

});

    totalResenas = computed(() =>
        this.resenas().length
    );

    imagenError = signal(false);
    cargandoObra = signal(true);
errorObra = signal('');
accesoConfirmado = signal(false);

private versionConsulta = 0;
private renovacionIntentada = false;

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

        untracked(() => {

            void this.consultarObra(id, usuarioId);

        });

    });

}

private async consultarObra(
    id: string,
    usuarioId: string
): Promise<void> {

    const version = ++this.versionConsulta;

    this.accesoConfirmado.set(false);
    this.imagenError.set(false);
    this.errorObra.set('');
    this.errorDescarga.set('');
    this.mensajeDescarga.set('');

    this.renovacionIntentada = false;

    if (!id || !usuarioId) {

        this.cargandoObra.set(false);

        return;

    }

    this.cargandoObra.set(true);

    try {

        const obra =
            await this.servicioObras.cargarObra(id);

        if (
            version !== this.versionConsulta ||
            id !== this.obraId() ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return;
        }

        if (!obra) {

            this.errorObra.set(
                this.servicioObras.error() ||
                'No se pudo consultar la obra.'
            );

            return;

        }

      this.accesoConfirmado.set(true);

if (obra.autorId !== usuarioId) {

    void this.servicioObras.registrarVisualizacion(
        id,
        usuarioId
    );

} else {

    void this.servicioSolicitudes.cargarSolicitudes();

}

    } finally {

        if (version === this.versionConsulta) {

            this.cargandoObra.set(false);

        }

    }

}

async renovarImagen(): Promise<void> {

    if (this.renovacionIntentada) {

        this.imagenError.set(true);

        return;

    }

    this.renovacionIntentada = true;

    const id = this.obraId();
    const usuarioId = this.sesion.usuarioId();
    const version = this.versionConsulta;

    const imagenAnterior = this.obra()?.imagen;

    this.imagenError.set(true);

    const obra =
        await this.servicioObras.cargarObra(id);

    if (
        version !== this.versionConsulta ||
        id !== this.obraId() ||
        usuarioId !== this.sesion.usuarioId()
    ) {
        return;
    }

    if (!obra) {

        this.accesoConfirmado.set(false);

        this.errorObra.set(
            this.servicioObras.error() ||
            'No se pudo recuperar la obra.'
        );

        return;

    }

    if (
        obra.imagen &&
        obra.imagen !== imagenAnterior
    ) {

        this.imagenError.set(false);

    }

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