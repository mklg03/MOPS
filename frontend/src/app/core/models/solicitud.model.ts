export interface Solicitud {
    id:string; 
    obraId:string; 
    autorId:string;
    autorNombre:string;
    titulo:string;
    imagen:string;
    descripcion:string;
    aspectos:string[];
    recompensa:number;
    evaluadorId?:string;
    estado: 'disponible' | 'aceptada' | 'entregada' | 'completada';
 }

