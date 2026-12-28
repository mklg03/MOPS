import json
from pathlib import Path
from time import perf_counter

import numpy as np
import matplotlib.pyplot as plt

from sentence_transformers import SentenceTransformer
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.manifold import TSNE


# ==========================================
# CONFIGURACIÓN
# ==========================================

MODELO = 'paraphrase-multilingual-MiniLM-L12-v2'

SEMILLA = 42

MAXIMO_GRUPOS = 10

ITERACIONES_TSNE = 1000

CARPETA_RESULTADOS = Path(__file__).resolve().parent

ASPECTOS = [
    'Composición',
    'Iluminación',
    'Color'
]


# ==========================================
# CORPUS DE RESEÑAS INTEGRALES
# ==========================================

resenas = [

    {
        'id': 'resena001',
        'contenido': (
            'La distribución de los elementos es equilibrada. '
            'Las sombras ocultan demasiados detalles y '
            'la combinación de colores resulta armoniosa.'
        ),
        'puntuaciones': [4.5, 2, 4.5]
    },

    {
        'id': 'resena002',
        'contenido': (
            'No sé dónde mirar primero porque hay demasiados elementos compitiendo. '
            'La luz natural resalta perfectamente las texturas. '
            'Los colores son convencionales, sin nada destacable.'
        ),
        'puntuaciones': [2, 5, 3]
    },

    {
        'id': 'resena003',
        'contenido': (
            'El encuadre funciona bien, aunque dejaría más espacio alrededor del personaje. '
            'La iluminación es uniforme y no presenta características destacables. '
            'La saturación resulta excesiva.'
        ),
        'puntuaciones': [3.5, 3, 2]
    },

    {
        'id': 'resena004',
        'contenido': (
            'Me encanta cómo diriges la mirada hacia el centro de la escena. '
            'La luz aporta profundidad y '
            'los tonos cálidos combinan perfectamente.'
        ),
        'puntuaciones': [5, 4.5, 5]
    },

    {
        'id': 'resena005',
        'contenido': (
            'La distribución es caótica y dificulta entender la imagen. '
            'Está demasiado oscura y '
            'los colores compiten entre sí constantemente.'
        ),
        'puntuaciones': [1.5, 2, 1.5]
    },

    {
        'id': 'resena006',
        'contenido': (
            'La composición sigue una estructura convencional, sin elementos especialmente destacables. '
            'La iluminación tiene buenos reflejos, pero algunas zonas están sobreexpuestas. '
            'La paleta cromática está muy bien trabajada.'
        ),
        'puntuaciones': [3, 3.5, 4.5]
    },

    {
        'id': 'resena007',
        'contenido': (
            'Esta brutal como organizaste los elementos. '
            'La luz no esta mal, pero las sombras se ven raras en algunas partes. '
            'Los colores no me gustan para nada.'
        ),
        'puntuaciones': [5, 3.5, 1.5]
    },

    {
        'id': 'resena008',
        'contenido': (
            'El personaje está demasiado cerca del borde. '
            'La iluminación representa perfectamente una atmósfera triste y desoladora. '
            'Los tonos fríos refuerzan admirablemente esa sensación.'
        ),
        'puntuaciones': [2, 5, 4.5]
    },

    {
        'id': 'resena009',
        'contenido': (
            'La distribución de los objetos es habitual para este tipo de ilustración. '
            'La iluminación es estándar, sin particularidades. '
            'La paleta utilizada tampoco presenta rasgos destacables.'
        ),
        'puntuaciones': [3, 3, 3]
    },

    {
        'id': 'resena010',
        'contenido': (
            'El recorrido visual es interesante, pero el fondo distrae demasiado. '
            'Las sombras dificultan la lectura de la escena. '
            'Los colores principales combinan bien, aunque el fondo está muy saturado.'
        ),
        'puntuaciones': [3.5, 2, 3.5]
    },

    {
        'id': 'resena011',
        'contenido': (
            'No cambiaría nada de la composición. '
            'La iluminación es bastante plana y elimina la sensación de volumen. '
            'Los tonos utilizados son normales para una escena nocturna.'
        ),
        'puntuaciones': [2, 2, 3]
    },

    {
        'id': 'resena012',
        'contenido': (
            'La falta de jerarquía visual perjudica la comprensión de la obra. '
            'Los reflejos están muy bien logrados, pero la fuente principal de luz resulta incoherente. '
            'El contraste cromático es excelente.'
        ),
        'puntuaciones': [4.5, 3.5, 5]
    },

    {
        'id': 'resena013',
        'contenido': (
            'El encuadre es bastante típico, nada especial. '
            'Me gusta mucho cómo la luz define las figuras. '
            'Los tonos cálidos funcionan bien, pero algunos colores secundarios rompen la armonía.'
        ),
        'puntuaciones': [3, 1.5, 3.5]
    },

    {
        'id': 'resena014',
        'contenido': (
            'La simetría aporta orden, aunque vuelve la escena demasiado rígida. '
            'La iluminación no tiene características particulares. '
            'Los colores se ven apagados y sin vida.'
        ),
        'puntuaciones': [3.5, 3, 5]
    },

    {
        'id': 'resena015',
        'contenido': (
            'La composición está muy bien resuelta. '
            'La luz principal funciona perfectamente, aunque corregiría las sombras del fondo. '
            'La combinación cromática resulta confusa y perjudica la lectura de la imagen.'
        ),
        'puntuaciones': [1.5, 4, 2]
    }

]


# ==========================================
# RECEPCIÓN CUANTITATIVA
# ==========================================

def obtener_recepcion(puntuacion):

    if puntuacion < 3:
        return 'baja'

    if puntuacion == 3:
        return 'intermedia'

    return 'alta'


def calcular_estadisticas(puntuaciones):

    cantidad = len(puntuaciones)

    distribucion = {
        'baja': int(sum(p < 3 for p in puntuaciones)),
        'intermedia': int(sum(p == 3 for p in puntuaciones)),
        'alta': int(sum(p > 3 for p in puntuaciones))
    }

    return {

        'cantidad': cantidad,

        'promedio': float(np.mean(puntuaciones)),

        'mediana': float(np.median(puntuaciones)),

        'minimo': float(np.min(puntuaciones)),

        'maximo': float(np.max(puntuaciones)),

        'desviacionEstandar': float(
            np.std(puntuaciones)
        ),

        'distribucionRecepcion': distribucion,

        'porcentajesRecepcion': {

            recepcion: round(
                total / cantidad * 100,
                2
            )

            for recepcion, total in distribucion.items()

        },

        'distribucionPuntuaciones': [

            {
                'puntuacion': float(nivel),

                'cantidad': int(sum(
                    p == nivel
                    for p in puntuaciones
                ))
            }

            for nivel in np.arange(1, 5.1, 0.5)

        ]

    }


# ==========================================
# SIMILITUD SEMÁNTICA
# ==========================================

def calcular_similitud_promedio(embeddings):

    cantidad = len(embeddings)

    if cantidad < 2:
        return None

    matriz = cosine_similarity(embeddings)

    indices = np.triu_indices(
        cantidad,
        k=1
    )

    return float(
        np.mean(matriz[indices])
    )


# ==========================================
# DETERMINAR AGRUPACIONES
# ==========================================

def determinar_agrupaciones(embeddings):

    cantidad = len(embeddings)

    cantidad_unicos = len(
        np.unique(embeddings, axis=0)
    )

    limite = min(
        MAXIMO_GRUPOS,
        cantidad - 1,
        cantidad_unicos
    )

    mejor_silueta = -np.inf

    mejores_etiquetas = None

    mejor_k = None

    evaluaciones = []

    for k in range(2, limite + 1):

        agrupador = KMeans(
            n_clusters=k,
            random_state=SEMILLA,
            n_init=10
        )

        etiquetas = agrupador.fit_predict(
            embeddings
        )

        cantidad_grupos = len(
            np.unique(etiquetas)
        )

        if cantidad_grupos < 2:
            continue

        if cantidad_grupos >= cantidad:
            continue

        silueta = silhouette_score(
            embeddings,
            etiquetas,
            metric='euclidean'
        )

        evaluaciones.append({

            'k': int(k),

            'silueta': float(silueta),

            'inercia': float(
                agrupador.inertia_
            )

        })

        if silueta > mejor_silueta:

            mejor_silueta = silueta

            mejores_etiquetas = etiquetas

            mejor_k = k

    if mejores_etiquetas is None:

        raise ValueError(
            'No fue posible determinar agrupaciones válidas.'
        )

    return {

        'cantidadGrupos': int(mejor_k),

        'silueta': float(mejor_silueta),

        'etiquetas': mejores_etiquetas,

        'evaluacionesK': evaluaciones

    }


# ==========================================
# REDUCCIÓN DE DIMENSIONES
# ==========================================

def reducir_dimensiones(embeddings):

    cantidad = len(embeddings)

    perplejidad = min(
        30,
        max(2, cantidad // 3),
        cantidad - 1
    )

    reductor = TSNE(

        n_components=2,

        random_state=SEMILLA,

        perplexity=perplejidad,

        max_iter=ITERACIONES_TSNE,

        init='random',

        learning_rate='auto'

    )

    coordenadas = reductor.fit_transform(
        embeddings
    )

    return coordenadas, perplejidad


# ==========================================
# ESTADÍSTICAS POR ASPECTO
# ==========================================

def calcular_estadisticas_aspectos(integrantes):

    estadisticas = []

    for indice, aspecto in enumerate(ASPECTOS):

        puntuaciones = [

            integrante['puntuaciones'][indice]

            for integrante in integrantes

        ]

        estadisticas.append({

            'aspecto': aspecto,

            **calcular_estadisticas(puntuaciones)

        })

    return estadisticas


# ==========================================
# ANÁLISIS DE RESEÑAS INTEGRALES
# ==========================================

def analizar_resenas(modelo):

    inicio = perf_counter()

    textos = [

        resena['contenido']

        for resena in resenas

    ]


    # --------------------------------------
    # GENERAR EMBEDDINGS
    # --------------------------------------

    print('\nGenerando embeddings de reseñas integrales...')

    embeddings = modelo.encode(

        textos,

        convert_to_numpy=True,

        normalize_embeddings=True,

        show_progress_bar=False

    )


    # --------------------------------------
    # SIMILITUD SEMÁNTICA
    # --------------------------------------

    print('Calculando similitudes semánticas...')

    matriz_similitudes = cosine_similarity(
        embeddings
    )

    similitud_promedio = calcular_similitud_promedio(
        embeddings
    )


    # --------------------------------------
    # AGRUPACIÓN SEMÁNTICA
    # --------------------------------------

    print('Determinando agrupaciones...')

    agrupacion = determinar_agrupaciones(
        embeddings
    )

    etiquetas = agrupacion['etiquetas']


    # --------------------------------------
    # PROYECCIÓN VISUAL
    # --------------------------------------

    print('Generando proyección t-SNE...')

    coordenadas, perplejidad = reducir_dimensiones(
        embeddings
    )


    # --------------------------------------
    # CONSTRUIR PUNTOS DEL MAPA
    # --------------------------------------

    puntos = []

    for indice, resena in enumerate(resenas):

        valoraciones = []

        for aspecto, puntuacion in zip(
            ASPECTOS,
            resena['puntuaciones']
        ):

            valoraciones.append({

                'aspecto': aspecto,

                'puntuacion': puntuacion,

                'recepcion': obtener_recepcion(
                    puntuacion
                )

            })

        puntos.append({

            'resenaId': resena['id'],

            'contenido': resena['contenido'],

            'grupo': int(etiquetas[indice]) + 1,

            'valoraciones': valoraciones,

            'x': float(coordenadas[indice][0]),

            'y': float(coordenadas[indice][1])

        })


    # --------------------------------------
    # CONSTRUIR GRUPOS
    # --------------------------------------

    grupos = []

    for etiqueta in sorted(np.unique(etiquetas)):

        indices = np.where(
            etiquetas == etiqueta
        )[0]

        integrantes = [

            resenas[indice]

            for indice in indices

        ]

        embeddings_grupo = embeddings[indices]


        # Reseña más próxima al centro
        # semántico de la agrupación.

        centro = np.mean(

            embeddings_grupo,

            axis=0,

            keepdims=True

        )

        similitudes_centro = cosine_similarity(

            embeddings_grupo,

            centro

        ).flatten()

        indice_representativo = int(
            np.argmax(similitudes_centro)
        )

        representante = integrantes[
            indice_representativo
        ]

        grupos.append({

            'id': int(etiqueta) + 1,

            'nombre': f'Grupo {int(etiqueta) + 1}',

            'cantidad': len(integrantes),

            'grupoUnitario': len(integrantes) == 1,

            'similitudInternaPromedio':
                calcular_similitud_promedio(
                    embeddings_grupo
                ),

            'estadisticasPorAspecto':
                calcular_estadisticas_aspectos(
                    integrantes
                ),

            'resenaRepresentativa': {

                'resenaId': representante['id'],

                'contenido': representante['contenido'],

                'valoraciones': [

                    {
                        'aspecto': aspecto,
                        'puntuacion': puntuacion
                    }

                    for aspecto, puntuacion in zip(
                        ASPECTOS,
                        representante['puntuaciones']
                    )

                ]

            },

            'resenasIds': [

                integrante['id']

                for integrante in integrantes

            ]

        })

    tiempo = perf_counter() - inicio

    return {

        'totalResenas': len(resenas),

        'dimensionesEmbeddings': int(
            embeddings.shape[1]
        ),

        'cantidadEmbeddings': len(embeddings),

        'cantidadGrupos':
            agrupacion['cantidadGrupos'],

        'cantidadGruposUnitarios': int(sum(

            grupo['grupoUnitario']

            for grupo in grupos

        )),

        'silueta':
            agrupacion['silueta'],

        'similitudPromedioResenas':
            similitud_promedio,

        'evaluacionesK':
            agrupacion['evaluacionesK'],

        'perplejidad': perplejidad,

        'iteracionesTSNE': ITERACIONES_TSNE,

        'estadisticasPorAspecto':
            calcular_estadisticas_aspectos(resenas),

        'tiempoProcesamientoSegundos':
            round(tiempo, 4),

        'puntos': puntos,

        'grupos': grupos,

        'matrizSimilitudes':
            matriz_similitudes.tolist()

    }


# ==========================================
# GENERAR MAPAS SEMÁNTICOS
# ==========================================

def generar_mapa(resultado, aspecto=None):

    puntos = resultado['puntos']

    grupos = resultado['grupos']

    figura, eje = plt.subplots(
        figsize=(11, 8)
    )

    figura.patch.set_facecolor('#F5F0E4')

    eje.set_facecolor('#FFFCF5')

    marcadores = [
        'o', 's', '^', 'D', 'P',
        'X', 'v', '<', '>', 'h'
    ]

    colores = plt.get_cmap('tab10')

    dispersion = None

    for grupo in grupos:

        integrantes = [

            punto

            for punto in puntos

            if punto['grupo'] == grupo['id']

        ]

        coordenadas_x = [
            p['x'] for p in integrantes
        ]

        coordenadas_y = [
            p['y'] for p in integrantes
        ]

        marcador = marcadores[
            (grupo['id'] - 1) % len(marcadores)
        ]

        etiqueta = (
            f"{grupo['nombre']} "
            f"({grupo['cantidad']} reseñas)"
        )


        # ----------------------------------
        # MAPA POR AGRUPACIÓN SEMÁNTICA
        # ----------------------------------

        if aspecto is None:

            dispersion = eje.scatter(

                coordenadas_x,

                coordenadas_y,

                color=colores(
                    (grupo['id'] - 1) % 10
                ),

                marker=marcador,

                s=150,

                edgecolors='#302C28',

                linewidths=0.8,

                label=etiqueta

            )


        # ----------------------------------
        # MAPA POR PUNTUACIÓN DEL ASPECTO
        # ----------------------------------

        else:

            puntuaciones = [

                next(

                    valoracion['puntuacion']

                    for valoracion in punto['valoraciones']

                    if valoracion['aspecto'] == aspecto

                )

                for punto in integrantes

            ]

            dispersion = eje.scatter(

                coordenadas_x,

                coordenadas_y,

                c=puntuaciones,

                cmap='RdYlGn',

                vmin=1,

                vmax=5,

                marker=marcador,

                s=150,

                edgecolors='#302C28',

                linewidths=0.8,

                label=etiqueta

            )


        # Identificar las reseñas.

        for punto in integrantes:

            eje.annotate(

                punto['resenaId'].replace(
                    'resena', 'R'
                ),

                (punto['x'], punto['y']),

                xytext=(7, 7),

                textcoords='offset points',

                fontsize=9

            )


    # --------------------------------------
    # CONFIGURACIÓN DEL GRÁFICO
    # --------------------------------------

    if aspecto is None:

        titulo = 'Mapa semántico de reseñas integrales'

        nombre_archivo = (
            'prueba_6_mapa_semantico_general.png'
        )

    else:

        barra = figura.colorbar(
            dispersion,
            ax=eje
        )

        barra.set_label(
            f'Puntuación de {aspecto}'
        )

        barra.set_ticks(
            [1, 2, 3, 4, 5]
        )

        titulo = (
            f'Reseñas integrales - {aspecto}'
        )

        nombre_aspecto = aspecto.lower().replace(
            'ó', 'o'
        )

        nombre_archivo = (
            f'prueba_6_mapa_{nombre_aspecto}.png'
        )

    eje.set_title(

        f'{titulo}\n'

        f"Silueta: {resultado['silueta']:.4f}"

    )

    eje.set_xlabel('Dimensión t-SNE 1')

    eje.set_ylabel('Dimensión t-SNE 2')

    eje.legend()

    eje.grid(alpha=0.15)


    # Mantener exactamente los mismos límites
    # espaciales en todos los mapas.

    valores_x = [p['x'] for p in puntos]

    valores_y = [p['y'] for p in puntos]

    margen_x = max(
        (max(valores_x) - min(valores_x)) * 0.12,
        1
    )

    margen_y = max(
        (max(valores_y) - min(valores_y)) * 0.12,
        1
    )

    eje.set_xlim(

        min(valores_x) - margen_x,

        max(valores_x) + margen_x

    )

    eje.set_ylim(

        min(valores_y) - margen_y,

        max(valores_y) + margen_y

    )

    eje.set_aspect('equal', adjustable='box')

    figura.tight_layout()

    figura.savefig(

        CARPETA_RESULTADOS / nombre_archivo,

        dpi=180,

        bbox_inches='tight'

    )

    plt.close(figura)


# ==========================================
# MOSTRAR RESULTADOS
# ==========================================

def mostrar_resultados(resultado):

    print('\n======================================')
    print('RESULTADOS DE LA PRUEBA 6')
    print('======================================')

    print(
        f"\nReseñas: "
        f"{resultado['totalResenas']}"
    )

    print(
        f"Embeddings: "
        f"{resultado['cantidadEmbeddings']}"
    )

    print(
        f"Dimensiones: "
        f"{resultado['dimensionesEmbeddings']}"
    )

    print(
        f"Grupos encontrados: "
        f"{resultado['cantidadGrupos']}"
    )

    print(
        f"Grupos unitarios: "
        f"{resultado['cantidadGruposUnitarios']}"
    )

    print(
        f"Coeficiente de silueta: "
        f"{resultado['silueta']:.4f}"
    )

    print(
        f"Similitud promedio entre reseñas: "
        f"{resultado['similitudPromedioResenas']:.4f}"
    )

    print('\n--- ESTADÍSTICAS GENERALES ---')

    for datos in resultado['estadisticasPorAspecto']:

        print(
            f"\n{datos['aspecto']}"
        )

        print(
            f"Promedio: "
            f"{datos['promedio']:.2f}/5"
        )

        print(
            f"Recepción: "
            f"{datos['distribucionRecepcion']}"
        )


    # Mostrar información de cada agrupación.

    print('\n--- AGRUPACIONES SEMÁNTICAS ---')

    for grupo in resultado['grupos']:

        print(f"\n{grupo['nombre']}")

        print(
            f"Integrantes: "
            f"{grupo['cantidad']}"
        )

        similitud = grupo['similitudInternaPromedio']

        if similitud is not None:

            print(
                f"Similitud interna: "
                f"{similitud:.4f}"
            )

        else:

            print(
                'Similitud interna: '
                'No aplicable (grupo unitario)'
            )

        print('\nValoraciones por aspecto:')

        for datos in grupo['estadisticasPorAspecto']:

            print(

                f"  {datos['aspecto']}: "

                f"{datos['promedio']:.2f}/5"

            )

            print(
                f"  Recepción: "
                f"{datos['distribucionRecepcion']}"
            )

        print('\nReseña representativa:')

        print(
            grupo['resenaRepresentativa']['contenido']
        )

        print(
            f"\nReseñas: "
            f"{grupo['resenasIds']}"
        )


# ==========================================
# EJECUCIÓN PRINCIPAL
# ==========================================

def main():

    print('\n--- PRUEBA 6 ---')

    print('\nCargando modelo multilingüe...')

    inicio_carga = perf_counter()

    modelo = SentenceTransformer(

        MODELO,

        device='cpu'

    )

    tiempo_carga = perf_counter() - inicio_carga


    # Procesar todas las reseñas.

    resultado = analizar_resenas(modelo)


    # Generar cuatro visualizaciones.

    inicio_graficos = perf_counter()

    generar_mapa(resultado)

    for aspecto in ASPECTOS:

        generar_mapa(
            resultado,
            aspecto
        )

    tiempo_graficos = (
        perf_counter() - inicio_graficos
    )


    # Construir resultado final.

    resultado_final = {

        'estado': 'completado',

        'experimento': (
            'Prueba 6 - Análisis cuantitativo y '
            'cualitativo de reseñas integrales'
        ),

        'modelo': MODELO,

        'estructuraResenas': 'integral',

        'totalResenas': len(resenas),

        'totalValoraciones': (
            len(resenas) * len(ASPECTOS)
        ),

        'aspectos': ASPECTOS,

        'estrellasUtilizadasEnEmbeddings': False,

        'estrellasUtilizadasEnAgrupacion': False,

        'estrellasUtilizadasEnProyeccion': False,

        'tiempoCargaModeloSegundos': round(
            tiempo_carga,
            4
        ),

        'tiempoGeneracionGraficosSegundos': round(
            tiempo_graficos,
            4
        ),

        'analisis': resultado

    }


    # Guardar JSON.

    ruta_resultado = (

        CARPETA_RESULTADOS /

        'resultado_prueba_6.json'

    )

    # Serializar antes de escribir para evitar
    # archivos incompletos si ocurre un error.

    contenido_json = json.dumps(

        resultado_final,

        indent=4,

        ensure_ascii=False,

        allow_nan=False

    )

    ruta_resultado.write_text(

        contenido_json,

        encoding='utf-8'

    )


    # Mostrar resultados.

    mostrar_resultados(resultado)

    print('\n--- TIEMPOS ---')

    print(
        f'Carga del modelo: '
        f'{tiempo_carga:.4f} s'
    )

    print(
        f"Procesamiento: "
        f"{resultado['tiempoProcesamientoSegundos']:.4f} s"
    )

    print(
        f'Generación de gráficos: '
        f'{tiempo_graficos:.4f} s'
    )

    print('\n--- PRUEBA FINALIZADA ---')

    print(
        f'\nResultados guardados en:\n{ruta_resultado}'
    )

    print('\nSe generaron cuatro gráficos PNG.')


if __name__ == '__main__':

    main()