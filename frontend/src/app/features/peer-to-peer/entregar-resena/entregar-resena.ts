import { Component, inject, computed, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { SesionService } from '../../../core/services/sesion.service';
import { ObrasService } from '../../../core/services/obras.service';
import { DescargasService } from '../../../core/services/descargas.service';

import { ValoracionAspecto } from '../../../core/models/resena.model';

@Component({
    selector: 'app-entregar-resena',
    imports: [RouterLink, FormsModule],
    templateUrl: './entregar-resena.html',
    styleUrl: './entregar-resena.less'
})
export class EntregarResena {

    private servicio = inject(SolicitudesService);
    private sesion = inject(SesionService);
    private servicioObras = inject(ObrasService);
    private servicioDescargas = inject(DescargasService);
    private ruta = inject(ActivatedRoute);
    private router = inject(Router);

    private id = this.ruta.snapshot.paramMap.get('id') ?? '';

    niveles = [1, 2, 3, 4, 5];

    valoraciones = signal<ValoracionAspecto[]>([]);

    valoracionPrevia = signal<ValoracionAspecto | null>(null);

procesando = this.servicio.procesando;

cargando = signal(true);
cargandoObra = signal(false);
accesoObra = signal(false);
solicitudConfirmada = signal(false);

private renovacionIntentada = false;

   solicitud = computed(() => {

    const solicitud = this.servicio.obtenerPorId(this.id);
    const usuarioId = this.sesion.usuarioId();

    if (
        !this.solicitudConfirmada() ||
        !solicitud ||
        !usuarioId ||
        solicitud.evaluadorId !== usuarioId ||
        solicitud.estado !== 'aceptada'
    ) {
        return undefined;
    }

    return solicitud;

});

  obra = computed(() => {

    const solicitud = this.solicitud();

    if (!solicitud || !this.accesoObra()) {
        return undefined;
    }

    return this.servicioObras.obtenerObraAccesible(
        solicitud.obraId,
        this.sesion.usuarioId()
    );

});

    contenido = signal('');
    error = signal('');

    imagenError = signal(false);
    descargando = signal(false);
    errorDescarga = signal('');
    mensajeDescarga = signal('');

    caracteres = computed(() =>
        this.contenido().trim().length
    );

    aspectosValorados = computed(() =>
        this.valoraciones().length
    );

    totalAspectos = computed(() =>
        this.solicitud()?.aspectos.length ?? 0
    );

    valoracionesCompletas = computed(() => {

    const solicitud = this.solicitud();

    if (!solicitud || solicitud.aspectos.length === 0) {
        return false;
    }

    return solicitud.aspectos.every(aspecto =>

        this.esPuntuacionValida(
            this.obtenerPuntuacion(aspecto)
        )

    );

});

  puedeEntregar = computed(() => {

    const solicitud = this.solicitud();

    return !!solicitud &&
        solicitud.estado === 'aceptada' &&
        solicitud.evaluadorId === this.sesion.usuarioId() &&
        this.caracteres() >= 50 &&
        this.caracteres() <= 10000 &&
        this.valoracionesCompletas() &&
        !this.descargando() &&
        !this.cargando() &&
        !this.procesando();

});

    obtenerPuntuacion(aspecto: string): number {

        return this.valoraciones().find(
            valoracion => valoracion.aspecto === aspecto
        )?.puntuacion ?? 0;

    }

    previsualizarValoracion(
    aspecto: string,
    puntuacion: number
): void {

    if (
        this.procesando() ||
        !this.esPuntuacionValida(puntuacion)
    ) {
        return;
    }

    this.valoracionPrevia.set({

        aspecto,
        puntuacion

    });

}

limpiarPrevisualizacion(): void {

    this.valoracionPrevia.set(null);

}

obtenerPuntuacionVisual(aspecto: string): number {

    const previa = this.valoracionPrevia();

    if (previa?.aspecto === aspecto) {

        return previa.puntuacion;

    }

    return this.obtenerPuntuacion(aspecto);

}

  puntuarAspecto(
    aspecto: string,
    puntuacion: number
): void {

    const solicitud = this.solicitud();

    if (
        this.procesando() ||
        !solicitud ||
        !solicitud.aspectos.includes(aspecto) ||
        !this.esPuntuacionValida(puntuacion)
    ) {
        return;
    }

    this.error.set('');

    this.valoraciones.update(actuales => [

        ...actuales.filter(
            valoracion => valoracion.aspecto !== aspecto
        ),

        {
            aspecto,
            puntuacion
        }

    ]);

    this.limpiarPrevisualizacion();

}

    esPuntuacionValida(puntuacion: number): boolean {

    return Number.isInteger(puntuacion * 2) &&
        puntuacion >= 1 &&
        puntuacion <= 5;

}
obtenerRellenoEstrella(
    aspecto: string,
    nivel: number
): number {

    const puntuacion =
        this.obtenerPuntuacionVisual(aspecto);

    return Math.max(
        0,
        Math.min(1, puntuacion - nivel + 1)
    ) * 100;

}
   obtenerEtiqueta(puntuacion: number): string {

    switch (puntuacion) {

        case 1:
            return 'Muy deficiente';

        case 1.5:
            return 'Entre muy deficiente y deficiente';

        case 2:
            return 'Deficiente';

        case 2.5:
            return 'Entre deficiente y aceptable';

        case 3:
            return 'Aceptable';

        case 3.5:
            return 'Entre aceptable y bueno';

        case 4:
            return 'Bueno';

        case 4.5:
            return 'Entre bueno y excelente';

        case 5:
            return 'Excelente';

        default:
            return 'Sin valorar';

    }

}

async renovarImagen(): Promise<void> {

    if (this.renovacionIntentada) {

        this.imagenError.set(true);

        return;

    }

    const solicitud = this.solicitud();

    if (!solicitud) {
        return;
    }

    const usuarioId = this.sesion.usuarioId();

    this.renovacionIntentada = true;

    const imagenAnterior = this.obra()?.imagen;

    this.imagenError.set(true);

    const obra =
        await this.servicioObras.cargarObra(
            solicitud.obraId
        );

    if (
        usuarioId !== this.sesion.usuarioId() ||
        !this.solicitud()
    ) {
        return;
    }

    if (!obra) {

        this.accesoObra.set(false);

        return;

    }

    if (
        obra.imagen &&
        obra.imagen !== imagenAnterior
    ) {

        this.imagenError.set(false);

    }

}
    async descargar(): Promise<void> {

        if (this.descargando()) {
            return;
        }

        const obra = this.obra();

        if (!obra) {
            return;
        }

        this.errorDescarga.set('');
        this.mensajeDescarga.set('');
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

    ngOnInit(): void {

    void this.consultarSolicitud();

}

async consultarSolicitud(): Promise<void> {

    const usuarioId = this.sesion.usuarioId();

    this.cargando.set(true);
    this.error.set('');
    this.accesoObra.set(false);
    this.solicitudConfirmada.set(false);
    this.imagenError.set(false);
    this.renovacionIntentada = false;

    try {

        const solicitud =
            await this.servicio.cargarSolicitud(this.id);

        if (usuarioId !== this.sesion.usuarioId()) {
            return;
        }

        if (
            !solicitud ||
            solicitud.evaluadorId !== usuarioId ||
            solicitud.estado !== 'aceptada'
        ) {

            this.error.set(
                this.servicio.error() ||
                'La solicitud no está disponible para evaluación.'
            );

            return;

        }

        this.solicitudConfirmada.set(true);
        this.cargandoObra.set(true);

        const obra =
            await this.servicioObras.cargarObra(
                solicitud.obraId
            );

        if (usuarioId !== this.sesion.usuarioId()) {
            return;
        }

        this.accesoObra.set(!!obra);

        if (!obra) {

            this.errorDescarga.set(
                this.servicioObras.error() ||
                'No se pudo recuperar la obra.'
            );

        }

    } finally {

        this.cargando.set(false);
        this.cargandoObra.set(false);

    }

}

  async entregar(): Promise<void> {

    if (this.procesando()) {
        return;
    }

    this.error.set('');
    this.limpiarPrevisualizacion();

    if (!this.puedeEntregar()) {

        this.error.set(
            'Completa todas las valoraciones y redacta una reseña de entre 50 y 10000 caracteres.'
        );

        return;

    }

    const usuarioId = this.sesion.usuarioId();

    const entregada =
        await this.servicio.entregarResena(

            this.id,
            usuarioId,
            this.contenido().trim(),
            this.valoraciones()

        );

    if (usuarioId !== this.sesion.usuarioId()) {
        return;
    }

    if (!entregada) {

        this.error.set(

            this.servicio.error() ||
            'No se pudo entregar la reseña.'

        );

        return;

    }

    this.accesoObra.set(false);

    await this.router.navigate([
        '/peer-to-peer/mis-trabajos'
    ]);

}

}