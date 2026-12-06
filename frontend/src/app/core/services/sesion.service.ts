import { Injectable, signal, computed } from '@angular/core';
import { Usuario } from '../models/usuario.model';

@Injectable({
    providedIn: 'root'
})
export class SesionService {

    private readonly CREDITOS_INICIALES = 3;

    private usuarios = signal<Usuario[]>([
        {
            id: 'user001',
            nombre: 'Carlos Martínez',
            correo: 'carlos@mops.com',
            tokens: 10
        },
        {
            id: 'user002',
            nombre: 'Laura Pérez',
            correo: 'laura@mops.com',
            tokens: 5
        },
        {
            id: 'user004',
            nombre: 'Daniel García',
            correo: 'daniel@mops.com',
            tokens: 2
        }
    ]);

    private idUsuarioActivo = signal<string | null>(null);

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

    iniciarSesion(usuario: Usuario): void {

        const existente = this.obtenerUsuarioPorId(usuario.id);

        if (existente) {
            this.idUsuarioActivo.set(existente.id);
        }

    }

    cerrarSesion(): void {

        this.idUsuarioActivo.set(null);

    }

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

        if (
            !usuarioId ||
            !Number.isSafeInteger(tokens) ||
            tokens < 0 ||
            !this.obtenerUsuarioPorId(usuarioId)
        ) {
            return false;
        }

        this.usuarios.update(actuales =>

            actuales.map(usuario =>

                usuario.id === usuarioId
                    ? { ...usuario, tokens }
                    : usuario

            )

        );

        return true;

    }

    acceder(correo: string): boolean {

        const usuario = this.usuarios().find(

            usuario =>
                usuario.correo === correo.trim().toLowerCase()

        );

        if (!usuario) {
            return false;
        }

        this.iniciarSesion(usuario);

        return true;

    }

    registrar(nombre: string, correo: string): boolean {

        correo = correo.trim().toLowerCase();
        nombre = nombre.trim();

        const existe = this.usuarios().some(
            usuario => usuario.correo === correo
        );

        if (existe || !nombre || !correo) {
            return false;
        }

        const nuevoUsuario: Usuario = {

            id: crypto.randomUUID(),
            nombre,
            correo,
            tokens: this.CREDITOS_INICIALES

        };

        this.usuarios.update(actuales => [
            ...actuales,
            nuevoUsuario
        ]);

        this.iniciarSesion(nuevoUsuario);

        return true;

    }

}