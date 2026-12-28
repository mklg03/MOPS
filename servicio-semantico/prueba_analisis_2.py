import json

from analisis import analizar_resenas
from sklearn.metrics import adjusted_rand_score


resenas = [

    {
        'id': 'resena001',
        'contenido': (
            'La disminución progresiva del tamaño de los '
            'objetos transmite una sensación convincente '
            'de distancia entre los distintos planos.'
        )
    },

    {
        'id': 'resena002',
        'contenido': (
            'Las líneas de la arquitectura no convergen '
            'hacia un mismo punto, lo que produce una '
            'representación espacial poco convincente.'
        )
    },

    {
        'id': 'resena003',
        'contenido': (
            'El punto de vista elevado permite comprender '
            'la distribución del escenario y apreciar '
            'la relación espacial entre los objetos.'
        )
    },

    {
        'id': 'resena004',
        'contenido': (
            'Los elementos del fondo parecen tener las '
            'mismas proporciones que los del primer plano, '
            'reduciendo la sensación de profundidad.'
        )
    },

    {
        'id': 'resena005',
        'contenido': (
            'La superposición de las figuras y el cambio '
            'gradual de sus dimensiones consiguen crear '
            'una ilusión tridimensional bastante natural.'
        )
    },

    {
        'id': 'resena006',
        'contenido': (
            'Los trazos presentan una ejecución precisa '
            'y uniforme que demuestra un buen dominio '
            'de los instrumentos utilizados.'
        )
    },

    {
        'id': 'resena007',
        'contenido': (
            'Algunos contornos muestran irregularidades '
            'que podrían corregirse mediante un mayor '
            'control del pulso durante la ejecución.'
        )
    },

    {
        'id': 'resena008',
        'contenido': (
            'La aplicación de capas sucesivas permite '
            'conseguir acabados detallados sin perder '
            'la definición de las formas originales.'
        )
    },

    {
        'id': 'resena009',
        'contenido': (
            'Las transiciones entre superficies presentan '
            'marcas abruptas que evidencian dificultades '
            'en el manejo y la aplicación del material.'
        )
    },

    {
        'id': 'resena010',
        'contenido': (
            'El tratamiento de las texturas refleja '
            'paciencia y habilidad, especialmente en '
            'la representación de superficies complejas.'
        )
    },

    {
        'id': 'resena011',
        'contenido': (
            'Al observar la escena experimenté una '
            'sensación de nostalgia que me recordó '
            'momentos importantes de mi infancia.'
        )
    },

    {
        'id': 'resena012',
        'contenido': (
            'La obra consigue transmitir una profunda '
            'inquietud, como si algo inesperado estuviera '
            'a punto de suceder frente al espectador.'
        )
    },

    {
        'id': 'resena013',
        'contenido': (
            'La imagen me produjo una sensación de calma '
            'y recogimiento que permaneció incluso '
            'después de dejar de observarla.'
        )
    },

    {
        'id': 'resena014',
        'contenido': (
            'Aunque la representación resulta atractiva, '
            'no consiguió despertar en mí ningún '
            'sentimiento particularmente significativo.'
        )
    },

    {
        'id': 'resena015',
        'contenido': (
            'La expresión de soledad presente en la escena '
            'genera empatía y permite establecer una '
            'conexión personal con lo representado.'
        )
    }

]


# Clasificación temática de referencia.
# No se entrega al algoritmo de agrupamiento.

etiquetas_referencia = [

    0, 0, 0, 0, 0,  # Perspectiva

    1, 1, 1, 1, 1,  # Técnica

    2, 2, 2, 2, 2   # Impacto emocional

]


print('\n--- INICIANDO SEGUNDA PRUEBA SEMÁNTICA ---\n')


resultado = analizar_resenas(resenas)


# Evaluación externa de las agrupaciones

if resultado['estado'] == 'completado':

    grupos_detectados = {

        punto['resenaId']: punto['grupo']

        for punto in resultado['puntos']

    }

    etiquetas_predichas = [

        grupos_detectados[resena['id']]

        for resena in resenas

    ]

    ari = adjusted_rand_score(
        etiquetas_referencia,
        etiquetas_predichas
    )

    resultado['evaluacionExperimental'] = {

        'temasReferencia': [
            'Perspectiva',
            'Técnica',
            'Impacto emocional'
        ],

        'cantidadTemasReferencia': 3,

        'etiquetasReferencia': etiquetas_referencia,

        'etiquetasPredichas': etiquetas_predichas,

        'adjustedRandIndex': float(ari)

    }


# Mostrar resultados

print(
    json.dumps(
        resultado,
        indent=4,
        ensure_ascii=False
    )
)


# Guardar los resultados sin sobrescribir la primera prueba

with open(
    'resultado_prueba_2.json',
    'w',
    encoding='utf-8'
) as archivo:

    json.dump(
        resultado,
        archivo,
        indent=4,
        ensure_ascii=False
    )


print('\n--- ANÁLISIS FINALIZADO ---')
print('Resultados guardados en resultado_prueba_2.json')