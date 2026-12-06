import { Injectable, signal, inject } from '@angular/core';
import { Obra, VisibilidadObra } from '../models/obra.model';
import { SolicitudesService } from './solicitudes.service';

@Injectable({
    providedIn: 'root'
})
export class ObrasService {
private servicioSolicitudes = inject(SolicitudesService);
    private obras = signal<Obra[]>([
        {
            id: 'obra001',
            autorId: 'user001',
            autorNombre: 'Carlos Martínez',
            visibilidad: 'publica',
            titulo: 'Entre montañas',
            descripcion: 'Fotografía de un paisaje montañoso.',
            imagen: '/obras/montanas.jpg',
            categoria: 'Fotografía',
            etiquetas: ['Paisaje', 'Naturaleza'],
            fechaPublicacion: '2026-12-01T10:00:00Z',
            visualizaciones: 0,
            descargas: 0
        },
        {
            id: 'obra002',
            autorId: 'user002',
            autorNombre: 'Laura Pérez',
            visibilidad: 'publica',
            titulo: 'Formas y colores',
            descripcion: 'Ilustración basada en formas geométricas.',
            imagen: '/obras/formas.jpg',
            categoria: 'Ilustración',
            etiquetas: ['Color', 'Geometría'],
            fechaPublicacion: '2026-12-02T10:00:00Z',
            visualizaciones: 0,
            descargas: 0
        },
        {
            id: 'obra003',
            autorId: 'user003',
            autorNombre: 'Daniel Rodríguez',
            visibilidad: 'publica',
            titulo: 'Naturaleza viva',
            descripcion: 'Exploración fotográfica de la naturaleza.',
            imagen: '/obras/naturaleza.jpg',
            categoria: 'Fotografía',
            etiquetas: ['Naturaleza', 'Vegetación'],
            fechaPublicacion: '2026-12-02T12:00:00Z',
            visualizaciones: 0,
            descargas: 0
        },
        {
            id: 'obra004',
            autorId: 'user001',
            autorNombre: 'Carlos Martínez',
            visibilidad: 'publica',
            titulo: 'Atardecer urbano',
            descripcion: 'Fotografía de la ciudad durante el atardecer.',
            imagen: '/obras/atardecer.jpg',
            categoria: 'Fotografía',
            etiquetas: ['Ciudad', 'Atardecer'],
            fechaPublicacion: '2026-12-03T10:00:00Z',
            visualizaciones: 0,
            descargas: 0
        },
        {
            id: 'obra005',
            autorId: 'user001',
            visibilidad: 'publica',
            autorNombre: 'Carlos Martínez',
            titulo: 'Contrastes',
            descripcion: 'Exploración visual de luces y sombras.',
            imagen: '/obras/contrastes.jpg',
            categoria: 'Arte digital',
            etiquetas: ['Contraste', 'Iluminación'],
            fechaPublicacion: '2026-12-04T10:00:00Z',
            visualizaciones: 0,
            descargas: 0
        }
    ]);

    obtenerObras(): Obra[] {

        return this.obras();

    }

    obtenerPorId(id: string): Obra | undefined {

        return this.obras().find(
            obra => obra.id === id
        );

    }

    obtenerObrasPublicas(): Obra[] {

    return this.obras().filter(
        obra => obra.visibilidad === 'publica'
    );

}

cambiarVisibilidad(
    obraId: string,
    usuarioId: string,
    visibilidad: VisibilidadObra
): boolean {

    const obra = this.obtenerPorId(obraId);

    if (!obra || obra.autorId !== usuarioId) {
        return false;
    }

    this.obras.update(actuales =>
        actuales.map(obra =>
            obra.id === obraId
                ? { ...obra, visibilidad }
                : obra
        )
    );

    return true;

}
    obtenerMisObras(usuarioId: string): Obra[] {

        return this.obras().filter(
            obra => obra.autorId === usuarioId
        );

    }

    publicarObra(obra: Obra): void {

        this.obras.update(actuales =>
            [obra, ...actuales]
        );

    }

    buscarObras(termino: string): Obra[] {

        const busqueda = termino.trim().toLowerCase();

       return this.obtenerObrasPublicas().filter(obra =>

            obra.titulo.toLowerCase().includes(busqueda) ||

            obra.descripcion.toLowerCase().includes(busqueda) ||

            obra.autorNombre.toLowerCase().includes(busqueda) ||

            obra.categoria.toLowerCase().includes(busqueda) ||

            obra.etiquetas.some(etiqueta =>
                etiqueta.toLowerCase().includes(busqueda)
            )

        );

    }

    registrarDescarga(
    obraId: string,
    usuarioId: string
): boolean {

    const obra = this.obtenerObraAccesible(
        obraId,
        usuarioId
    );

    if (!obra) {
        return false;
    }

    this.obras.update(actuales =>
        actuales.map(obra =>
            obra.id === obraId
                ? {
                    ...obra,
                    descargas: obra.descargas + 1
                }
                : obra
        )
    );

    return true;

}

    obtenerObraAccesible(
    obraId: string,
    usuarioId: string
): Obra | undefined {

    const obra = this.obtenerPorId(obraId);

    if (!obra || !usuarioId) {
        return undefined;
    }

    const esPropietario =
        obra.autorId === usuarioId;

    const esPublica =
        obra.visibilidad === 'publica';

    const esEvaluador =
        this.servicioSolicitudes.tieneAccesoComoEvaluador(
            obraId,
            usuarioId
        );

    if (
        esPropietario ||
        esPublica ||
        esEvaluador
    ) {
        return obra;
    }

    return undefined;

}

registrarVisualizacion(
    obraId: string,
    usuarioId: string
): void {

    const obra = this.obtenerObraAccesible(
        obraId,
        usuarioId
    );

    if (!obra || obra.autorId === usuarioId) {
        return;
    }

    this.obras.update(actuales =>
        actuales.map(obra =>
            obra.id === obraId
                ? {
                    ...obra,
                    visualizaciones: obra.visualizaciones + 1
                }
                : obra
        )
    );

}

}