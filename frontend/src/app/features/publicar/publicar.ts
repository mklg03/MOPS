import {
    Component,
    inject,
    signal,
    computed
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ObrasService } from '../../core/services/obras.service';
import { SesionService } from '../../core/services/sesion.service';

import {
    DatosPublicacionObra,
    VisibilidadObra
} from '../../core/models/obra.model';

@Component({
    selector: 'app-publicar',
    imports: [FormsModule, RouterLink],
    templateUrl: './publicar.html',
    styleUrl: './publicar.less'
})
export class Publicar {

    private servicioObras = inject(ObrasService);
    private sesion = inject(SesionService);
    private router = inject(Router);

    titulo = signal('');
    descripcion = signal('');
    categoria = signal('');
    etiquetas = signal('');

    visibilidad = signal<VisibilidadObra>('privada');

    archivo = signal<File | null>(null);
    vistaPrevia = signal('');

    error = signal('');

    leyendoArchivo = signal(false);
    subiendoArchivo = signal(false);

    cargando = computed(() =>

        this.leyendoArchivo() ||
        this.subiendoArchivo()

    );

    categorias = [
        'Fotografía',
        'Ilustración',
        'Arte digital',
        'Pintura',
        'Dibujo',
        'Diseño gráfico',
        'Modelado 3D',
        'Otro'
    ];

    etiquetasProcesadas = computed(() => [

        ...new Set(

            this.etiquetas()
                .split(',')
                .map(etiqueta => etiqueta.trim())
                .filter(Boolean)

        )

    ]);

    puedeGuardar = computed(() =>

        this.sesion.autenticado() &&

        !!this.archivo() &&
        !!this.vistaPrevia() &&

        this.titulo().trim().length >= 3 &&
        this.titulo().trim().length <= 150 &&

        this.descripcion().trim().length >= 10 &&
        this.descripcion().trim().length <= 5000 &&

        this.categorias.includes(this.categoria()) &&

        this.etiquetasProcesadas().length <= 15 &&

        this.etiquetasProcesadas().every(
            etiqueta => etiqueta.length <= 50
        ) &&

        !this.cargando()

    );

    // =====================================================
    // SELECCIONAR ARCHIVO
    // =====================================================

    seleccionarArchivo(evento: Event): void {

        if (this.subiendoArchivo()) {
            return;
        }

        this.error.set('');

        const input = evento.target as HTMLInputElement;

        const archivo = input.files?.[0];

        if (!archivo) {
            return;
        }

        this.quitarArchivo();

        const tiposPermitidos = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!tiposPermitidos.includes(archivo.type)) {

            this.error.set(
                'Selecciona una imagen JPG, PNG o WEBP.'
            );

            input.value = '';

            return;

        }

        const limite = 10 * 1024 * 1024;

        if (archivo.size > limite) {

            this.error.set(
                'La imagen no puede superar los 10 MB.'
            );

            input.value = '';

            return;

        }

        if (archivo.size === 0) {

            this.error.set(
                'El archivo seleccionado está vacío.'
            );

            input.value = '';

            return;

        }

        this.archivo.set(archivo);
        this.leyendoArchivo.set(true);

        const lector = new FileReader();

        lector.onload = () => {

            if (this.archivo() !== archivo) {
                return;
            }

            this.vistaPrevia.set(
                lector.result as string
            );

            this.leyendoArchivo.set(false);

        };

        lector.onerror = () => {

            if (this.archivo() !== archivo) {
                return;
            }

            this.quitarArchivo();

            this.error.set(
                'No se pudo leer la imagen.'
            );

        };

        lector.readAsDataURL(archivo);

        input.value = '';

    }

    // =====================================================
    // QUITAR ARCHIVO
    // =====================================================

    quitarArchivo(): void {

        if (this.subiendoArchivo()) {
            return;
        }

        this.archivo.set(null);
        this.vistaPrevia.set('');
        this.leyendoArchivo.set(false);

    }

    // =====================================================
    // GUARDAR OBRA
    // =====================================================

    async guardar(): Promise<void> {

        if (this.subiendoArchivo()) {
            return;
        }

        this.error.set('');

        const archivo = this.archivo();

        if (!this.puedeGuardar() || !archivo) {

            this.error.set(
                'Completa correctamente todos los campos requeridos.'
            );

            return;

        }

        const datos: DatosPublicacionObra = {

            titulo: this.titulo().trim(),

            descripcion: this.descripcion().trim(),

            categoria: this.categoria(),

            etiquetas: this.etiquetasProcesadas(),

            visibilidad: this.visibilidad(),

            archivo

        };

        this.subiendoArchivo.set(true);

        try {

            const resultado =
                await this.servicioObras.publicarObra(datos);

            if (!resultado) {

                this.error.set(

                    this.servicioObras.error() ||
                    'No se pudo guardar la obra.'

                );

                return;

            }

            await this.router.navigate(['/mis-obras']);

        } catch (error) {

            console.error('Error al guardar obra:', error);

            this.error.set(
                'No se pudo completar la operación.'
            );

        } finally {

            this.subiendoArchivo.set(false);

        }

    }

}