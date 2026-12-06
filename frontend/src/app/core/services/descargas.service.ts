import { Injectable, inject, signal } from '@angular/core';

import { Descarga } from '../models/descarga.model';
import { ObrasService } from './obras.service';

@Injectable({
    providedIn: 'root'
})
export class DescargasService {

    private servicioObras = inject(ObrasService);

    private descargas = signal<Descarga[]>([]);

    obtenerMisDescargas(usuarioId: string): Descarga[] {

        return this.descargas()
            .filter(descarga =>
                descarga.usuarioId === usuarioId
            )
            .sort((a, b) =>
                new Date(b.fechaDescarga).getTime() -
                new Date(a.fechaDescarga).getTime()
            );

    }

    async descargarObra(
        obraId: string,
        usuarioId: string
    ): Promise<boolean> {

        const obra = this.servicioObras.obtenerObraAccesible(
            obraId,
            usuarioId
        );

        if (!usuarioId || !obra || !obra.imagen) {
            return false;
        }

        try {

            const respuesta = await fetch(obra.imagen);

            if (!respuesta.ok) {
                return false;
            }

            const archivo = await respuesta.blob();

            const extensiones: Record<string, string> = {
                'image/jpeg': 'jpg',
                'image/png': 'png',
                'image/webp': 'webp'
            };

            const extension = extensiones[archivo.type];

            if (!extension || archivo.size === 0) {
                return false;
            }

            const obraActual =
                this.servicioObras.obtenerObraAccesible(
                    obraId,
                    usuarioId
                );

            if (!obraActual) {
                return false;
            }

            const nombre = obraActual.titulo
                .replace(/[<>:"/\\|?*]/g, '_')
                .trim();

            const url = URL.createObjectURL(archivo);

            const enlace = document.createElement('a');

            enlace.href = url;
            enlace.download = `${nombre || 'obra'}.${extension}`;

            document.body.appendChild(enlace);

            enlace.click();

            enlace.remove();

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);

            const registrada =
                this.servicioObras.registrarDescarga(
                    obraId,
                    usuarioId
                );

            if (!registrada) {
                return false;
            }

            const descarga: Descarga = {

                id: crypto.randomUUID(),

                usuarioId,
                obraId,

                fechaDescarga: new Date().toISOString()

            };

            this.descargas.update(actuales =>
                [...actuales, descarga]
            );

            return true;

        } catch (error) {

            console.error('Error al descargar la obra:', error);

            return false;

        }

    }

}