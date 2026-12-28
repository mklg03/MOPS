from functools import lru_cache
from collections import defaultdict
from itertools import combinations
from time import perf_counter

import numpy as np

from sentence_transformers import SentenceTransformer
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score, adjusted_rand_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.manifold import TSNE

from keybert import KeyBERT
import spacy


# ==================================================
# CONFIGURACION
# ==================================================

MODELO_NOMBRE = 'paraphrase-multilingual-MiniLM-L12-v2'

SEMILLA = 42
SEMILLAS_ESTABILIDAD = (42, 7, 21, 99, 123)

MAXIMO_GRUPOS = 10
MINIMO_RESENAS = 3

INICIALIZACIONES_KMEANS = 50
ITERACIONES_TSNE = 1000

TOLERANCIA_SILUETA = 0.02
TOLERANCIA_ESTABILIDAD = 0.05

NIVELES_PUNTUACION = (
    1, 1.5, 2, 2.5, 3,
    3.5, 4, 4.5, 5
)

PALABRAS_VACIAS = [
    'a', 'al', 'algo', 'ante', 'bajo',
    'con', 'contra', 'cual', 'cuando',
    'de', 'del', 'desde', 'donde',
    'el', 'ella', 'ellas', 'ellos',
    'en', 'entre', 'era', 'es', 'esa',
    'ese', 'eso', 'esta', 'este', 'esto',
    'está', 'están', 'fue', 'ha', 'hay',
    'la', 'las', 'le', 'les', 'lo', 'los',
    'me', 'mi', 'muy', 'nos', 'o',
    'para', 'pero', 'por', 'porque',
    'que', 'qué', 'se', 'ser', 'si',
    'sin', 'sobre', 'son', 'su', 'sus',
    'también', 'te', 'tiene', 'todo',
    'tu', 'un', 'una', 'unas', 'unos',
    'y', 'ya'
]


# ==================================================
# CARGA DE MODELOS
# ==================================================


@lru_cache(maxsize=1)
def obtener_modelo():
    return SentenceTransformer(
        MODELO_NOMBRE,
        device='cpu'
    )


@lru_cache(maxsize=1)
def obtener_keybert():
    return KeyBERT(
        model=obtener_modelo()
    )


@lru_cache(maxsize=1)
def obtener_modelo_linguistico():
    return spacy.load('es_core_news_sm')


# ==================================================
# VALIDACION DE RESEÑAS
# ==================================================


def validar_resenas(resenas):
    if not isinstance(resenas, list):
        raise ValueError(
            'Las reseñas deben proporcionarse como una lista.'
        )
    ids = set()
    resultado = []

    for resena in resenas:
        if not isinstance(resena, dict):
            raise ValueError('Reseña inválida.')
        identificador = resena.get('id')
        contenido = resena.get('contenido')

        if not isinstance(identificador, str):
            raise ValueError('Identificador inválido.')
        identificador = identificador.strip()

        if not identificador:
            raise ValueError('Identificador vacío.')

        if identificador in ids:
            raise ValueError('Existen reseñas duplicadas.')
        ids.add(identificador)

        if not isinstance(contenido, str):
            raise ValueError('Contenido inválido.')
        contenido = contenido.strip()

        if not contenido:
            raise ValueError(
                'Las reseñas no pueden estar vacías.'
            )
        valoraciones = resena.get('valoraciones', [])

        if not isinstance(valoraciones, list):
            raise ValueError('Valoraciones inválidas.')
        aspectos = set()
        valoraciones_validas = []

        for valoracion in valoraciones:
            if not isinstance(valoracion, dict):
                raise ValueError('Valoración inválida.')
            aspecto = valoracion.get('aspecto')
            puntuacion = valoracion.get('puntuacion')

            if not isinstance(aspecto, str):
                raise ValueError('Aspecto inválido.')
            aspecto = aspecto.strip()

            if not aspecto:
                raise ValueError('Aspecto vacío.')
            clave = aspecto.casefold()

            if clave in aspectos:
                raise ValueError(
                    'Una reseña no puede valorar '
                    'el mismo aspecto dos veces.'
                )

            if (
                isinstance(puntuacion, bool)
                or not isinstance(puntuacion, (int, float))
                or puntuacion not in NIVELES_PUNTUACION
            ):
                raise ValueError(
                    'La puntuación debe estar entre '
                    '1 y 5, en incrementos de 0.5.'
                )
            aspectos.add(clave)
            valoraciones_validas.append({
                'aspecto': aspecto,
                'puntuacion': float(puntuacion)
            })
        resultado.append({
            'id': identificador,
            'contenido': contenido,
            'valoraciones': valoraciones_validas
        })

    # Orden estable para reducir la sensibilidad
    # al orden de entrada de las reseñas.

    return sorted(
        resultado,
        key=lambda resena: resena['id']
    )


# ==================================================
# EMBEDDINGS SEMANTICOS
# ==================================================


def generar_embeddings(textos):
    return obtener_modelo().encode(
        textos,
        convert_to_numpy=True,
        normalize_embeddings=True,
        show_progress_bar=False
    )


def calcular_similitudes(embeddings):
    return np.clip(
        cosine_similarity(embeddings),
        -1.0,
        1.0
    )


# ==================================================
# ESTADISTICA CUANTITATIVA
# ==================================================


def calcular_estadisticas(resenas):
    aspectos = defaultdict(list)
    nombres = {}

    for resena in resenas:
        for valoracion in resena['valoraciones']:
            nombre = valoracion['aspecto']
            clave = nombre.casefold()
            nombres.setdefault(clave, nombre)
            aspectos[clave].append(
                valoracion['puntuacion']
            )
    resultado = []

    for clave, puntuaciones in aspectos.items():
        cantidad = len(puntuaciones)
        resultado.append({
            'aspecto': nombres[clave],
            'cantidad': cantidad,
            'promedio': float(np.mean(puntuaciones)),
            'mediana': float(np.median(puntuaciones)),
            'minimo': float(np.min(puntuaciones)),
            'maximo': float(np.max(puntuaciones)),
            'desviacion': (
                float(np.std(puntuaciones))
                if cantidad > 1
                else None
            ),
            'distribucion': [
                {
                    'puntuacion': nivel,
                    'cantidad': int(sum(
                        puntuacion == nivel
                        for puntuacion in puntuaciones
                    ))
                }
                for nivel in NIVELES_PUNTUACION
            ]
        })

    return sorted(
        resultado,
        key=lambda aspecto: (
            -aspecto['promedio'],
            aspecto['aspecto']
        )
    )


# ==================================================
# K-MEANS Y ESTABILIDAD
# ==================================================


def calcular_estabilidad(particiones):
    if len(particiones) < 2:
        return None
    resultados = [
        adjusted_rand_score(primera, segunda)
        for primera, segunda
        in combinations(particiones, 2)
    ]

    return float(np.mean(resultados))


def determinar_agrupaciones(embeddings):
    cantidad = len(embeddings)
    cantidad_unicos = len(
        np.unique(
            np.round(embeddings, 6),
            axis=0
        )
    )
    maximo_k = min(
        MAXIMO_GRUPOS,
        cantidad - 1,
        cantidad_unicos
    )
    candidatos = []

    for k in range(2, maximo_k + 1):
        particiones = []
        siluetas = []
        unitarios = []

        for semilla in SEMILLAS_ESTABILIDAD:
            modelo = KMeans(
                n_clusters=k,
                random_state=semilla,
                n_init=INICIALIZACIONES_KMEANS
            )
            etiquetas = modelo.fit_predict(
                embeddings
            )
            grupos, cantidades = np.unique(
                etiquetas,
                return_counts=True
            )

            if len(grupos) != k:
                continue

            if not 2 <= len(grupos) < cantidad:
                continue
            silueta = float(
                silhouette_score(
                    embeddings,
                    etiquetas
                )
            )
            particiones.append(etiquetas)
            siluetas.append(silueta)
            unitarios.append(
                int(np.sum(cantidades == 1))
            )

        if len(particiones) < 2:
            continue
        estabilidad = calcular_estabilidad(
            particiones
        )

        # Seleccionamos la particion mas representativa
        # de las ejecuciones realizadas para este K.
        concordancias = []

        for indice, particion in enumerate(particiones):
            valores = [
                adjusted_rand_score(
                    particion,
                    otra
                )
                for otro_indice, otra
                in enumerate(particiones)
                if indice != otro_indice
            ]
            concordancias.append(
                float(np.mean(valores))
            )
        mejor_indice = max(
            range(len(particiones)),
            key=lambda i: (
                concordancias[i],
                siluetas[i],
                -unitarios[i]
            )
        )
        candidatos.append({
            'k': k,
            'silueta': siluetas[mejor_indice],
            'siluetaPromedio': float(np.mean(siluetas)),
            'estabilidad': estabilidad,
            'gruposUnitarios': unitarios[mejor_indice],
            'ejecucionesValidas': len(particiones),
            'etiquetas': particiones[mejor_indice]
        })

    if not candidatos:
        return {
            'k': None,
            'silueta': None,
            'estabilidad': None,
            'etiquetas': None,
            'resultados': []
        }

    # Primera condicion:
    # conservar soluciones con siluetas comparables.
    mejor_silueta = max(
        candidato['siluetaPromedio']
        for candidato in candidatos
    )
    cercanos = [
        candidato
        for candidato in candidatos
        if candidato['siluetaPromedio']
        >= mejor_silueta - TOLERANCIA_SILUETA
    ]

    # Segunda condicion:
    # conservar soluciones con estabilidad comparable.
    mejor_estabilidad = max(
        candidato['estabilidad']
        for candidato in cercanos
    )
    estables = [
        candidato
        for candidato in cercanos
        if candidato['estabilidad']
        >= mejor_estabilidad - TOLERANCIA_ESTABILIDAD
    ]

    # Tercera condicion:
    # evitar fragmentacion innecesaria.
    seleccionado = min(
        estables,
        key=lambda candidato: (
            candidato['gruposUnitarios'],
            candidato['k'],
            -candidato['estabilidad'],
            -candidato['siluetaPromedio']
        )
    )
    resultados = []

    for candidato in candidatos:
        resultados.append({
            'k': candidato['k'],
            'silueta': candidato['silueta'],
            'siluetaPromedio': candidato['siluetaPromedio'],
            'estabilidad': candidato['estabilidad'],
            'gruposUnitarios': candidato['gruposUnitarios'],
            'ejecucionesValidas': candidato['ejecucionesValidas'],
            'seleccionado': candidato['k'] == seleccionado['k']
        })

    return {
        'k': seleccionado['k'],
        'silueta': seleccionado['silueta'],
        'estabilidad': seleccionado['estabilidad'],
        'etiquetas': seleccionado['etiquetas'],
        'resultados': resultados
    }


# ==================================================
# DESCRIPTORES TEMATICOS
# ==================================================
def extraer_candidatos_linguisticos(texto):
    documento = obtener_modelo_linguistico()(texto)
    candidatos = set()
    for frase in documento.noun_chunks:
        tokens = list(frase)
        while tokens and tokens[0].pos_ in {'DET', 'ADP', 'PRON'}:
            tokens.pop(0)
        while tokens and tokens[-1].pos_ in {'DET', 'ADP', 'PRON', 'CCONJ'}:
            tokens.pop()
        if not tokens or len(tokens) > 6:
            continue
        if any(t.pos_ in {'VERB', 'AUX', 'PUNCT'} for t in tokens):
            continue
        if not any(t.pos_ in {'NOUN', 'PROPN'} for t in tokens):
            continue
        candidato = documento[tokens[0].i:tokens[-1].i + 1].text.lower().strip()
        if candidato and candidato not in PALABRAS_VACIAS:
            candidatos.add(candidato)
    return sorted(candidatos)


def extraer_descriptores(
    resenas,
    embeddings_grupo=None,
    embeddings_externos=None
):
    textos = [
        resena['contenido']
        for resena in resenas
    ]

    if not textos:
        return []

    if embeddings_grupo is None:
        embeddings_grupo = generar_embeddings(textos)
    candidatos = set()

    # KeyBERT solo evalua candidatos nominales extraidos por spaCy.
    for texto in textos:
        candidatos_linguisticos = extraer_candidatos_linguisticos(texto)
        if not candidatos_linguisticos:
            continue
        palabras = obtener_keybert().extract_keywords(
            texto,
            candidates=candidatos_linguisticos,
            keyphrase_ngram_range=(1, 6),
            stop_words=None,
            use_mmr=False,
            top_n=20
        )
        candidatos.update(expresion for expresion, _ in palabras)

    if not candidatos:
        return []
    candidatos = sorted(candidatos)
    embeddings_candidatos = generar_embeddings(
        candidatos
    )
    similitudes = cosine_similarity(
        embeddings_candidatos,
        embeddings_grupo
    )
    representatividad = np.mean(
        similitudes,
        axis=1
    )
    cobertura = np.min(
        similitudes,
        axis=1
    )

    if (
        embeddings_externos is not None
        and len(embeddings_externos) > 0
    ):
        similitudes_externas = cosine_similarity(
            embeddings_candidatos,
            embeddings_externos
        )
        diferenciacion = (
            representatividad
            - np.mean(similitudes_externas, axis=1)
        )

    else:
        diferenciacion = np.zeros(
            len(candidatos)
        )
    resultados = []

    for indice, expresion in enumerate(candidatos):
        tokens = expresion.split()
        calidad = 1.0 if 2 <= len(tokens) <= 4 else 0.5
        puntuacion = (
            0.40 * representatividad[indice]
            + 0.30 * cobertura[indice]
            + 0.20 * diferenciacion[indice]
            + 0.10 * calidad
        )
        resultados.append({
            'texto': expresion,
            'relevancia': float(
                representatividad[indice]
            ),
            'puntuacion': float(puntuacion),
            'indice': indice
        })
    resultados.sort(
        key=lambda descriptor: -descriptor['puntuacion']
    )
    seleccionados = []

    for candidato in resultados:
        redundante = False

        for seleccionado in seleccionados:
            similitud = float(
                np.dot(
                    embeddings_candidatos[candidato['indice']],
                    embeddings_candidatos[seleccionado['indice']]
                )
            )

            if similitud >= 0.85:
                redundante = True
                break

        if not redundante:
            seleccionados.append(candidato)

        if len(seleccionados) == 5:
            break

    return [
        {
            'texto': descriptor['texto'],
            'relevancia': descriptor['relevancia']
        }
        for descriptor in seleccionados
    ]


def generar_nombre_grupo(descriptores, cantidad=1):
    if not descriptores:
        return 'Temática sin identificar'
    texto = descriptores[0]['texto'].strip()

    return texto[:1].upper() + texto[1:]


# ==================================================
# REDUCCION DIMENSIONAL
# ==================================================


def reducir_dimensiones(embeddings):
    cantidad = len(embeddings)
    perplejidad = min(
        30,
        max(2, cantidad // 3),
        cantidad - 1
    )
    modelo = TSNE(
        n_components=2,
        random_state=SEMILLA,
        perplexity=perplejidad,
        max_iter=ITERACIONES_TSNE,
        init='random',
        learning_rate='auto'
    )
    coordenadas = modelo.fit_transform(
        embeddings
    )

    return coordenadas, perplejidad


# ==================================================
# SIMILITUD PROMEDIO
# ==================================================


def calcular_similitud_promedio(similitudes):
    cantidad = len(similitudes)

    if cantidad < 2:
        return None

    return float(
        np.mean(
            similitudes[
                np.triu_indices(cantidad, k=1)
            ]
        )
    )


# ==================================================
# CONSTRUCCION DE AGRUPACIONES
# ==================================================


def construir_grupos(
    resenas,
    embeddings,
    etiquetas,
    similitudes
):
    grupos = []

    for etiqueta in sorted(np.unique(etiquetas)):
        indices = np.where(
            etiquetas == etiqueta
        )[0]
        integrantes = [
            resenas[int(indice)]
            for indice in indices
        ]
        cantidad = len(integrantes)
        indices_externos = np.where(etiquetas != etiqueta)[0]
        descriptores = extraer_descriptores(
            integrantes,
            embeddings_grupo=embeddings[indices],
            embeddings_externos=embeddings[indices_externos]
        )
        centroide = np.mean(
            embeddings[indices],
            axis=0
        ).reshape(1, -1)
        proximidades = cosine_similarity(
            embeddings[indices],
            centroide
        ).ravel()
        indice_representativo = int(
            indices[np.argmax(proximidades)]
        )
        representativa = resenas[
            indice_representativo
        ]
        matriz_interna = similitudes[
            np.ix_(indices, indices)
        ]
        grupos.append({
            'id': int(etiqueta),
            'nombre': generar_nombre_grupo(
                descriptores,
                cantidad
            ),
            'cantidad': cantidad,
            'grupoUnitario': cantidad == 1,
            'descriptores': descriptores,
            'similitudInternaPromedio':
                calcular_similitud_promedio(
                    matriz_interna
                ),
            'estadisticasPorAspecto':
                calcular_estadisticas(integrantes),
            'resenaRepresentativa': {
                'resenaId': representativa['id'],
                'contenido': representativa['contenido'],
                'valoraciones': representativa['valoraciones']
            },
            'resenasIds': [
                resena['id']
                for resena in integrantes
            ]
        })

    return grupos


# ==================================================
# CORRESPONDENCIAS ENTRE RESEÑAS
# ==================================================


def construir_relaciones(
    resenas,
    similitudes,
    etiquetas=None
):
    relaciones = []

    for i, j in combinations(
        range(len(resenas)),
        2
    ):
        primera = resenas[i]
        segunda = resenas[j]
        valoraciones_a = {
            v['aspecto'].casefold(): v
            for v in primera['valoraciones']
        }
        valoraciones_b = {
            v['aspecto'].casefold(): v
            for v in segunda['valoraciones']
        }
        compartidos = sorted(
            valoraciones_a.keys()
            & valoraciones_b.keys()
        )
        comparaciones = []

        for clave in compartidos:
            a = valoraciones_a[clave]
            b = valoraciones_b[clave]
            comparaciones.append({
                'aspecto': a['aspecto'],
                'puntuacionA': a['puntuacion'],
                'puntuacionB': b['puntuacion'],
                'diferencia': abs(
                    a['puntuacion'] - b['puntuacion']
                )
            })
        relaciones.append({
            'resenaA': primera['id'],
            'resenaB': segunda['id'],
            'similitudCoseno': float(
                similitudes[i][j]
            ),
            'mismoGrupo': (
                bool(etiquetas[i] == etiquetas[j])
                if etiquetas is not None
                else None
            ),
            'aspectosCompartidos': [
                valoraciones_a[clave]['aspecto']
                for clave in compartidos
            ],
            'comparaciones': comparaciones
        })

    return sorted(
        relaciones,
        key=lambda relacion: -relacion['similitudCoseno']
    )


# ==================================================
# PROCESO INTEGRAL
# ==================================================


def analizar_resenas(resenas):
    inicio = perf_counter()
    resenas = validar_resenas(resenas)
    cantidad = len(resenas)
    resultado = {
        'estado': 'sin_datos',
        'mensaje': '',
        'modelo': MODELO_NOMBRE,
        'totalResenas': cantidad,
        'totalValoraciones': sum(
            len(resena['valoraciones'])
            for resena in resenas
        ),
        'minimoResenas': MINIMO_RESENAS,
        'dimensionesEmbeddings': None,
        'cantidadGrupos': 0,
        'cantidadDimensiones': 0,
        'silueta': None,
        'estabilidad': None,
        'similitudPromedio': None,
        'perplejidad': None,
        'iteraciones': None,
        'evaluacionesK': [],
        'estadisticasPorAspecto':
            calcular_estadisticas(resenas),
        'puntos': [],
        'grupos': [],
        'relaciones': []
    }

    # Sin reseñas

    if cantidad == 0:
        resultado['mensaje'] = (
            'La obra todavía no tiene reseñas.'
        )
        resultado['tiempoProcesamientoSegundos'] = (
            perf_counter() - inicio
        )

        return resultado

    # Una reseña: analisis semantico individual

    if cantidad == 1:
        resena = resenas[0]
        embeddings = generar_embeddings([
            resena['contenido']
        ])
        descriptores = extraer_descriptores(
            [resena],
            embeddings_grupo=embeddings
        )
        resultado['dimensionesEmbeddings'] = int(
            embeddings.shape[1]
        )
        resultado['estado'] = 'resena_individual'
        resultado['mensaje'] = (
            'Se identificaron los descriptores '
            'temáticos de la primera percepción '
            'individual de la obra.'
        )
        resultado['puntos'] = [{
            'resenaId': resena['id'],
            'contenido': resena['contenido'],
            'valoraciones': resena['valoraciones'],
            'nombre': generar_nombre_grupo(
                descriptores
            ),
            'descriptores': descriptores,
            'grupo': None,
            'x': 0.0,
            'y': 0.0
        }]
        resultado['tiempoProcesamientoSegundos'] = (
            perf_counter() - inicio
        )

        return resultado

    # Dos o mas reseñas: correspondencias semanticas
    textos = [
        resena['contenido']
        for resena in resenas
    ]
    embeddings = generar_embeddings(textos)
    similitudes = calcular_similitudes(
        embeddings
    )
    resultado['dimensionesEmbeddings'] = int(
        embeddings.shape[1]
    )
    resultado['similitudPromedio'] = (
        calcular_similitud_promedio(similitudes)
    )
    etiquetas = None
    coordenadas = None

    # Dos reseñas: comparacion directa

    if cantidad == 2:
        resultado['estado'] = 'comparacion_por_pares'
        resultado['mensaje'] = (
            'Es posible comparar ambas opiniones, '
            'pero todavía no establecer agrupaciones.'
        )
        coordenadas = np.array([
            [-1.0, 0.0],
            [1.0, 0.0]
        ])

    # Tres o mas reseñas: agrupamiento exploratorio

    else:
        agrupaciones = determinar_agrupaciones(
            embeddings
        )
        resultado['evaluacionesK'] = (
            agrupaciones['resultados']
        )

        if agrupaciones['k'] is not None:
            etiquetas = agrupaciones['etiquetas']
            resultado['estado'] = 'completado'
            resultado['mensaje'] = (
                'Se identificaron agrupaciones '
                'semánticas de carácter exploratorio.'
            )
            resultado['cantidadGrupos'] = (
                agrupaciones['k']
            )
            resultado['silueta'] = (
                agrupaciones['silueta']
            )
            resultado['estabilidad'] = (
                agrupaciones['estabilidad']
            )
            resultado['grupos'] = construir_grupos(
                resenas,
                embeddings,
                etiquetas,
                similitudes
            )
            resultado['cantidadDimensiones'] = sum(
                not grupo['grupoUnitario']
                for grupo in resultado['grupos']
            )

        else:
            resultado['estado'] = 'sin_agrupaciones'
            resultado['mensaje'] = (
                'No se identificaron agrupaciones '
                'válidas. Las correspondencias '
                'individuales permanecen disponibles.'
            )
        cantidad_unicos = len(
            np.unique(
                np.round(embeddings, 6),
                axis=0
            )
        )

        if cantidad_unicos > 1:
            coordenadas, perplejidad = (
                reducir_dimensiones(embeddings)
            )
            resultado['perplejidad'] = perplejidad
            resultado['iteraciones'] = (
                ITERACIONES_TSNE
            )

    # Construccion de nodos con descriptores individuales

    for indice, resena in enumerate(resenas):
        descriptores = extraer_descriptores(
            [resena],
            embeddings_grupo=embeddings[indice:indice + 1]
        )
        resultado['puntos'].append({
            'resenaId': resena['id'],
            'contenido': resena['contenido'],
            'valoraciones': resena['valoraciones'],
            'nombre': generar_nombre_grupo(
                descriptores
            ),
            'descriptores': descriptores,
            'grupo': (
                int(etiquetas[indice])
                if etiquetas is not None
                else None
            ),
            'x': (
                float(coordenadas[indice][0])
                if coordenadas is not None
                else None
            ),
            'y': (
                float(coordenadas[indice][1])
                if coordenadas is not None
                else None
            )
        })

    # Correspondencias dentro y fuera de los grupos
    resultado['relaciones'] = construir_relaciones(
        resenas,
        similitudes,
        etiquetas
    )
    resultado['tiempoProcesamientoSegundos'] = (
        perf_counter() - inicio
    )

    return resultado
