import {
    Injectable,
    signal,
    inject,
    effect
} from '@angular/core';

import {
    HttpClient,
    HttpHeaders
} from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import {
    Obra,
    VisibilidadObra,
    DatosPublicacionObra
} from '../models/obra.model';

import { SesionService } from './sesion.service';

interface RespuestaObra {

    success: boolean;
    obra: Obra;

}

interface RespuestaObras {

    success: boolean;
    obras: Obra[];

}

@Injectable({
    providedIn: 'root'
})
export class ObrasService {

    private http = inject(HttpClient);
    private sesion = inject(SesionService);

    private readonly API_URL =
        'http://127.0.0.1:3000/api/obras';

    private obras = signal<Obra[]>([]);

    private versionSesion = 0;

    private versionCarga = 0;

    cargando = signal(false);
    error = signal('');

    constructor() {

        effect(() => {

            const usuarioId = this.sesion.usuarioId();

            this.versionSesion++;

            this.obras.set([]);
            this.error.set('');
            this.cargando.set(false);

            if (usuarioId) {

                void this.cargarObras();

            }

        });

    }

    // =====================================================
    // AUTENTICACIÓN
    // =====================================================

    private async obtenerHeaders(): Promise<HttpHeaders> {

        const token = await this.sesion.obtenerToken();

        if (!token) {

            throw new Error(
                'Debes iniciar sesión.'
            );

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
            this.sesion.usuarioId() === usuarioId &&
            this.versionSesion === version
        );

    }

    // =====================================================
    // CARGAR OBRAS DESDE EL BACKEND
    // =====================================================

    async cargarObras(): Promise<boolean> {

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

            const [publicas, propias] = await Promise.all([

                firstValueFrom(

                    this.http.get<RespuestaObras>(
                        `${this.API_URL}/publicas`,
                        { headers }
                    )

                ),

                firstValueFrom(

                    this.http.get<RespuestaObras>(
                        `${this.API_URL}/mis-obras`,
                        { headers }
                    )

                )

            ]);

            if (
                !this.sesionVigente(usuarioId, version) ||
                carga !== this.versionCarga
            ) {
                return false;
            }

            const obrasUnicas = new Map<string, Obra>();

            for (const obra of publicas.obras) {

                obrasUnicas.set(obra.id, obra);

            }

            for (const obra of propias.obras) {

                obrasUnicas.set(obra.id, obra);

            }

            this.obras.set(
                Array.from(obrasUnicas.values())
            );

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
    // CONSULTAS LOCALES
    // =====================================================

    obtenerObras(): Obra[] {

        if (!this.sesion.autenticado()) {
            return [];
        }

        return this.obras();

    }

    obtenerPorId(id: string): Obra | undefined {

        return this.obtenerObras().find(
            obra => obra.id === id
        );

    }

    obtenerObrasPublicas(): Obra[] {

        return this.obtenerObras().filter(
            obra => obra.visibilidad === 'publica'
        );

    }

    obtenerMisObras(usuarioId: string): Obra[] {

        if (usuarioId !== this.sesion.usuarioId()) {
            return [];
        }

        return this.obtenerObras()
            .filter(obra => obra.autorId === usuarioId)
            .sort((a, b) =>

                new Date(b.fechaCreacion).getTime() -
                new Date(a.fechaCreacion).getTime()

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

    // =====================================================
    // PUBLICAR OBRA
    // =====================================================

    async publicarObra(
        datos: DatosPublicacionObra
    ): Promise<boolean> {

        const usuarioId = this.sesion.usuarioId();
        const version = this.versionSesion;

        this.error.set('');

        if (!usuarioId) {

            this.error.set('Debes iniciar sesión.');

            return false;

        }

        try {

            const headers = await this.obtenerHeaders();

            const formulario = new FormData();

            formulario.append(
                'archivo',
                datos.archivo,
                datos.archivo.name
            );

            formulario.append('titulo', datos.titulo);
            formulario.append('descripcion', datos.descripcion);
            formulario.append('categoria', datos.categoria);
            formulario.append('etiquetas', datos.etiquetas.join(','));
            formulario.append('visibilidad', datos.visibilidad);

            const respuesta = await firstValueFrom(

                this.http.post<RespuestaObra>(
                    `${this.API_URL}/subir`,
                    formulario,
                    { headers }
                )

            );

            if (!this.sesionVigente(usuarioId, version)) {
                return false;
            }

            this.versionCarga++;
            this.cargando.set(false);

            this.guardarEnMemoria(respuesta.obra);

            return true;

        } catch (error) {

            if (this.sesionVigente(usuarioId, version)) {

                this.error.set(
                    this.obtenerMensajeError(error)
                );

            }

            return false;

        }

    }

    // =====================================================
    // CONSULTAR OBRA INDIVIDUAL
    // =====================================================

    async cargarObra(
        obraId: string
    ): Promise<Obra | undefined> {

        const usuarioId = this.sesion.usuarioId();
        const version = this.versionSesion;

        if (!usuarioId || !obraId) {
            return undefined;
        }

        this.error.set('');

        try {

            const headers = await this.obtenerHeaders();

            const respuesta = await firstValueFrom(

                this.http.get<RespuestaObra>(
                    `${this.API_URL}/${encodeURIComponent(obraId)}`,
                    { headers }
                )

            );

            if (!this.sesionVigente(usuarioId, version)) {
                return undefined;
            }

            this.guardarEnMemoria(respuesta.obra);

            return respuesta.obra;

        } catch (error: any) {

            if (this.sesionVigente(usuarioId, version)) {

                if (
                    error?.status === 403 ||
                    error?.status === 404
                ) {

                    this.obras.update(actuales =>

                        actuales.filter(
                            obra => obra.id !== obraId
                        )

                    );

                }

                this.error.set(
                    this.obtenerMensajeError(error)
                );

            }

            return undefined;

        }

    }

    // =====================================================
    // CAMBIAR VISIBILIDAD
    // =====================================================

    async cambiarVisibilidad(
        obraId: string,
        usuarioId: string,
        visibilidad: VisibilidadObra
    ): Promise<boolean> {

        const version = this.versionSesion;

        this.error.set('');

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return false;
        }

        try {

            const headers = await this.obtenerHeaders();

            const respuesta = await firstValueFrom(

                this.http.patch<RespuestaObra>(
                    `${this.API_URL}/${encodeURIComponent(obraId)}/visibilidad`,
                    { visibilidad },
                    { headers }
                )

            );

            if (!this.sesionVigente(usuarioId, version)) {
                return false;
            }

            this.versionCarga++;
            this.cargando.set(false);

            this.guardarEnMemoria(respuesta.obra);

            return true;

        } catch (error) {

            if (this.sesionVigente(usuarioId, version)) {

                this.error.set(
                    this.obtenerMensajeError(error)
                );

            }

            return false;

        }

    }

    // =====================================================
    // ACCESO LOCAL A OBRAS
    // =====================================================

    obtenerObraAccesible(
        obraId: string,
        usuarioId: string
    ): Obra | undefined {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return undefined;
        }

        return this.obtenerPorId(obraId);

    }

    // =====================================================
    // ACTUALIZAR SIGNAL LOCAL
    // =====================================================

    private guardarEnMemoria(obra: Obra): void {

        this.obras.update(actuales => [

            obra,

            ...actuales.filter(
                existente => existente.id !== obra.id
            )

        ]);

    }

    // =====================================================
    // COMPATIBILIDAD TEMPORAL
    // =====================================================

   async registrarVisualizacion(
    obraId: string,
    usuarioId: string
): Promise<void> {

    const version = this.versionSesion;

    if (
        !usuarioId ||
        usuarioId !== this.sesion.usuarioId()
    ) {
        return;
    }

    const obra = this.obtenerPorId(obraId);

    if (!obra || obra.autorId === usuarioId) {
        return;
    }

    try {

        const headers = await this.obtenerHeaders();

        const respuesta = await firstValueFrom(

            this.http.post<{

                success: boolean;
                visualizaciones: number;

            }>(

                `${this.API_URL}/${encodeURIComponent(obraId)}/visualizaciones`,

                {},

                { headers }

            )

        );

        if (!this.sesionVigente(usuarioId, version)) {
            return;
        }

        this.obras.update(actuales =>

            actuales.map(obra =>

                obra.id === obraId

                    ? {

                        ...obra,

                        visualizaciones: Math.max(
                            obra.visualizaciones,
                            respuesta.visualizaciones
                        )

                    }

                    : obra

            )

        );

    } catch (error) {

        console.error(
            'No se pudo registrar la visualización:',
            error
        );

    }

}
  actualizarTotalDescargas(
    obraId: string,
    usuarioId: string,
    totalDescargas: number
): void {

    if (
        !usuarioId ||
        usuarioId !== this.sesion.usuarioId() ||
        !Number.isSafeInteger(totalDescargas) ||
        totalDescargas < 0
    ) {
        return;
    }

    this.obras.update(actuales =>

        actuales.map(obra =>

            obra.id === obraId

                ? {

                    ...obra,

                    descargas: Math.max(
                        obra.descargas,
                        totalDescargas
                    )

                }

                : obra

        )

    );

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
            || 'No se pudo completar la operación.';

    }

}