import {
    Injectable,
    inject,
    signal,
    effect,
    untracked
} from '@angular/core';

import {
    HttpClient,
    HttpHeaders
} from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import { Descarga } from '../models/descarga.model';
import { ObrasService } from './obras.service';
import { SesionService } from './sesion.service';

interface RespuestaDescargas {

    success: boolean;
    descargas: Descarga[];

}

interface RespuestaDescarga {

    success: boolean;
    descarga: Descarga;
    totalDescargas: number;
    urlDescarga: string;
    nombreArchivo: string;

}

@Injectable({
    providedIn: 'root'
})
export class DescargasService {

    private http = inject(HttpClient);
    private sesion = inject(SesionService);
    private servicioObras = inject(ObrasService);

    private readonly API_URL =
        'http://127.0.0.1:3000/api/descargas';

    private descargas = signal<Descarga[]>([]);

    private versionSesion = 0;
    private versionCarga = 0;

    cargando = signal(false);
    error = signal('');

    constructor() {

        effect(() => {

            const usuarioId = this.sesion.usuarioId();

            this.versionSesion++;
            this.versionCarga++;

            this.descargas.set([]);
            this.error.set('');
            this.cargando.set(false);

            if (usuarioId) {

                untracked(() => {

                    void this.cargarDescargas();

                });

            }

        });

    }

    // =====================================================
    // AUTENTICACIÓN
    // =====================================================

    private async obtenerHeaders(): Promise<HttpHeaders> {

        const token = await this.sesion.obtenerToken();

        if (!token) {

            throw new Error('Debes iniciar sesión.');

        }

        return new HttpHeaders({

            Authorization: `Bearer ${token}`

        });

    }

    private sesionVigente(
        usuarioId: string,
        version: number
    ): boolean {

        return (
            usuarioId === this.sesion.usuarioId() &&
            version === this.versionSesion
        );

    }

    // =====================================================
    // CARGAR HISTORIAL
    // =====================================================

    async cargarDescargas(): Promise<boolean> {

        const usuarioId = this.sesion.usuarioId();
        const version = this.versionSesion;
        const carga = ++this.versionCarga;

        if (!usuarioId) {
            return false;
        }

        this.cargando.set(true);
        this.error.set('');

        try {

            const headers = await this.obtenerHeaders();

            if (!this.sesionVigente(usuarioId, version)) {
                return false;
            }

            const respuesta = await firstValueFrom(

                this.http.get<RespuestaDescargas>(
                    `${this.API_URL}/mis-descargas`,
                    { headers }
                )

            );

            if (
                !this.sesionVigente(usuarioId, version) ||
                carga !== this.versionCarga
            ) {
                return false;
            }

            this.descargas.set(respuesta.descargas);

            return true;

        } catch (error) {

            if (
                this.sesionVigente(usuarioId, version) &&
                carga === this.versionCarga
            ) {

                this.error.set(
                    this.obtenerMensajeError(error)
                );

            }

            return false;

        } finally {

            if (
                this.sesionVigente(usuarioId, version) &&
                carga === this.versionCarga
            ) {

                this.cargando.set(false);

            }

        }

    }

    // =====================================================
    // CONSULTAR HISTORIAL LOCAL
    // =====================================================

    obtenerMisDescargas(usuarioId: string): Descarga[] {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return [];
        }

        return this.descargas()
            .filter(descarga =>
                descarga.usuarioId === usuarioId
            )
            .sort((a, b) =>
                new Date(b.fechaDescarga).getTime() -
                new Date(a.fechaDescarga).getTime()
            );

    }

    // =====================================================
    // DESCARGAR OBRA
    // =====================================================

    async descargarObra(
        obraId: string,
        usuarioId: string
    ): Promise<boolean> {

        const version = this.versionSesion;

        this.error.set('');

        if (
            !obraId ||
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return false;
        }

        try {

            const headers = await this.obtenerHeaders();

            if (!this.sesionVigente(usuarioId, version)) {
                return false;
            }

            const respuesta = await firstValueFrom(

                this.http.post<RespuestaDescarga>(

                    `${this.API_URL}/${encodeURIComponent(obraId)}`,

                    {},

                    { headers }

                )

            );

            if (!this.sesionVigente(usuarioId, version)) {
                return false;
            }

            // Actualizar historial local.

            this.descargas.update(actuales => [

                respuesta.descarga,

                ...actuales.filter(
                    descarga =>
                        descarga.id !== respuesta.descarga.id
                )

            ]);

            // Actualizar contador de la obra.

            this.servicioObras.actualizarTotalDescargas(
                obraId,
                usuarioId,
                respuesta.totalDescargas
            );

            // Iniciar descarga mediante URL firmada.

            const enlace = document.createElement('a');

            enlace.href = respuesta.urlDescarga;
            enlace.download = respuesta.nombreArchivo;
            enlace.rel = 'noopener noreferrer';

            document.body.appendChild(enlace);

            enlace.click();

            enlace.remove();

            // Sincronizar historial con Firestore.

            void this.cargarDescargas();

            return true;

        } catch (error) {

            if (this.sesionVigente(usuarioId, version)) {

                this.error.set(
                    this.obtenerMensajeError(error)
                );

            }

            console.error(
                'Error al descargar la obra:',
                error
            );

            return false;

        }

    }

    // =====================================================
    // ERRORES
    // =====================================================

    private obtenerMensajeError(error: any): string {

        if (error?.status === 0) {

            return 'No se pudo establecer conexión con el servidor de MOPS.';

        }

        return error?.error?.error
            || error?.message
            || 'No se pudo completar la descarga.';

    }

}