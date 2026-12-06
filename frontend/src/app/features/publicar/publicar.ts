import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ObrasService } from '../../core/services/obras.service';
import { SesionService } from '../../core/services/sesion.service';
import { Obra, VisibilidadObra } from '../../core/models/obra.model';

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
    cargando = signal(false);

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

    puedeGuardar = computed(() =>

        this.sesion.autenticado() &&
        !!this.archivo() &&
        !!this.vistaPrevia() &&
        this.titulo().trim().length >= 3 &&
        this.descripcion().trim().length >= 10 &&
        !!this.categoria() &&
        !this.cargando()

    );

    seleccionarArchivo(evento: Event): void {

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

        this.archivo.set(archivo);
        this.cargando.set(true);

        const lector = new FileReader();

        lector.onload = () => {

            if (this.archivo() !== archivo) {
                return;
            }

            this.vistaPrevia.set(lector.result as string);
            this.cargando.set(false);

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

    quitarArchivo(): void {

        this.archivo.set(null);
        this.vistaPrevia.set('');
        this.cargando.set(false);

    }

    guardar(): void {

        this.error.set('');

        const usuario = this.sesion.usuarioActual();

        if (!this.puedeGuardar() || !usuario) {

            this.error.set(
                'Completa todos los campos requeridos.'
            );

            return;

        }

        const etiquetas = this.etiquetas()
            .split(',')
            .map(etiqueta => etiqueta.trim())
            .filter(etiqueta => etiqueta.length > 0);

        const obra: Obra = {

            id: crypto.randomUUID(),

            autorId: usuario.id,
            autorNombre: usuario.nombre,

            titulo: this.titulo().trim(),
            descripcion: this.descripcion().trim(),

            imagen: this.vistaPrevia(),

            categoria: this.categoria(),
            etiquetas: [...new Set(etiquetas)],

            visibilidad: this.visibilidad(),

            fechaPublicacion: new Date().toISOString(),

            visualizaciones: 0,
            descargas: 0

        };

        this.servicioObras.publicarObra(obra);

        this.router.navigate(['/mis-obras']);

    }

}