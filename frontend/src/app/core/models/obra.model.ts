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

    fechaPublicacion: string;

    visualizaciones: number;
    descargas: number;

}