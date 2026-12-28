import {
    Injectable,
    signal,
    inject,
    effect,
    untracked
} from '@angular/core';

import {
    HttpClient,
    HttpHeaders
} from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import { Solicitud } from '../models/solicitud.model';

import {
    Resena,
    ValoracionAspecto
} from '../models/resena.model';

import { CreditosService } from './creditos.service';
import { SesionService } from './sesion.service';

interface RespuestaSolicitudes {
    success: boolean;
    solicitudes: Solicitud[];
}

interface RespuestaSolicitud {
    success: boolean;
    solicitud: Solicitud;
    saldoDisponible?: number;
    resena?: Resena;
}

interface RespuestaResenas {
    success: boolean;
    resenas: Resena[];
}

@Injectable({
    providedIn: 'root'
})
export class SolicitudesService {

    private http = inject(HttpClient);
    private servicioCreditos = inject(CreditosService);
    private sesion = inject(SesionService);

    private readonly API_URL =
        'http://127.0.0.1:3000/api/solicitudes';

    private readonly RESENAS_URL =
        'http://127.0.0.1:3000/api/resenas';

    private solicitudes = signal<Solicitud[]>([]);
    private resenas = signal<Resena[]>([]);

    private versionSesion = 0;
    private versionCarga = 0;

    cargando = signal(false);
    procesando = signal(false);
    error = signal('');

    constructor() {

        effect(() => {

            const usuarioId = this.sesion.usuarioId();

            this.versionSesion++;
            this.versionCarga++;

            this.solicitudes.set([]);
            this.resenas.set([]);

            this.cargando.set(false);
            this.procesando.set(false);
            this.error.set('');

            if (usuarioId) {

                untracked(() => {
                    void this.cargarSolicitudes();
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
    // CARGAR SOLICITUDES Y RESEÑAS
    // =====================================================

    async cargarSolicitudes(): Promise<boolean> {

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

            const [
                disponibles,
                misSolicitudes,
                misTrabajos,
                recibidas,
                elaboradas
            ] = await Promise.all([

                firstValueFrom(
                    this.http.get<RespuestaSolicitudes>(
                        `${this.API_URL}/disponibles`,
                        { headers }
                    )
                ),

                firstValueFrom(
                    this.http.get<RespuestaSolicitudes>(
                        `${this.API_URL}/mis-solicitudes`,
                        { headers }
                    )
                ),

                firstValueFrom(
                    this.http.get<RespuestaSolicitudes>(
                        `${this.API_URL}/mis-trabajos`,
                        { headers }
                    )
                ),

                firstValueFrom(
                    this.http.get<RespuestaResenas>(
                        `${this.RESENAS_URL}/recibidas`,
                        { headers }
                    )
                ),

                firstValueFrom(
                    this.http.get<RespuestaResenas>(
                        `${this.RESENAS_URL}/elaboradas`,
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

            const mapaSolicitudes =
                new Map<string, Solicitud>();

            const mapaResenas =
                new Map<string, Resena>();

            [
                ...disponibles.solicitudes,
                ...misSolicitudes.solicitudes,
                ...misTrabajos.solicitudes

            ].forEach(solicitud => {

                mapaSolicitudes.set(
                    solicitud.id,
                    solicitud
                );

            });

            [
                ...recibidas.resenas,
                ...elaboradas.resenas

            ].forEach(resena => {

                mapaResenas.set(
                    resena.id,
                    resena
                );

            });

            this.solicitudes.set([
                ...mapaSolicitudes.values()
            ]);

            this.resenas.set([
                ...mapaResenas.values()
            ]);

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
    // CONSULTAR SOLICITUD INDIVIDUAL
    // =====================================================

    async cargarSolicitud(
        id: string
    ): Promise<Solicitud | undefined> {

        const usuarioId = this.sesion.usuarioId();
        const version = this.versionSesion;

        if (!usuarioId || !id) {
            return undefined;
        }

        try {

            const headers = await this.obtenerHeaders();

            if (!this.sesionVigente(usuarioId, version)) {
                return undefined;
            }

            const respuesta = await firstValueFrom(

                this.http.get<RespuestaSolicitud>(
                    `${this.API_URL}/${encodeURIComponent(id)}`,
                    { headers }
                )

            );

            if (!this.sesionVigente(usuarioId, version)) {
                return undefined;
            }

            this.guardarSolicitud(respuesta.solicitud);

            return respuesta.solicitud;

        } catch (error: any) {

            if (this.sesionVigente(usuarioId, version)) {

                if (
                    error?.status === 403 ||
                    error?.status === 404
                ) {

                    this.solicitudes.update(lista =>
                        lista.filter(solicitud =>
                            solicitud.id !== id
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
    // CONSULTAS LOCALES
    // =====================================================

    obtenerSolicitudes(): Solicitud[] {

        return this.sesion.usuarioId()
            ? this.solicitudes()
            : [];

    }

    obtenerDisponibles(
        usuarioId: string
    ): Solicitud[] {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return [];
        }

        return this.obtenerSolicitudes().filter(
            solicitud =>

                solicitud.estado === 'disponible' &&
                solicitud.autorId !== usuarioId
        );

    }

    obtenerPorId(
        id: string
    ): Solicitud | undefined {

        return this.obtenerSolicitudes().find(
            solicitud => solicitud.id === id
        );

    }

    obtenerMisTrabajos(
        usuarioId: string
    ): Solicitud[] {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return [];
        }

        return this.obtenerSolicitudes().filter(
            solicitud =>
                solicitud.evaluadorId === usuarioId
        );

    }

    obtenerMisSolicitudes(
        usuarioId: string
    ): Solicitud[] {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return [];
        }

        return this.obtenerSolicitudes().filter(
            solicitud =>
                solicitud.autorId === usuarioId
        );

    }

    // =====================================================
    // CONSULTAS DE RESEÑAS
    // =====================================================

    obtenerResenasRecibidas(
        usuarioId: string
    ): Resena[] {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return [];
        }

        return this.resenas().filter(
            resena => resena.autorId === usuarioId
        );

    }

    obtenerResenasPorObra(
        obraId: string
    ): Resena[] {

        const usuarioId = this.sesion.usuarioId();

        if (!usuarioId) {
            return [];
        }

        return this.resenas().filter(
            resena =>

                resena.obraId === obraId &&
                resena.autorId === usuarioId
        );

    }

    obtenerResenaPorSolicitud(
        solicitudId: string
    ): Resena | undefined {

        if (!this.sesion.usuarioId()) {
            return undefined;
        }

        return this.resenas().find(
            resena =>
                resena.solicitudId === solicitudId
        );

    }

    tieneAccesoComoEvaluador(
        obraId: string,
        usuarioId: string
    ): boolean {

        if (
            !usuarioId ||
            usuarioId !== this.sesion.usuarioId()
        ) {
            return false;
        }

        return this.obtenerSolicitudes().some(
            solicitud =>

                solicitud.obraId === obraId &&
                solicitud.evaluadorId === usuarioId &&
                solicitud.estado === 'aceptada'
        );

    }

    // =====================================================
    // CREAR SOLICITUD
    // =====================================================

    async crearSolicitud(
        solicitud: Solicitud
    ): Promise<boolean> {

        if (
            solicitud.autorId !== this.sesion.usuarioId()
        ) {
            return false;
        }

        return this.ejecutarOperacion(

            this.API_URL,

            {
                obraId: solicitud.obraId,
                descripcion: solicitud.descripcion,
                aspectos: solicitud.aspectos
            },

            true

        );

    }

    // =====================================================
    // ACEPTAR SOLICITUD
    // =====================================================

    async aceptarSolicitud(
        id: string,
        evaluadorId: string
    ): Promise<boolean> {

        if (
            evaluadorId !== this.sesion.usuarioId()
        ) {
            return false;
        }

        return this.ejecutarOperacion(
            `${this.API_URL}/${encodeURIComponent(id)}/aceptar`,
            {}
        );

    }

    // =====================================================
    // ENTREGAR RESEÑA
    // =====================================================

    async entregarResena(
        solicitudId: string,
        evaluadorId: string,
        contenido: string,
        valoraciones: ValoracionAspecto[]
    ): Promise<boolean> {

        if (
            evaluadorId !== this.sesion.usuarioId()
        ) {
            return false;
        }

        return this.ejecutarOperacion(

            `${this.API_URL}/${encodeURIComponent(solicitudId)}/entregar`,

            {
                contenido,
                valoraciones
            }

        );

    }

    // =====================================================
    // COMPLETAR SOLICITUD
    // =====================================================

    async completarSolicitud(
        id: string,
        autorId: string
    ): Promise<boolean> {

        if (
            autorId !== this.sesion.usuarioId()
        ) {
            return false;
        }

        return this.ejecutarOperacion(

            `${this.API_URL}/${encodeURIComponent(id)}/completar`,

            {},

            true

        );

    }

    // =====================================================
    // CANCELAR SOLICITUD
    // =====================================================

    async cancelarSolicitud(
        id: string,
        autorId: string
    ): Promise<boolean> {

        if (
            autorId !== this.sesion.usuarioId()
        ) {
            return false;
        }

        return this.ejecutarOperacion(

            `${this.API_URL}/${encodeURIComponent(id)}/cancelar`,

            {},

            true

        );

    }

    // =====================================================
    // EJECUTAR OPERACIONES HTTP
    // =====================================================

    private async ejecutarOperacion(
        url: string,
        datos: object,
        actualizarCreditos = false
    ): Promise<boolean> {

        const usuarioId = this.sesion.usuarioId();
        const version = this.versionSesion;

        if (!usuarioId || this.procesando()) {
            return false;
        }

        this.procesando.set(true);
        this.error.set('');

        try {

            const headers = await this.obtenerHeaders();

            if (!this.sesionVigente(usuarioId, version)) {
                return false;
            }

            const respuesta = await firstValueFrom(

                this.http.post<RespuestaSolicitud>(
                    url,
                    datos,
                    { headers }
                )

            );

            if (!this.sesionVigente(usuarioId, version)) {
                return false;
            }

            // Invalidar cargas anteriores a la operación.

            this.versionCarga++;
            this.cargando.set(false);

            this.guardarSolicitud(
                respuesta.solicitud
            );

            if (respuesta.resena) {

                this.guardarResena(
                    respuesta.resena
                );

            }

            if (actualizarCreditos) {

                await this.servicioCreditos.cargarCreditos();

            }

            return this.sesionVigente(
                usuarioId,
                version
            );

        } catch (error) {

            if (this.sesionVigente(usuarioId, version)) {

                this.error.set(
                    this.obtenerMensajeError(error)
                );

            }

            return false;

        } finally {

            if (this.sesionVigente(usuarioId, version)) {

                this.procesando.set(false);

            }

        }

    }

    // =====================================================
    // ACTUALIZAR MEMORIA LOCAL
    // =====================================================

    private guardarSolicitud(
        solicitud: Solicitud
    ): void {

        this.solicitudes.update(lista => [

            solicitud,

            ...lista.filter(
                elemento =>
                    elemento.id !== solicitud.id
            )

        ]);

    }

    private guardarResena(
        resena: Resena
    ): void {

        this.resenas.update(lista => [

            resena,

            ...lista.filter(
                elemento =>
                    elemento.id !== resena.id
            )

        ]);

    }

    // =====================================================
    // ERRORES
    // =====================================================

    private obtenerMensajeError(
        error: any
    ): string {

        if (error?.status === 0) {

            return 'No se pudo establecer conexión con el servidor de MOPS.';

        }

        return error?.error?.error
            || error?.message
            || 'No se pudo realizar la operación.';

    }

}