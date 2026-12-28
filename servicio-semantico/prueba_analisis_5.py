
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
# CORPUS SEGMENTADO
# ==========================================

resenas = [

    {
        'id': 'resena001',
        'fragmentos': [
            'La distribución de los elementos es equilibrada.',
            'Las sombras ocultan demasiados detalles y',
            'la combinación de colores resulta armoniosa.'
        ],
        'puntuaciones': [4.5, 2, 4.5]
    },

    {
        'id': 'resena002',
        'fragmentos': [
            'No sé dónde mirar primero porque hay demasiados elementos compitiendo.',
            'La luz natural resalta perfectamente las texturas.',
            'Los colores son convencionales, sin nada destacable.'
        ],
        'puntuaciones': [2, 5, 3]
    },

    {
        'id': 'resena003',
        'fragmentos': [
            'El encuadre funciona bien, aunque dejaría más espacio alrededor del personaje.',
            'La iluminación es uniforme y no presenta características destacables.',
            'La saturación resulta excesiva.'
        ],
        'puntuaciones': [3.5, 3, 2]
    },

    {
        'id': 'resena004',
        'fragmentos': [
            'Me encanta cómo diriges la mirada hacia el centro de la escena.',
            'La luz aporta profundidad y',
            'los tonos cálidos combinan perfectamente.'
        ],
        'puntuaciones': [5, 4.5, 5]
    },

    {
        'id': 'resena005',
        'fragmentos': [
            'La distribución es caótica y dificulta entender la imagen.',
            'Está demasiado oscura y',
            'los colores compiten entre sí constantemente.'
        ],
        'puntuaciones': [1.5, 2, 1.5]
    },

    {
        'id': 'resena006',
        'fragmentos': [
            'La composición sigue una estructura convencional, sin elementos especialmente destacables.',
            'La iluminación tiene buenos reflejos, pero algunas zonas están sobreexpuestas.',
            'La paleta cromática está muy bien trabajada.'
        ],
        'puntuaciones': [3, 3.5, 4.5]
    },

    {
        'id': 'resena007',
        'fragmentos': [
            'Esta brutal como organizaste los elementos.',
            'La luz no esta mal, pero las sombras se ven raras en algunas partes.',
            'Los colores no me gustan para nada.'
        ],
        'puntuaciones': [5, 3.5, 1.5]
    },

    {
        'id': 'resena008',
        'fragmentos': [
            'El personaje está demasiado cerca del borde.',
            'La iluminación representa perfectamente una atmósfera triste y desoladora.',
            'Los tonos fríos refuerzan admirablemente esa sensación.'
        ],
        'puntuaciones': [2, 5, 4.5]
    },

    {
        'id': 'resena009',
        'fragmentos': [
            'La distribución de los objetos es habitual para este tipo de ilustración.',
            'La iluminación es estándar, sin particularidades.',
            'La paleta utilizada tampoco presenta rasgos destacables.'
        ],
        'puntuaciones': [3, 3, 3]
    },

    {
        'id': 'resena010',
        'fragmentos': [
            'El recorrido visual es interesante, pero el fondo distrae demasiado.',
            'Las sombras dificultan la lectura de la escena.',
            'Los colores principales combinan bien, aunque el fondo está muy saturado.'
        ],
        'puntuaciones': [3.5, 2, 3.5]
    },

    {
        'id': 'resena011',
        'fragmentos': [
            'No cambiaría nada de la composición.',
            'La iluminación es bastante plana y elimina la sensación de volumen.',
            'Los tonos utilizados son normales para una escena nocturna.'
        ],
        'puntuaciones': [2, 2, 3]
    },

    {
        'id': 'resena012',
        'fragmentos': [
            'La falta de jerarquía visual perjudica la comprensión de la obra.',
            'Los reflejos están muy bien logrados, pero la fuente principal de luz resulta incoherente.',
            'El contraste cromático es excelente.'
        ],
        'puntuaciones': [4.5, 3.5, 5]
    },

    {
        'id': 'resena013',
        'fragmentos': [
            'El encuadre es bastante típico, nada especial.',
            'Me gusta mucho cómo la luz define las figuras.',
            'Los tonos cálidos funcionan bien, pero algunos colores secundarios rompen la armonía.'
        ],
        'puntuaciones': [3, 1.5, 3.5]
    },

    {
        'id': 'resena014',
        'fragmentos': [
            'La simetría aporta orden, aunque vuelve la escena demasiado rígida.',
            'La iluminación no tiene características particulares.',
            'Los colores se ven apagados y sin vida.'
        ],
        'puntuaciones': [3.5, 3, 5]
    },

    {
        'id': 'resena015',
        'fragmentos': [
            'La composición está muy bien resuelta.',
            'La luz principal funciona perfectamente, aunque corregiría las sombras del fondo.',
            'La combinación cromática resulta confusa y perjudica la lectura de la imagen.'
        ],
        'puntuaciones': [1.5, 4, 2]
    }

]


# ==========================================
# OBTENER OPINIONES POR ASPECTO
# ==========================================

def obtener_opiniones(aspecto):

    indice = ASPECTOS.index(aspecto)

    return [

        {
            'resenaId': resena['id'],

            'aspecto': aspecto,

            'contenido': resena['fragmentos'][indice],

            'puntuacion': resena['puntuaciones'][indice]
        }

        for resena in resenas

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

        'baja': sum(
            p < 3 for p in puntuaciones
        ),

        'intermedia': sum(
            p == 3 for p in puntuaciones
        ),

        'alta': sum(
            p > 3 for p in puntuaciones
        )

    }

    return {

        'cantidad': cantidad,

        'promedio': float(
            np.mean(puntuaciones)
        ),

        'mediana': float(
            np.median(puntuaciones)
        ),

        'minimo': float(
            np.min(puntuaciones)
        ),

        'maximo': float(
            np.max(puntuaciones)
        ),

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
# SIMILITUD SEMÁNTICA PROMEDIO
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

            'k': k,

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

        'cantidadGrupos': mejor_k,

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
# ANÁLISIS DE UN ASPECTO
# ==========================================

def analizar_aspecto(modelo, aspecto):

    print(f'\nAnalizando aspecto: {aspecto}')

    inicio = perf_counter()

    opiniones = obtener_opiniones(aspecto)

    textos = [

        opinion['contenido']

        for opinion in opiniones

    ]


    # --------------------------------------
    # GENERAR EMBEDDINGS
    # --------------------------------------

    embeddings = modelo.encode(

        textos,

        convert_to_numpy=True,

        normalize_embeddings=True,

        show_progress_bar=False

    )


    # --------------------------------------
    # SIMILITUD SEMÁNTICA
    # --------------------------------------

    matriz_similitudes = cosine_similarity(
        embeddings
    )

    similitud_promedio = calcular_similitud_promedio(
        embeddings
    )


    # --------------------------------------
    # AGRUPACIÓN SEMÁNTICA
    # --------------------------------------

    agrupacion = determinar_agrupaciones(
        embeddings
    )

    etiquetas = agrupacion['etiquetas']


    # --------------------------------------
    # PROYECCIÓN VISUAL
    # --------------------------------------

    coordenadas, perplejidad = reducir_dimensiones(
        embeddings
    )


    # --------------------------------------
    # CONSTRUIR PUNTOS DEL MAPA
    # --------------------------------------

    puntos = []

    for indice, opinion in enumerate(opiniones):

        puntuacion = opinion['puntuacion']

        puntos.append({

            'resenaId': opinion['resenaId'],

            'contenido': opinion['contenido'],

            'aspecto': aspecto,

            'grupo': int(etiquetas[indice]) + 1,

            'puntuacion': puntuacion,

            'recepcion': obtener_recepcion(
                puntuacion
            ),

            'x': float(coordenadas[indice][0]),

            'y': float(coordenadas[indice][1])

        })


    # --------------------------------------
    # ESTADÍSTICAS POR GRUPO
    # --------------------------------------

    grupos = []

    for etiqueta in sorted(np.unique(etiquetas)):

        indices = np.where(
            etiquetas == etiqueta
        )[0]

        integrantes = [

            puntos[indice]

            for indice in indices

        ]

        puntuaciones = [

            punto['puntuacion']

            for punto in integrantes

        ]

        embeddings_grupo = embeddings[indices]


        # Obtener la opinión más próxima
        # al centro semántico del grupo.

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

            'estadisticasCuantitativas':
                calcular_estadisticas(
                    puntuaciones
                ),

            'opinionRepresentativa': {

                'resenaId':
                    representante['resenaId'],

                'contenido':
                    representante['contenido']

            },

            'resenasIds': [

                punto['resenaId']

                for punto in integrantes

            ]

        })


    # --------------------------------------
    # ESTADÍSTICAS GENERALES DEL ASPECTO
    # --------------------------------------

    puntuaciones_aspecto = [

        opinion['puntuacion']

        for opinion in opiniones

    ]

    tiempo = perf_counter() - inicio

    return {

        'aspecto': aspecto,

        'totalOpiniones': len(opiniones),

        'dimensionesEmbeddings': int(
            embeddings.shape[1]
        ),

        'estadisticasCuantitativas':
            calcular_estadisticas(
                puntuaciones_aspecto
            ),

        'similitudPromedioOpiniones':
            similitud_promedio,

        'cantidadGrupos':
            agrupacion['cantidadGrupos'],

        'cantidadGruposUnitarios': sum(

            grupo['grupoUnitario']

            for grupo in grupos

        ),

        'silueta':
            agrupacion['silueta'],

        'evaluacionesK':
            agrupacion['evaluacionesK'],

        'perplejidad': perplejidad,

        'iteracionesTSNE': ITERACIONES_TSNE,

        'tiempoProcesamientoSegundos':
            round(tiempo, 4),

        'puntos': puntos,

        'grupos': grupos,

        'matrizSimilitudes':
            matriz_similitudes.tolist()

    }


# ==========================================
# GRÁFICO 1: MAPA SEMÁNTICO
# ==========================================

def generar_mapa_semantico(resultado):

    aspecto = resultado['aspecto']

    puntos = resultado['puntos']

    nombre_archivo = aspecto.lower().replace(
        'ó', 'o'
    )

    figura, eje = plt.subplots(
        figsize=(11, 8)
    )

    figura.patch.set_facecolor('#F5F0E4')

    eje.set_facecolor('#FFFCF5')

    marcadores = [
        'o', 's', '^', 'D', 'P',
        'X', 'v', '<', '>', 'h'
    ]

    dispersion = None

    for grupo in resultado['grupos']:

        integrantes = [

            punto

            for punto in puntos

            if punto['grupo'] == grupo['id']

        ]

        dispersion = eje.scatter(

            [p['x'] for p in integrantes],

            [p['y'] for p in integrantes],

            c=[p['puntuacion'] for p in integrantes],

            cmap='RdYlGn',

            vmin=1,

            vmax=5,

            s=150,

            marker=marcadores[
                (grupo['id'] - 1) % len(marcadores)
            ],

            edgecolors='#302C28',

            linewidths=0.8,

            label=(
                f"{grupo['nombre']} "
                f"({grupo['cantidad']} opiniones)"
            )

        )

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

    barra = figura.colorbar(

        dispersion,

        ax=eje

    )

    barra.set_label(
        'Puntuación del evaluador (estrellas)'
    )

    barra.set_ticks([1, 2, 3, 4, 5])

    eje.set_title(

        f'Mapa semántico de {aspecto}\n'

        f"Silueta: {resultado['silueta']:.4f}"

    )

    eje.set_xlabel('Dimensión t-SNE 1')

    eje.set_ylabel('Dimensión t-SNE 2')

    eje.legend()

    eje.grid(alpha=0.15)

    figura.tight_layout()

    figura.savefig(

        CARPETA_RESULTADOS /
        f'mapa_semantico_{nombre_archivo}.png',

        dpi=180,

        bbox_inches='tight'

    )

    plt.close(figura)


# ==========================================
# GRÁFICO 2: RECEPCIÓN POR GRUPO
# ==========================================

def generar_grafico_recepcion(resultado):

    aspecto = resultado['aspecto']

    grupos = resultado['grupos']

    nombre_archivo = aspecto.lower().replace(
        'ó', 'o'
    )

    nombres = [

        f"{grupo['nombre']} (n={grupo['cantidad']})"

        for grupo in grupos

    ]

    recepcion_baja = np.array([

        grupo['estadisticasCuantitativas']
        ['distribucionRecepcion']['baja']

        for grupo in grupos

    ])

    recepcion_intermedia = np.array([

        grupo['estadisticasCuantitativas']
        ['distribucionRecepcion']['intermedia']

        for grupo in grupos

    ])

    recepcion_alta = np.array([

        grupo['estadisticasCuantitativas']
        ['distribucionRecepcion']['alta']

        for grupo in grupos

    ])

    figura, eje = plt.subplots(
        figsize=(11, 6)
    )

    figura.patch.set_facecolor('#F5F0E4')

    eje.set_facecolor('#FFFCF5')

    barras_bajas = eje.barh(

        nombres,

        recepcion_baja,

        color='#BC5148',

        label='Baja (1 a 2.5)'

    )

    barras_intermedias = eje.barh(

        nombres,

        recepcion_intermedia,

        left=recepcion_baja,

        color='#D5AC49',

        label='Intermedia (3)'

    )

    barras_altas = eje.barh(

        nombres,

        recepcion_alta,

        left=(
            recepcion_baja +
            recepcion_intermedia
        ),

        color='#668C62',

        label='Alta (3.5 a 5)'

    )

    for barras in [

        barras_bajas,

        barras_intermedias,

        barras_altas

    ]:

        etiquetas = [

            str(int(barra.get_width()))

            if barra.get_width() > 0

            else ''

            for barra in barras

        ]

        eje.bar_label(

            barras,

            labels=etiquetas,

            label_type='center',

            color='#302C28',

            fontweight='bold'

        )

    eje.set_title(

        f'Distribución de recepción por grupo\n'
        f'{aspecto}'

    )

    eje.set_xlabel('Cantidad de opiniones')

    eje.set_xticks(

        range(
            0,
            max(g['cantidad'] for g in grupos) + 1
        )

    )

    eje.invert_yaxis()

    eje.legend(

        loc='upper center',

        bbox_to_anchor=(0.5, -0.15),

        ncol=3

    )

    eje.grid(

        axis='x',

        alpha=0.15

    )

    figura.tight_layout()

    figura.savefig(

        CARPETA_RESULTADOS /
        f'recepcion_grupos_{nombre_archivo}.png',

        dpi=180,

        bbox_inches='tight'

    )

    plt.close(figura)


# ==========================================
# GRÁFICO 3: MATRIZ DE SIMILITUD SEMÁNTICA
# ==========================================

def generar_matriz_similitudes(resultado):

    aspecto = resultado['aspecto']

    nombre_archivo = aspecto.lower().replace(
        'ó', 'o'
    )

    matriz = np.array(
        resultado['matrizSimilitudes']
    )

    puntos = resultado['puntos']


    # Ordenar las opiniones por grupo para
    # facilitar la inspección de similitudes.

    orden = sorted(

        range(len(puntos)),

        key=lambda indice: puntos[indice]['grupo']

    )

    matriz_ordenada = matriz[
        np.ix_(orden, orden)
    ]

    etiquetas = [

        puntos[indice]['resenaId'].replace(
            'resena', 'R'
        )

        for indice in orden

    ]

    figura, eje = plt.subplots(
        figsize=(10, 9)
    )

    figura.patch.set_facecolor('#F5F0E4')

    imagen = eje.imshow(

        matriz_ordenada,

        cmap='coolwarm',

        vmin=-1,

        vmax=1

    )

    eje.set_xticks(
        range(len(etiquetas))
    )

    eje.set_yticks(
        range(len(etiquetas))
    )

    eje.set_xticklabels(

        etiquetas,

        rotation=45,

        ha='right'

    )

    eje.set_yticklabels(etiquetas)

    for i in range(len(etiquetas)):

        for j in range(len(etiquetas)):

            valor = matriz_ordenada[i, j]

            eje.text(

                j,

                i,

                f'{valor:.2f}',

                ha='center',

                va='center',

                fontsize=7,

                color=(
                    'white'
                    if abs(valor) > 0.65
                    else '#302C28'
                )

            )

    for indice in range(1, len(orden)):

        grupo_anterior = puntos[
            orden[indice - 1]
        ]['grupo']

        grupo_actual = puntos[
            orden[indice]
        ]['grupo']

        if grupo_actual != grupo_anterior:

            eje.axhline(

                indice - 0.5,

                color='#302C28',

                linewidth=2

            )

            eje.axvline(

                indice - 0.5,

                color='#302C28',

                linewidth=2

            )

    barra = figura.colorbar(

        imagen,

        ax=eje

    )

    barra.set_label('Similitud coseno')

    eje.set_title(

        f'Matriz de similitud semántica\n'
        f'{aspecto}'

    )

    figura.tight_layout()

    figura.savefig(

        CARPETA_RESULTADOS /
        f'matriz_similitudes_{nombre_archivo}.png',

        dpi=180,

        bbox_inches='tight'

    )

    plt.close(figura)


# ==========================================
# EJECUCIÓN PRINCIPAL
# ==========================================

def main():

    print('\n--- PRUEBA 5 CORREGIDA ---')

    print('\nCargando modelo multilingüe...')

    inicio_carga = perf_counter()

    modelo = SentenceTransformer(

        MODELO,

        device='cpu'

    )

    tiempo_carga = perf_counter() - inicio_carga

    inicio_procesamiento = perf_counter()

    resultados = []

    for aspecto in ASPECTOS:

        resultado = analizar_aspecto(

            modelo,

            aspecto

        )

        resultados.append(resultado)

    tiempo_procesamiento = (

        perf_counter() - inicio_procesamiento

    )


    # Generar visualizaciones

    inicio_graficos = perf_counter()

    for resultado in resultados:

        generar_mapa_semantico(resultado)

        generar_grafico_recepcion(resultado)

        generar_matriz_similitudes(resultado)

    tiempo_graficos = (

        perf_counter() - inicio_graficos

    )


    # Construir resultado final

    resultado_final = {

        'estado': 'completado',

        'experimento': (
            'Prueba 5 corregida - Integración del '
            'análisis cuantitativo y cualitativo'
        ),

        'modelo': MODELO,

        'totalResenas': len(resenas),

        'totalOpiniones': (
            len(resenas) * len(ASPECTOS)
        ),

        'totalAspectos': len(ASPECTOS),

        'estrellasUtilizadasEnEmbeddings': False,

        'estrellasUtilizadasEnAgrupacion': False,

        'estrellasUtilizadasEnProyeccion': False,

        'tiempoCargaModeloSegundos': round(
            tiempo_carga,
            4
        ),

        'tiempoProcesamientoSegundos': round(
            tiempo_procesamiento,
            4
        ),

        'tiempoGeneracionGraficosSegundos': round(
            tiempo_graficos,
            4
        ),

        'aspectos': resultados

    }


    # Guardar JSON

    ruta_resultado = (

        CARPETA_RESULTADOS /

        'resultado_prueba_5_corregida.json'

    )

    with open(

        ruta_resultado,

        'w',

        encoding='utf-8'

    ) as archivo:

        json.dump(

            resultado_final,

            archivo,

            indent=4,

            ensure_ascii=False

        )


    # Mostrar resumen

    print('\n======================================')
    print('RESULTADOS DE LA PRUEBA 5 CORREGIDA')
    print('======================================')

    for resultado in resultados:

        estadisticas = (
            resultado['estadisticasCuantitativas']
        )

        print(f"\n{resultado['aspecto']}")

        print(
            f"Opiniones: "
            f"{resultado['totalOpiniones']}"
        )

        print(
            f"Puntuación promedio: "
            f"{estadisticas['promedio']:.2f}/5"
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
            f"Similitud promedio entre opiniones: "
            f"{resultado['similitudPromedioOpiniones']:.4f}"
        )

        for grupo in resultado['grupos']:

            datos = (
                grupo['estadisticasCuantitativas']
            )

            similitud = (
                grupo['similitudInternaPromedio']
            )

            print(f"\n  {grupo['nombre']}")

            print(
                f"  Integrantes: "
                f"{grupo['cantidad']}"
            )

            print(
                f"  Puntuación promedio: "
                f"{datos['promedio']:.2f}/5"
            )

            if similitud is not None:

                print(
                    f"  Similitud interna: "
                    f"{similitud:.4f}"
                )

            else:

                print(
                    '  Similitud interna: '
                    'No aplicable (grupo unitario)'
                )

            print(
                f"  Recepción: "
                f"{datos['distribucionRecepcion']}"
            )

            print(
                f"  Opinión representativa: "
                f"{grupo['opinionRepresentativa']['contenido']}"
            )

            print(
                f"  Reseñas: "
                f"{grupo['resenasIds']}"
            )

    print('\n--- TIEMPOS ---')

    print(
        f'Carga del modelo: '
        f'{tiempo_carga:.4f} s'
    )

    print(
        f'Procesamiento: '
        f'{tiempo_procesamiento:.4f} s'
    )

    print(
        f'Generación de gráficos: '
        f'{tiempo_graficos:.4f} s'
    )

    print('\n--- PRUEBA FINALIZADA ---')

    print(f'\nResultados guardados en:\n{ruta_resultado}')

    print('\nSe generaron nueve gráficos PNG.')


if __name__ == '__main__':

    main()
