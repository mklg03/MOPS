import { Injectable, signal, inject } from '@angular/core';
import { Solicitud } from '../models/solicitud.model';
import {
    Resena,
    ValoracionAspecto
} from '../models/resena.model';
import { CreditosService } from './creditos.service';
import { SesionService } from './sesion.service';

@Injectable({
    providedIn: 'root'
})
export class SolicitudesService {

 private servicioCreditos = inject(CreditosService);
private sesion = inject(SesionService);

private resenas = signal<Resena[]>([]);

private solicitudes = signal<Solicitud[]>([]);

    obtenerSolicitudes(): Solicitud[] {
        return this.solicitudes();
    }

 obtenerDisponibles(usuarioId: string): Solicitud[] {

    return this.solicitudes().filter(
        solicitud =>
            solicitud.estado === 'disponible' &&
            solicitud.autorId !== usuarioId
    );

}

tieneAccesoComoEvaluador(
    obraId: string,
    usuarioId: string
): boolean {

    if (!usuarioId) {
        return false;
    }

    return this.solicitudes().some(solicitud =>

        solicitud.obraId === obraId &&

        solicitud.evaluadorId === usuarioId &&

        solicitud.estado === 'aceptada'

    );

}
    obtenerMisTrabajos(usuarioId: string): Solicitud[] {
    return this.solicitudes().filter(
        solicitud => solicitud.evaluadorId === usuarioId
    );
}
entregarResena(
    solicitudId: string,
    evaluadorId: string,
    contenido: string,
    valoraciones: ValoracionAspecto[]
): boolean {

    const solicitud = this.obtenerPorId(solicitudId);

    if (
        !solicitud ||
        !evaluadorId ||
        this.sesion.usuarioId() !== evaluadorId ||
        solicitud.estado !== 'aceptada' ||
        solicitud.evaluadorId !== evaluadorId ||
        contenido.trim().length < 50 ||
        this.obtenerResenaPorSolicitud(solicitudId)
    ) {
        return false;
    }

    // Debe existir una valoración por cada aspecto solicitado.

    if (
        valoraciones.length !== solicitud.aspectos.length
    ) {
        return false;
    }

    // No se permiten aspectos duplicados.

    const aspectosValorados = new Set(
        valoraciones.map(valoracion => valoracion.aspecto)
    );

    if (
        aspectosValorados.size !== valoraciones.length
    ) {
        return false;
    }

    // Validar los aspectos y sus puntuaciones.

    const valoracionesValidas = valoraciones.every(
        valoracion =>

            solicitud.aspectos.includes(
                valoracion.aspecto
            ) &&

           Number.isInteger(valoracion.puntuacion * 2) &&

            valoracion.puntuacion >= 1 &&

            valoracion.puntuacion <= 5
    );

    if (!valoracionesValidas) {
        return false;
    }

    const resena: Resena = {

        id: crypto.randomUUID(),

        solicitudId: solicitud.id,

        obraId: solicitud.obraId,

        autorId: solicitud.autorId,

        evaluadorId,

        contenido: contenido.trim(),

        aspectos: [...solicitud.aspectos],

        valoraciones: valoraciones.map(valoracion => ({

            aspecto: valoracion.aspecto,

            puntuacion: valoracion.puntuacion

        })),

        fechaCreacion: new Date().toISOString()

    };

    this.resenas.update(actuales => [

        ...actuales,

        resena

    ]);

    this.solicitudes.update(actuales =>

        actuales.map(solicitud =>

            solicitud.id === solicitudId

                ? { ...solicitud, estado: 'entregada' }

                : solicitud

        )

    );

    return true;

}

obtenerResenasRecibidas(usuarioId: string): Resena[] {
    return this.resenas().filter(
        resena => resena.autorId === usuarioId
    );
}

obtenerResenasPorObra(obraId: string): Resena[] {
    return this.resenas().filter(
        resena => resena.obraId === obraId
    );
}

obtenerMisSolicitudes(usuarioId: string): Solicitud[] {
    return this.solicitudes().filter(
        solicitud => solicitud.autorId === usuarioId
    );
}

obtenerResenaPorSolicitud(solicitudId: string): Resena | undefined {
    return this.resenas().find(
        resena => resena.solicitudId === solicitudId
    );
}
completarSolicitud(id: string, autorId: string): boolean {

    const solicitud = this.obtenerPorId(id);

    if (
        !solicitud ||
        !autorId ||
        this.sesion.usuarioId() !== autorId ||
        solicitud.autorId !== autorId ||
        solicitud.estado !== 'entregada' ||
        !solicitud.evaluadorId ||
        !this.obtenerResenaPorSolicitud(id)
    ) {
        return false;
    }

    const transferida =
        this.servicioCreditos.transferirRecompensa(
            solicitud.id,
            solicitud.autorId,
            solicitud.evaluadorId
        );

    if (!transferida) {
        return false;
    }

    this.solicitudes.update(actuales =>

        actuales.map(solicitud =>

            solicitud.id === id

                ? { ...solicitud, estado: 'completada' }

                : solicitud

        )

    );

    return true;

}

cancelarSolicitud(id: string, autorId: string): boolean {

    const solicitud = this.obtenerPorId(id);

    if (
        !solicitud ||
        !autorId ||
        this.sesion.usuarioId() !== autorId ||
        solicitud.autorId !== autorId ||
        solicitud.estado !== 'disponible'
    ) {
        return false;
    }

    const devueltos =
        this.servicioCreditos.devolverCreditos(
            solicitud.id,
            autorId
        );

    if (!devueltos) {
        return false;
    }

    this.solicitudes.update(actuales =>

        actuales.map(solicitud =>

            solicitud.id === id

                ? { ...solicitud, estado: 'cancelada' }

                : solicitud

        )

    );

    return true;

}

  aceptarSolicitud(
    id: string,
    evaluadorId: string
): boolean {

    const solicitud = this.obtenerPorId(id);

    if (
        !solicitud ||
        !evaluadorId ||
        this.sesion.usuarioId() !== evaluadorId ||
        solicitud.estado !== 'disponible' ||
        evaluadorId === solicitud.autorId
    ) {
        return false;
    }

    this.solicitudes.update(actuales =>

        actuales.map(solicitud =>

            solicitud.id === id

                ? {
                    ...solicitud,
                    estado: 'aceptada',
                    evaluadorId
                }

                : solicitud

        )

    );

    return true;

}





    obtenerPorId(id: string): Solicitud | undefined {
        return this.solicitudes().find(
            solicitud => solicitud.id === id
        );
    }

   crearSolicitud(solicitud: Solicitud): boolean {

    const usuarioId = this.sesion.usuarioId();

    const cantidadAspectos = solicitud.aspectos.length;

    const aspectosUnicos = new Set(solicitud.aspectos);

    if (
        !usuarioId ||
        solicitud.autorId !== usuarioId ||
        !solicitud.id ||
        !solicitud.obraId ||
        this.obtenerPorId(solicitud.id) ||
        solicitud.estado !== 'disponible' ||
        solicitud.evaluadorId ||
        solicitud.descripcion.trim().length < 20 ||
        cantidadAspectos < 1 ||
        cantidadAspectos > 3 ||
        aspectosUnicos.size !== cantidadAspectos ||
        solicitud.recompensa !== cantidadAspectos
    ) {
        return false;
    }

    const reservada = this.servicioCreditos.reservarCreditos(
        solicitud.id,
        solicitud.autorId,
        solicitud.recompensa
    );

    if (!reservada) {
        return false;
    }

    this.solicitudes.update(actuales => [
        ...actuales,
        solicitud
    ]);

    return true;

}

}