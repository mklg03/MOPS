import { Injectable, signal, computed } from '@angular/core';
import { Usuario } from '../models/usuario.model';

@Injectable({
    providedIn: 'root'
})
export class SesionService {

    private usuarios: Usuario[] = [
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
    ];

    private usuario = signal<Usuario | null>(null);

    usuarioActual = this.usuario.asReadonly();

    autenticado = computed(
        () => this.usuario() !== null
    );

    usuarioId = computed(
        () => this.usuario()?.id ?? ''
    );

    saldo = computed(
        () => this.usuario()?.tokens ?? 0
    );

    iniciarSesion(usuario: Usuario): void {
        this.usuario.set(usuario);
    }

    cerrarSesion(): void {
        this.usuario.set(null);
    }

    actualizarSaldo(tokens: number): void {

        this.usuario.update(actual =>
            actual
                ? { ...actual, tokens }
                : null
        );

    }

    acceder(correo: string): boolean {

        const usuario = this.usuarios.find(
            usuario => usuario.correo === correo.trim().toLowerCase()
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

        const existe = this.usuarios.some(
            usuario => usuario.correo === correo
        );

        if (existe || !nombre || !correo) {
            return false;
        }

        const nuevoUsuario: Usuario = {
            id: crypto.randomUUID(),
            nombre,
            correo,
            tokens: 0
        };

        this.usuarios.push(nuevoUsuario);

        this.iniciarSesion(nuevoUsuario);

        return true;
    }

}