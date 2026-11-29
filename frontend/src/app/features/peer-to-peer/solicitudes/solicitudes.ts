import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {solicitud} from '../../../core/models/solicitud.model';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-solicitudes',
  styleUrl: './solicitudes.less',
  templateUrl: './solicitudes.html',
})
export class Solicitudes {

solicitudes: solicitud[] = [
  {
    id: 'sol001',
    obraId: 'obra001',
    autorId: 'autor001',
    autorNombre: 'María López',
    titulo: 'Solicitud de ilustración para libro infantil', 
    imagen: 'https://example.com/imagen1.jpg',
    descripcion: 'Se busca un ilustrador para crear ilustraciones coloridas y atractivas para un libro infantil.',
    aspectos: ['Ilustración', 'Creatividad', 'Estilo infantil'],
    recompensa: 3,
    estado: 'disponible'
  },
  {
    id: 'sol002',
    obraId: 'obra002',
    autorId: 'autor002',
    autorNombre: 'Juan Pérez',
    titulo: 'Solicitud de diseño de logotipo para startup tecnológica',
    imagen: 'https://example.com/imagen2.jpg',
    descripcion: 'Se necesita un diseñador gráfico para crear un logotipo moderno y profesional para una startup tecnológica.',
    aspectos: ['Diseño gráfico', 'Creatividad', 'Identidad de marca'],
    recompensa: 3,
    estado: 'disponible'
  },
  {
    id: 'sol003',
    obraId: 'obra003',
    autorId: 'autor003',
    autorNombre: 'Ana García',
    titulo: 'Solicitud de redacción de contenido para blog de viajes',
    imagen: 'https://example.com/imagen3.jpg',
    descripcion: 'Se busca un redactor de contenido para escribir artículos atractivos y bien investigados sobre destinos de viaje.',
    aspectos: ['Redacción', 'Investigación'],
    recompensa: 2,
    estado: 'disponible'
  }
];



}
