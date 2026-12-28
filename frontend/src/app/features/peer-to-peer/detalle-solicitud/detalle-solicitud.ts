import {
    Component,
    inject,
    computed,
    signal
} from '@angular/core';

import {
    ActivatedRoute,
    Router,
    RouterLink
} from '@angular/router';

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

    private servicioObras = inject(ObrasService);
    private servicio = inject(SolicitudesService);
    private sesion = inject(SesionService);

    private ruta = inject(ActivatedRoute);
    private router = inject(Router);

    private id = this.ruta.snapshot.paramMap.get('id') ?? '';

    imagenError = signal(false);

    cargando = signal(true);
    cargandoObra = signal(false);
    accesoObra = signal(false);

    error = signal('');

    procesando = this.servicio.procesando;

    private renovacionIntentada = false;

    // =====================================================
    // SOLICITUD
    // =====================================================

    solicitud = computed(() =>

        this.servicio.obtenerPorId(this.id)

    );

    // =====================================================
    // OBRA
    // =====================================================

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

    // =====================================================
    // VALIDAR ACEPTACIÓN
    // =====================================================

    puedeAceptar = computed(() => {

        const solicitud = this.solicitud();
        const usuarioId = this.sesion.usuarioId();

        return !!solicitud &&
            !!usuarioId &&
            !this.cargando() &&
            !this.procesando() &&
            solicitud.estado === 'disponible' &&
            solicitud.autorId !== usuarioId;

    });

    // =====================================================
    // INICIALIZACIÓN
    // =====================================================

    ngOnInit(): void {

        void this.consultarSolicitud();

    }

    async consultarSolicitud(): Promise<void> {

        this.cargando.set(true);
        this.error.set('');

        this.accesoObra.set(false);
        this.imagenError.set(false);
        this.renovacionIntentada = false;

        try {

            const solicitud =
                await this.servicio.cargarSolicitud(this.id);

            if (!solicitud) {

                this.error.set(

                    this.servicio.error() ||
                    'No se encontró la solicitud.'

                );

                return;

            }

            await this.consultarObra(solicitud.obraId);

        } finally {

            this.cargando.set(false);

        }

    }

    // =====================================================
    // CONSULTAR OBRA
    // =====================================================

    private async consultarObra(
        obraId: string
    ): Promise<void> {

        this.cargandoObra.set(true);
        this.accesoObra.set(false);
        this.imagenError.set(false);

        try {

            const obra =
                await this.servicioObras.cargarObra(obraId);

            this.accesoObra.set(!!obra);

        } finally {

            this.cargandoObra.set(false);

        }

    }

    // =====================================================
    // RENOVAR IMAGEN
    // =====================================================

    async renovarImagen(): Promise<void> {

        if (this.renovacionIntentada) {

            this.imagenError.set(true);

            return;

        }

        const solicitud = this.solicitud();

        if (!solicitud) {
            return;
        }

        this.renovacionIntentada = true;

        const imagenAnterior = this.obra()?.imagen;

        this.imagenError.set(true);

        const obra =
            await this.servicioObras.cargarObra(
                solicitud.obraId
            );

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

    // =====================================================
    // ACEPTAR SOLICITUD
    // =====================================================

    async aceptar(): Promise<void> {

        if (!this.puedeAceptar()) {
            return;
        }

        this.error.set('');

        const usuarioId = this.sesion.usuarioId();

        const aceptada =
            await this.servicio.aceptarSolicitud(
                this.id,
                usuarioId
            );

        if (!aceptada) {

            const mensaje =
                this.servicio.error() ||
                'No se pudo aceptar la solicitud.';

            await this.consultarSolicitud();

            this.error.set(mensaje);

            return;

        }

        if (usuarioId !== this.sesion.usuarioId()) {
            return;
        }

        const solicitud = this.solicitud();

        if (solicitud) {

            await this.consultarObra(
                solicitud.obraId
            );

        }

        if (usuarioId !== this.sesion.usuarioId()) {
            return;
        }

        await this.router.navigate([
            '/peer-to-peer/mis-trabajos'
        ]);

    }

}