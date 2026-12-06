export interface ValoracionAspecto {

    aspecto: string;
    puntuacion: number;

}

export interface Resena {

    id: string;
    solicitudId: string;
    obraId: string;

    autorId: string;
    evaluadorId: string;

    contenido: string;

    aspectos: string[];

    valoraciones: ValoracionAspecto[];

    fechaCreacion: string;

}