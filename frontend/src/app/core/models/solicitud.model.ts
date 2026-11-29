export interface solicitud {
    id:string; 
    obraId:string; 
    autorId:string;
    autorNombre:string;
    titulo:string;
    imagen:string;
    descripcion:string;
    aspectos:string[];
    recompensa:number;
    estado: 'disponible' | 'aceptada' | 'entregada' | 'completada';
 }

