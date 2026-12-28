import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    User
} from 'firebase/auth';

import { firebaseAuth } from '../config/firebase.config';
import { Usuario } from '../models/usuario.model';

interface RespuestaUsuario {
    success: boolean;
    usuario: Usuario;
}

@Injectable({
    providedIn: 'root'
})
export class SesionService {

    private http = inject(HttpClient);

    private readonly API_URL =
        'http://127.0.0.1:3000/api/usuarios';

    private usuarios = signal<Usuario[]>([]);

    private idUsuarioActivo = signal<string | null>(null);

    private versionSesion = 0;

    inicializando = signal(true);

    procesando = signal(false);

    errorSesion = signal('');

    usuarioActual = computed(() =>

        this.usuarios().find(
            usuario => usuario.id === this.idUsuarioActivo()
        ) ?? null

    );

    autenticado = computed(
        () => this.usuarioActual() !== null
    );

    usuarioId = computed(
        () => this.usuarioActual()?.id ?? ''
    );

    saldo = computed(
        () => this.usuarioActual()?.tokens ?? 0
    );

    private resolverInicializacion!: () => void;

    private inicializacion = new Promise<void>(resolve => {
        this.resolverInicializacion = resolve;
    });

    constructor() {

        onAuthStateChanged(firebaseAuth, async usuarioFirebase => {

            const version = ++this.versionSesion;

            this.idUsuarioActivo.set(null);

            try {

                if (usuarioFirebase && !this.procesando()) {

                    const usuario =
                        await this.recuperarPerfil(usuarioFirebase);

                    if (version === this.versionSesion) {
                        this.establecerUsuario(usuario);
                    }

                }

            } catch (error) {

                if (version === this.versionSesion) {
                    this.errorSesion.set(
                        this.obtenerMensajeError(error)
                    );
                }

            } finally {

                this.inicializando.set(false);
                this.resolverInicializacion();

            }

        });

    }

    esperarInicializacion(): Promise<void> {
        return this.inicializacion;
    }

    async obtenerToken(): Promise<string | null> {

        const usuario = firebaseAuth.currentUser;

        return usuario
            ? await usuario.getIdToken()
            : null;

    }

    private async obtenerHeaders(usuario: User): Promise<HttpHeaders> {

        const token = await usuario.getIdToken();

        return new HttpHeaders({
            Authorization: `Bearer ${token}`
        });

    }

    private establecerUsuario(usuario: Usuario): void {

        this.usuarios.update(actuales => [

            ...actuales.filter(
                existente => existente.id !== usuario.id
            ),

            usuario

        ]);

        this.idUsuarioActivo.set(usuario.id);

    }

    private async crearPerfil(
        usuarioFirebase: User,
        nombre: string
    ): Promise<Usuario> {

        const headers = await this.obtenerHeaders(usuarioFirebase);

        const respuesta = await firstValueFrom(

            this.http.post<RespuestaUsuario>(
                `${this.API_URL}/crear`,
                { nombre },
                { headers }
            )

        );

        return respuesta.usuario;

    }

    private async recuperarPerfil(
        usuarioFirebase: User
    ): Promise<Usuario> {

        const headers = await this.obtenerHeaders(usuarioFirebase);

        try {

            const respuesta = await firstValueFrom(

                this.http.get<RespuestaUsuario>(
                    `${this.API_URL}/perfil`,
                    { headers }
                )

            );

            return respuesta.usuario;

        } catch (error: any) {

            if (
                error.status === 404 &&
                usuarioFirebase.displayName
            ) {

                return await this.crearPerfil(
                    usuarioFirebase,
                    usuarioFirebase.displayName
                );

            }

            throw error;

        }

    }

    async acceder(
        correo: string,
        contrasena: string
    ): Promise<boolean> {

        await this.esperarInicializacion();

        if (this.procesando()) {
            return false;
        }

        this.procesando.set(true);
        this.errorSesion.set('');

        try {

            const credencial =
                await signInWithEmailAndPassword(
                    firebaseAuth,
                    correo.trim().toLowerCase(),
                    contrasena
                );

            const usuario =
                await this.recuperarPerfil(credencial.user);

            this.establecerUsuario(usuario);

            return true;

        } catch (error) {

            this.errorSesion.set(
                this.obtenerMensajeError(error)
            );

            await signOut(firebaseAuth).catch(() => {});

            this.idUsuarioActivo.set(null);

            return false;

        } finally {

            this.procesando.set(false);

        }

    }

    async registrar(
        nombre: string,
        correo: string,
        contrasena: string
    ): Promise<boolean> {

        await this.esperarInicializacion();

        if (this.procesando()) {
            return false;
        }

        nombre = nombre.trim();
        correo = correo.trim().toLowerCase();

        this.errorSesion.set('');

        if (nombre.length < 3 || nombre.length > 100) {

            this.errorSesion.set(
                'El nombre debe contener entre 3 y 100 caracteres.'
            );

            return false;

        }

        if (contrasena.length < 6) {

            this.errorSesion.set(
                'La contraseña debe contener al menos 6 caracteres.'
            );

            return false;

        }

        this.procesando.set(true);

        try {

            const credencial =
                await createUserWithEmailAndPassword(
                    firebaseAuth,
                    correo,
                    contrasena
                );

            await updateProfile(credencial.user, {
                displayName: nombre
            });

            const usuario = await this.crearPerfil(
                credencial.user,
                nombre
            );

            this.establecerUsuario(usuario);

            return true;

        } catch (error) {

            this.errorSesion.set(
                this.obtenerMensajeError(error)
            );

            await signOut(firebaseAuth).catch(() => {});

            this.idUsuarioActivo.set(null);

            return false;

        } finally {

            this.procesando.set(false);

        }

    }

    async cerrarSesion(): Promise<void> {

        await signOut(firebaseAuth);

        this.versionSesion++;

        this.idUsuarioActivo.set(null);

        this.usuarios.set([]);

        this.errorSesion.set('');

    }

    async actualizarPerfil(): Promise<boolean> {

        const usuarioFirebase = firebaseAuth.currentUser;

        if (!usuarioFirebase) {
            return false;
        }

        try {

            const usuario =
                await this.recuperarPerfil(usuarioFirebase);

            if (firebaseAuth.currentUser?.uid !== usuario.id) {
                return false;
            }

            this.establecerUsuario(usuario);

            return true;

        } catch (error) {

            this.errorSesion.set(
                this.obtenerMensajeError(error)
            );

            return false;

        }

    }

    // =====================================================
    // COMPATIBILIDAD TEMPORAL CON LOS MÓDULOS EXISTENTES
    // =====================================================

    obtenerUsuarioPorId(id: string): Usuario | undefined {

        return this.usuarios().find(
            usuario => usuario.id === id
        );

    }

    obtenerSaldo(usuarioId: string): number {

        return this.obtenerUsuarioPorId(usuarioId)?.tokens ?? 0;

    }

    actualizarSaldo(tokens: number): void {

        this.actualizarSaldoUsuario(
            this.usuarioId(),
            tokens
        );

    }

    actualizarSaldoUsuario(
        usuarioId: string,
        tokens: number
    ): boolean {

        // Las modificaciones reales de créditos deberán
        // realizarse exclusivamente desde el backend.

        return false;

    }

    // =====================================================
    // MENSAJES DE ERROR
    // =====================================================

    private obtenerMensajeError(error: any): string {

        switch (error?.code) {

            case 'auth/email-already-in-use':
                return 'El correo electrónico ya está registrado.';

            case 'auth/invalid-email':
                return 'El correo electrónico no es válido.';

            case 'auth/weak-password':
                return 'La contraseña no es suficientemente segura.';

            case 'auth/invalid-credential':
            case 'auth/wrong-password':
            case 'auth/user-not-found':
                return 'El correo o la contraseña son incorrectos.';

            case 'auth/network-request-failed':
                return 'No se pudo establecer conexión con Firebase.';

            case 'auth/too-many-requests':
                return 'Demasiados intentos. Inténtalo más tarde.';

        }

        if (error?.status === 0) {

            return 'No se pudo establecer conexión con el servidor de MOPS.';

        }

        return error?.error?.error
            || 'No se pudo completar la operación.';

    }

}