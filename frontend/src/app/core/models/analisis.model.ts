
import { ValoracionAspecto } from './resena.model';

// Estados del procesamiento semántico

export type EstadoAnalisis =
  | 'sin_datos'
  | 'resena_individual'
  | 'comparacion_por_pares'
  | 'sin_agrupaciones'
  | 'completado';

// Datos enviados a Python

export interface ResenaAnalisis {
  id: string;
  contenido: string;
  valoraciones: ValoracionAspecto[];
}

export interface SolicitudAnalisis {
  obraId: string;
  resenas: ResenaAnalisis[];
}

// Estadísticas cuantitativas

export interface DistribucionPuntuacion {
  puntuacion: number;
  cantidad: number;
}

export interface EstadisticaAspecto {
  aspecto: string;
  cantidad: number;
  promedio: number;
  mediana: number;
  minimo: number;
  maximo: number;
  desviacion: number | null;
  distribucion: DistribucionPuntuacion[];
}

// Evaluación de agrupaciones

export interface EvaluacionK {
  k: number;
  silueta: number;
  siluetaPromedio: number;
  estabilidad: number;
  gruposUnitarios: number;
  ejecucionesValidas: number;
  seleccionado: boolean;
}

// Nodos de la red semántica
export interface PuntoSemantico {
  resenaId: string;
  contenido: string;
  valoraciones: ValoracionAspecto[];
  nombre: string;
  descriptores: DescriptorSemantico[];
  grupo: number | null;
  x: number | null;
  y: number | null;
}

// Descriptores extraídos mediante KeyBERT

export interface DescriptorSemantico {
  texto: string;
  relevancia: number;
}

// Reseña representativa de una agrupación

export interface ResenaRepresentativa {
  resenaId: string;
  contenido: string;
  valoraciones: ValoracionAspecto[];
}

// Agrupaciones semánticas

export interface GrupoSemantico {
  id: number;
  nombre: string;
  cantidad: number;
  grupoUnitario: boolean;
  descriptores: DescriptorSemantico[];
  similitudInternaPromedio: number | null;
  estadisticasPorAspecto: EstadisticaAspecto[];
  resenaRepresentativa: ResenaRepresentativa;
  resenasIds: string[];
}

// Comparación cuantitativa entre reseñas

export interface ComparacionValoracion {
  aspecto: string;
  puntuacionA: number;
  puntuacionB: number;
  diferencia: number;
}

// Correspondencias semánticas

export interface RelacionSemantica {
  resenaA: string;
  resenaB: string;
  similitudCoseno: number;
  mismoGrupo: boolean | null;
  aspectosCompartidos: string[];
  comparaciones: ComparacionValoracion[];
}

// Respuesta integral del servicio semántico

export interface ResultadoAnalisis {
  obraId: string;
  estado: EstadoAnalisis;
  mensaje: string;
  modelo: string;

  totalResenas: number;
  totalValoraciones: number;
  minimoResenas: number;

  dimensionesEmbeddings: number | null;
  cantidadGrupos: number;
  cantidadDimensiones: number;

  silueta: number | null;
  estabilidad: number | null;
  similitudPromedio: number | null;

  perplejidad: number | null;
  iteraciones: number | null;

  evaluacionesK: EvaluacionK[];
  estadisticasPorAspecto: EstadisticaAspecto[];

  puntos: PuntoSemantico[];
  grupos: GrupoSemantico[];
  relaciones: RelacionSemantica[];

  tiempoProcesamientoSegundos: number;
}
