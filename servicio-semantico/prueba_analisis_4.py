import json
from time import perf_counter

from transformers import pipeline
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    classification_report,
    confusion_matrix
)


MODELO = 'MoritzLaurer/mDeBERTa-v3-base-mnli-xnli'

ASPECTOS = [
    'Composición',
    'Iluminación',
    'Color'
]

POLARIDADES = [
    'favorable',
    'desfavorable',
    'neutra',
    'mixta'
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
        'puntuaciones': [4.5, 2, 4.5],
        'referencia': [
            'favorable', 'desfavorable', 'favorable'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena002',
        'contenido': (
            'No sé dónde mirar primero porque hay demasiados '
            'elementos compitiendo. La luz natural resalta '
            'perfectamente las texturas. Los colores son '
            'convencionales, sin nada destacable.'
        ),
        'puntuaciones': [2, 5, 3],
        'referencia': [
            'desfavorable', 'favorable', 'neutra'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena003',
        'contenido': (
            'El encuadre funciona bien, aunque dejaría más '
            'espacio alrededor del personaje. La iluminación '
            'es uniforme y no presenta características '
            'destacables. La saturación resulta excesiva.'
        ),
        'puntuaciones': [3.5, 3, 2],
        'referencia': [
            'mixta', 'neutra', 'desfavorable'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena004',
        'contenido': (
            'Me encanta cómo diriges la mirada hacia el '
            'centro de la escena. La luz aporta profundidad '
            'y los tonos cálidos combinan perfectamente.'
        ),
        'puntuaciones': [5, 4.5, 5],
        'referencia': [
            'favorable', 'favorable', 'favorable'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena005',
        'contenido': (
            'La distribución es caótica y dificulta entender '
            'la imagen. Está demasiado oscura y los colores '
            'compiten entre sí constantemente.'
        ),
        'puntuaciones': [1.5, 2, 1.5],
        'referencia': [
            'desfavorable', 'desfavorable', 'desfavorable'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena006',
        'contenido': (
            'La composición sigue una estructura convencional, '
            'sin elementos especialmente destacables. '
            'La iluminación tiene buenos reflejos, pero '
            'algunas zonas están sobreexpuestas. '
            'La paleta cromática está muy bien trabajada.'
        ),
        'puntuaciones': [3, 3.5, 4.5],
        'referencia': [
            'neutra', 'mixta', 'favorable'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena007',
        'contenido': (
            'Esta brutal como organizaste los elementos. '
            'La luz no esta mal, pero las sombras se ven '
            'raras en algunas partes. Los colores no me '
            'gustan para nada.'
        ),
        'puntuaciones': [5, 3.5, 1.5],
        'referencia': [
            'favorable', 'mixta', 'desfavorable'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena008',
        'contenido': (
            'El personaje está demasiado cerca del borde. '
            'La iluminación representa perfectamente una '
            'atmósfera triste y desoladora. Los tonos '
            'fríos refuerzan admirablemente esa sensación.'
        ),
        'puntuaciones': [2, 5, 4.5],
        'referencia': [
            'desfavorable', 'favorable', 'favorable'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena009',
        'contenido': (
            'La distribución de los objetos es habitual '
            'para este tipo de ilustración. La iluminación '
            'es estándar, sin particularidades. La paleta '
            'utilizada tampoco presenta rasgos destacables.'
        ),
        'puntuaciones': [3, 3, 3],
        'referencia': [
            'neutra', 'neutra', 'neutra'
        ],
        'discrepancias': []
    },

    {
        'id': 'resena010',
        'contenido': (
            'El recorrido visual es interesante, pero el '
            'fondo distrae demasiado. Las sombras dificultan '
            'la lectura de la escena. Los colores principales '
            'combinan bien, aunque el fondo está muy saturado.'
        ),
        'puntuaciones': [3.5, 2, 3.5],
        'referencia': [
            'mixta', 'desfavorable', 'mixta'
        ],
        'discrepancias': []
    },

    # CASOS CON DISCREPANCIAS INTENCIONALES

    {
        'id': 'resena011',
        'contenido': (
            'No cambiaría nada de la composición. '
            'La iluminación es bastante plana y elimina '
            'la sensación de volumen. Los tonos utilizados '
            'son normales para una escena nocturna.'
        ),
        'puntuaciones': [2, 2, 3],
        'referencia': [
            'favorable', 'desfavorable', 'neutra'
        ],
        'discrepancias': ['Composición']
    },

    {
        'id': 'resena012',
        'contenido': (
            'La falta de jerarquía visual perjudica '
            'la comprensión de la obra. Los reflejos '
            'están muy bien logrados, pero la fuente '
            'principal de luz resulta incoherente. '
            'El contraste cromático es excelente.'
        ),
        'puntuaciones': [4.5, 3.5, 5],
        'referencia': [
            'desfavorable', 'mixta', 'favorable'
        ],
        'discrepancias': ['Composición']
    },

    {
        'id': 'resena013',
        'contenido': (
            'El encuadre es bastante típico, nada especial. '
            'Me gusta mucho cómo la luz define las figuras. '
            'Los tonos cálidos funcionan bien, pero algunos '
            'colores secundarios rompen la armonía.'
        ),
        'puntuaciones': [3, 1.5, 3.5],
        'referencia': [
            'neutra', 'favorable', 'mixta'
        ],
        'discrepancias': ['Iluminación']
    },

    {
        'id': 'resena014',
        'contenido': (
            'La simetría aporta orden, aunque vuelve '
            'la escena demasiado rígida. La iluminación '
            'no tiene características particulares. '
            'Los colores se ven apagados y sin vida.'
        ),
        'puntuaciones': [3.5, 3, 5],
        'referencia': [
            'mixta', 'neutra', 'desfavorable'
        ],
        'discrepancias': ['Color']
    },

    {
        'id': 'resena015',
        'contenido': (
            'La composición está muy bien resuelta. '
            'La luz principal funciona perfectamente, '
            'aunque corregiría las sombras del fondo. '
            'La combinación cromática resulta confusa '
            'y perjudica la lectura de la imagen.'
        ),
        'puntuaciones': [1.5, 4, 2],
        'referencia': [
            'favorable', 'mixta', 'desfavorable'
        ],
        'discrepancias': ['Composición']
    }

]


# ==========================================
# CARGA DEL MODELO
# ==========================================

print('\n--- CARGANDO MODELO ---\n')

inicio_carga = perf_counter()

clasificador = pipeline(
    'zero-shot-classification',
    model=MODELO,
    device=-1
)

tiempo_carga = perf_counter() - inicio_carga


# ==========================================
# ANÁLISIS DE POLARIDAD
# ==========================================

def analizar_polaridad(
    contenido,
    aspecto,
    puntuacion=None
):

    texto_entrada = contenido

    # Si existe puntuación, se incorpora
    # como información contextual.

    if puntuacion is not None:

        texto_entrada = (
            f'Reseña: {contenido}\n'
            f'Puntuación del evaluador para el aspecto '
            f'{aspecto}: {puntuacion} de 5 estrellas.'
        )

    etiquetas = [

        f'una valoración favorable del aspecto {aspecto}',

        f'una valoración desfavorable del aspecto {aspecto}',

        f'una valoración neutra del aspecto {aspecto}',

        f'una valoración mixta del aspecto {aspecto}, '
        'con observaciones positivas y negativas'

    ]

    resultado = clasificador(
        texto_entrada,
        candidate_labels=etiquetas,
        hypothesis_template='El texto expresa {}.',
        multi_label=False
    )

    equivalencias = dict(
        zip(etiquetas, POLARIDADES)
    )

    distribucion = {

        equivalencias[etiqueta]: float(puntuacion_modelo)

        for etiqueta, puntuacion_modelo in zip(
            resultado['labels'],
            resultado['scores']
        )

    }

    return {

        'polaridad': equivalencias[
            resultado['labels'][0]
        ],

        'puntuacionModelo': float(
            resultado['scores'][0]
        ),

        'distribucion': distribucion

    }


# ==========================================
# EVALUACIÓN DE RESULTADOS
# ==========================================

def evaluar_resultados(valoraciones):

    if not valoraciones:

        return {
            'totalEvaluaciones': 0,
            'aciertos': 0,
            'exactitud': None,
            'f1Macro': None
        }

    referencias = [

        valoracion['polaridadReferencia']

        for valoracion in valoraciones

    ]

    predicciones = [

        valoracion['polaridadDetectada']

        for valoracion in valoraciones

    ]

    return {

        'totalEvaluaciones': len(valoraciones),

        'aciertos': sum(

            referencia == prediccion

            for referencia, prediccion in zip(
                referencias,
                predicciones
            )

        ),

        'exactitud': float(
            accuracy_score(
                referencias,
                predicciones
            )
        ),

        'f1Macro': float(
            f1_score(
                referencias,
                predicciones,
                labels=POLARIDADES,
                average='macro',
                zero_division=0
            )
        ),

        'reporteClasificacion': classification_report(
            referencias,
            predicciones,
            labels=POLARIDADES,
            output_dict=True,
            zero_division=0
        ),

        'matrizConfusion': confusion_matrix(
            referencias,
            predicciones,
            labels=POLARIDADES
        ).tolist(),

        'ordenPolaridades': POLARIDADES

    }


# ==========================================
# EJECUTAR CONDICIÓN EXPERIMENTAL
# ==========================================

def ejecutar_prueba(nombre, usar_estrellas):

    print(f'\n--- INICIANDO {nombre} ---\n')

    inicio = perf_counter()

    resultados = []

    todas_valoraciones = []

    for resena in resenas:

        print(
            f"{nombre}: analizando {resena['id']}..."
        )

        valoraciones = []

        for indice, aspecto in enumerate(ASPECTOS):

            puntuacion = resena['puntuaciones'][indice]

            referencia = resena['referencia'][indice]

            # CONDICIÓN A:
            # Texto + aspecto.
            #
            # CONDICIÓN B:
            # Texto + aspecto + estrellas.

            analisis = analizar_polaridad(
                contenido=resena['contenido'],
                aspecto=aspecto,
                puntuacion=(
                    puntuacion
                    if usar_estrellas
                    else None
                )
            )

            prediccion = analisis['polaridad']

            valoracion = {

                'resenaId': resena['id'],

                'aspecto': aspecto,

                'puntuacionUsuario': puntuacion,

                'estrellasUtilizadas':
                    usar_estrellas,

                'discrepanciaIntencional':
                    aspecto in resena['discrepancias'],

                'polaridadReferencia':
                    referencia,

                'polaridadDetectada':
                    prediccion,

                'puntuacionModelo':
                    analisis['puntuacionModelo'],

                'distribucion':
                    analisis['distribucion'],

                'coincidencia':
                    referencia == prediccion

            }

            valoraciones.append(valoracion)

            todas_valoraciones.append(valoracion)

        resultados.append({

            'resenaId': resena['id'],

            'contenido': resena['contenido'],

            'valoraciones': valoraciones

        })

    tiempo_procesamiento = perf_counter() - inicio


    # EVALUACIÓN GENERAL

    evaluacion_general = evaluar_resultados(
        todas_valoraciones
    )


    # EVALUACIÓN POR ASPECTO

    evaluacion_aspectos = []

    for aspecto in ASPECTOS:

        valoraciones_aspecto = [

            valoracion

            for valoracion in todas_valoraciones

            if valoracion['aspecto'] == aspecto

        ]

        evaluacion_aspectos.append({

            'aspecto': aspecto,

            **evaluar_resultados(
                valoraciones_aspecto
            )

        })


    # EVALUACIÓN DE CASOS CON DISCREPANCIAS

    valoraciones_discrepantes = [

        valoracion

        for valoracion in todas_valoraciones

        if valoracion['discrepanciaIntencional']

    ]


    # EVALUACIÓN DE CASOS SIN DISCREPANCIAS

    valoraciones_coherentes = [

        valoracion

        for valoracion in todas_valoraciones

        if not valoracion['discrepanciaIntencional']

    ]


    return {

        'nombre': nombre,

        'estructura': 'integral',

        'utilizaEstrellas': usar_estrellas,

        'totalResenas': len(resenas),

        'tiempoProcesamientoSegundos': round(
            tiempo_procesamiento,
            4
        ),

        'evaluacionGeneral':
            evaluacion_general,

        'evaluacionPorAspecto':
            evaluacion_aspectos,

        'evaluacionConDiscrepancias':
            evaluar_resultados(
                valoraciones_discrepantes
            ),

        'evaluacionSinDiscrepancias':
            evaluar_resultados(
                valoraciones_coherentes
            ),

        'resenas': resultados

    }


# ==========================================
# COMPARACIÓN ENTRE CONDICIONES
# ==========================================

def comparar_pruebas(prueba_a, prueba_b):

    cambios = []

    mejoras = 0

    empeoramientos = 0

    aciertos_ambas = 0

    errores_ambas = 0

    sin_cambios = 0

    for resena_a, resena_b in zip(
        prueba_a['resenas'],
        prueba_b['resenas']
    ):

        for valoracion_a, valoracion_b in zip(
            resena_a['valoraciones'],
            resena_b['valoraciones']
        ):

            prediccion_a = (
                valoracion_a['polaridadDetectada']
            )

            prediccion_b = (
                valoracion_b['polaridadDetectada']
            )

            correcta_a = valoracion_a['coincidencia']

            correcta_b = valoracion_b['coincidencia']

            if correcta_a and correcta_b:

                aciertos_ambas += 1

            elif not correcta_a and not correcta_b:

                errores_ambas += 1

            elif not correcta_a and correcta_b:

                mejoras += 1

            elif correcta_a and not correcta_b:

                empeoramientos += 1


            if prediccion_a == prediccion_b:

                sin_cambios += 1

            else:

                cambios.append({

                    'resenaId':
                        valoracion_a['resenaId'],

                    'aspecto':
                        valoracion_a['aspecto'],

                    'puntuacionUsuario':
                        valoracion_a['puntuacionUsuario'],

                    'discrepanciaIntencional':
                        valoracion_a['discrepanciaIntencional'],

                    'polaridadReferencia':
                        valoracion_a['polaridadReferencia'],

                    'prediccionSinEstrellas':
                        prediccion_a,

                    'prediccionConEstrellas':
                        prediccion_b,

                    'correctaSinEstrellas':
                        correcta_a,

                    'correctaConEstrellas':
                        correcta_b

                })


    exactitud_a = (
        prueba_a['evaluacionGeneral']['exactitud']
    )

    exactitud_b = (
        prueba_b['evaluacionGeneral']['exactitud']
    )

    f1_a = (
        prueba_a['evaluacionGeneral']['f1Macro']
    )

    f1_b = (
        prueba_b['evaluacionGeneral']['f1Macro']
    )


    return {

        'exactitudSinEstrellas': exactitud_a,

        'exactitudConEstrellas': exactitud_b,

        'diferenciaExactitudPuntosPorcentuales': round(
            (exactitud_b - exactitud_a) * 100,
            4
        ),

        'f1MacroSinEstrellas': f1_a,

        'f1MacroConEstrellas': f1_b,

        'diferenciaF1Macro': round(
            f1_b - f1_a,
            4
        ),

        'aciertosEnAmbasPruebas':
            aciertos_ambas,

        'erroresEnAmbasPruebas':
            errores_ambas,

        'prediccionesCorregidasPorEstrellas':
            mejoras,

        'prediccionesPerjudicadasPorEstrellas':
            empeoramientos,

        'prediccionesSinCambios':
            sin_cambios,

        'prediccionesModificadas':
            len(cambios),

        'detalleCambios':
            cambios

    }


# ==========================================
# EJECUCIÓN PRINCIPAL
# ==========================================

def main():

    prueba_4a = ejecutar_prueba(
        nombre='4A - Integral sin estrellas',
        usar_estrellas=False
    )

    prueba_4b = ejecutar_prueba(
        nombre='4B - Integral con estrellas',
        usar_estrellas=True
    )

    comparacion = comparar_pruebas(
        prueba_4a,
        prueba_4b
    )

    resultado = {

        'estado': 'completado',

        'experimento':
            'Prueba 4 - Polaridad de reseñas integrales',

        'modelo': MODELO,

        'aspectos': ASPECTOS,

        'polaridades': POLARIDADES,

        'totalResenas': len(resenas),

        'totalOpinionesReferencia':
            len(resenas) * len(ASPECTOS),

        'totalPredicciones':
            len(resenas) * len(ASPECTOS) * 2,

        'totalDiscrepanciasIntencionales': sum(
            len(resena['discrepancias'])
            for resena in resenas
        ),

        'tiempoCargaModeloSegundos': round(
            tiempo_carga,
            4
        ),

        'prueba4A': prueba_4a,

        'prueba4B': prueba_4b,

        'comparacion': comparacion

    }


    # GUARDAR RESULTADOS

    with open(
        'resultado_prueba_4.json',
        'w',
        encoding='utf-8'
    ) as archivo:

        json.dump(
            resultado,
            archivo,
            indent=4,
            ensure_ascii=False
        )


    # MOSTRAR RESUMEN EN TERMINAL

    print('\n======================================')
    print('RESULTADOS DE LA PRUEBA 4')
    print('======================================')

    for prueba in [prueba_4a, prueba_4b]:

        evaluacion = prueba['evaluacionGeneral']

        discrepancias = (
            prueba['evaluacionConDiscrepancias']
        )

        coherentes = (
            prueba['evaluacionSinDiscrepancias']
        )

        print(f"\n{prueba['nombre']}")

        print(
            f"Exactitud: "
            f"{evaluacion['exactitud'] * 100:.2f}%"
        )

        print(
            f"F1 Macro: "
            f"{evaluacion['f1Macro']:.4f}"
        )

        print(
            f"Aciertos: "
            f"{evaluacion['aciertos']}/"
            f"{evaluacion['totalEvaluaciones']}"
        )

        print(
            f"Exactitud sin discrepancias: "
            f"{coherentes['exactitud'] * 100:.2f}%"
        )

        print(
            f"Exactitud con discrepancias: "
            f"{discrepancias['exactitud'] * 100:.2f}%"
        )

        print(
            f"Tiempo de procesamiento: "
            f"{prueba['tiempoProcesamientoSegundos']} s"
        )


    print('\n--- COMPARACIÓN ---')

    print(
        f"Diferencia de exactitud: "
        f"{comparacion['diferenciaExactitudPuntosPorcentuales']}"
        f" puntos porcentuales"
    )

    print(
        f"Predicciones corregidas por estrellas: "
        f"{comparacion['prediccionesCorregidasPorEstrellas']}"
    )

    print(
        f"Predicciones perjudicadas por estrellas: "
        f"{comparacion['prediccionesPerjudicadasPorEstrellas']}"
    )

    print(
        f"Predicciones modificadas: "
        f"{comparacion['prediccionesModificadas']}"
    )

    print(
        f"Predicciones sin cambios: "
        f"{comparacion['prediccionesSinCambios']}"
    )

    print('\n--- PRUEBA FINALIZADA ---')

    print(
        'Resultados guardados en resultado_prueba_4.json'
    )


if __name__ == '__main__':

    main()