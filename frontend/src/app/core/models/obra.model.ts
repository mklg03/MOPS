export type VisibilidadObra = 'privada' | 'publica';

export interface Obra {

    id: string;
    autorId: string;
    autorNombre: string;

    titulo: string;
    descripcion: string;
    imagen: string;

    categoria: string;
    etiquetas: string[];

    visibilidad: VisibilidadObra;

    fechaCreacion: string;
    fechaPublicacion: string | null;

    visualizaciones: number;
    descargas: number;

}
export interface DatosPublicacionObra {

    titulo: string;
    descripcion: string;
    categoria: string;
    etiquetas: string[];
    visibilidad: VisibilidadObra;
    archivo: File;

}