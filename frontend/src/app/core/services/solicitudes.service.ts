import { Injectable, signal } from '@angular/core';
import { Solicitud } from '../models/solicitud.model';
import { Resena } from '../models/resena.model';

@Injectable({
    providedIn: 'root'
})
export class SolicitudesService {

    private resenas = signal<Resena[]>([]);

    private solicitudes = signal<Solicitud[]>([
        {
            id: 'sol001',
            obraId: 'obra001',
            autorId: 'user001',
            autorNombre: 'Carlos Martínez',
            titulo: 'Entre montañas',
            imagen: '/obras/montanas.jpg',
            descripcion: 'Quiero mejorar la composición y la iluminación de esta fotografía de paisaje.',
            aspectos: ['Composición', 'Iluminación', 'Color'],
            recompensa: 3,
            estado: 'disponible'
        },
        {
            id: 'sol002',
            obraId: 'obra002',
            autorId: 'user002',
            autorNombre: 'Laura Pérez',
            titulo: 'Formas y colores',
            imagen: '/obras/formas.jpg',
            descripcion: 'Necesito retroalimentación sobre la armonía cromática y la distribución de los elementos de mi ilustración.',
            aspectos: ['Color', 'Equilibrio visual'],
            recompensa: 2,
            estado: 'disponible'
        },
        {
            id: 'sol003',
            obraId: 'obra003',
            autorId: 'user003',
            autorNombre: 'Daniel Rodríguez',
            titulo: 'Naturaleza viva',
            imagen: '/obras/naturaleza.jpg',
            descripcion: 'Me gustaría conocer opiniones sobre el enfoque utilizado en esta fotografía.',
            aspectos: ['Enfoque'],
            recompensa: 1,
            estado: 'disponible'
        }
    ]);

    obtenerSolicitudes(): Solicitud[] {
        return this.solicitudes();
    }

    obtenerDisponibles(): Solicitud[] {
        return this.solicitudes().filter(
            solicitud => solicitud.estado === 'disponible'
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
    contenido: string
): boolean {

    const solicitud = this.obtenerPorId(solicitudId);

    if (
        !solicitud ||
        solicitud.estado !== 'aceptada' ||
        solicitud.evaluadorId !== evaluadorId ||
        contenido.trim().length < 50
    ) {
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
        solicitud.autorId !== autorId ||
        solicitud.estado !== 'entregada' ||
        !this.obtenerResenaPorSolicitud(id)
    ) {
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

    aceptarSolicitud(id: string, evaluadorId: string): boolean {
        const solicitud = this.obtenerPorId(id);
       if (
        !solicitud ||
        solicitud.estado !== 'disponible' ||
        evaluadorId === solicitud.autorId
    )
            {
            return false; // No se puede aceptar la propia solicitud
        }
        this.solicitudes.update(
            actuales => actuales.map(
                solicitud => solicitud.id === id
                    ? {...solicitud, estado: 'aceptada', evaluadorId}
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

    crearSolicitud(solicitud: Solicitud): void {
        this.solicitudes.update(
            actuales => [...actuales, solicitud]
        );
    }

}