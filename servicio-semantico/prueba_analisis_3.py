import json
from time import perf_counter

from analisis import analizar_resenas
from sklearn.metrics import adjusted_rand_score


resenas = [

    {
        'id': 'resena001',
        'contenido': (
            'Me gusta bastante como llevas la mirada '
            'por toda la calle hasta el fondo. Aunque '
            'siento que el personaje de la izquierda '
            'esta demasiado pegado al borde.'
        )
    },

    {
        'id': 'resena002',
        'contenido': (
            'Hay demasiadas cosas pasando al mismo '
            'tiempo. No se muy bien donde mirar primero.'
        )
    },

    {
        'id': 'resena003',
        'contenido': (
            'La escena tiene una profundidad bastante '
            'convincente. Los edificios del fondo se '
            'perciben lejanos gracias a sus proporciones '
            'y a la disminución de detalles. Sin embargo, '
            'algunos reflejos del suelo distraen del '
            'punto de interés principal.'
        )
    },

    {
        'id': 'resena004',
        'contenido': (
            'Esta brutal, pero yo moveria un poquito '
            'el personaje hacia el centro. Siento '
            'que todo el peso de la imagen se va '
            'hacia un solo lado.'
        )
    },

    {
        'id': 'resena005',
        'contenido': (
            'La calle parece inclinarse de una forma '
            'extraña. No sé si es intencional, pero '
            'las ventanas y las líneas de los edificios '
            'no parecen seguir la misma dirección. '
            'Eso me saca un poco de la escena.'
        )
    },

    {
        'id': 'resena006',
        'contenido': (
            'Los reflejos azules y rosados sobre el '
            'pavimento quedaron demasiado buenos. '
            'Le dan mucha vida a la ciudad sin que '
            'deje de sentirse como una noche lluviosa.'
        )
    },

    {
        'id': 'resena007',
        'contenido': (
            'Esta demasiado oscuro, casi no logro '
            'distinguir la ropa del personaje principal.'
        )
    },

    {
        'id': 'resena008',
        'contenido': (
            'Me parece acertado el contraste entre '
            'la calidez de los escaparates y los tonos '
            'fríos del ambiente exterior. Esa diferencia '
            'también transmite una sensación de aislamiento '
            'que resulta muy interesante.'
        )
    },

    {
        'id': 'resena009',
        'contenido': (
            'No soy muy fan de tanto neon. Siento que '
            'los colores compiten entre ellos y al final '
            'ninguno destaca realmente. Bajaria un poco '
            'la intensidad de los anuncios.'
        )
    },

    {
        'id': 'resena010',
        'contenido': (
            'La luz esta bien trabajada pero hay algo '
            'raro en las sombras. Algunas parecen venir '
            'de una dirección distinta a la de los '
            'faroles. Revisaria eso porque afecta '
            'la credibilidad de la escena.'
        )
    },

    {
        'id': 'resena011',
        'contenido': (
            'No se explicar bien por que, pero esta '
            'imagen me recuerda a cuando regresaba '
            'solo a casa despues de clases. Tiene '
            'algo melancolico que me gusta mucho.'
        )
    },

    {
        'id': 'resena012',
        'contenido': (
            'Siento que hay una historia detrás del '
            'personaje. Parece estar esperando a alguien '
            'que nunca va a llegar. La cantidad de espacio '
            'vacío alrededor de él refuerza esa impresión.'
        )
    },

    {
        'id': 'resena013',
        'contenido': (
            'Visualmente esta muy bien hecha, pero '
            'no me transmite demasiado. Es bonita '
            'y ya, no siento ninguna conexion con '
            'lo que esta pasando.'
        )
    },

    {
        'id': 'resena014',
        'contenido': (
            'La escena me genera tranquilidad y al mismo '
            'tiempo una especie de ansiedad. Es curioso '
            'porque los tonos fríos y la lluvia me relajan, '
            'pero la ausencia de personas me hace sentir '
            'que algo no está del todo bien.'
        )
    },

    {
        'id': 'resena015',
        'contenido': (
            'Ufff parece el final de una pelicula. '
            'Me deja pensando en que le paso al personaje '
            'antes de llegar ahi y hacia donde se dirige. '
            'Me gustaria ver otra ilustracion que continue '
            'esa historia.'
        )
    }

]


# Clasificación temática predominante de referencia.
# Estas etiquetas NO se entregan al algoritmo.

temas_referencia = [

    'Composición y perspectiva',
    'Color e iluminación',
    'Impacto emocional y narrativa'

]


etiquetas_referencia = [

    0, 0, 0, 0, 0,

    1, 1, 1, 1, 1,

    2, 2, 2, 2, 2

]


print('\n--- INICIANDO TERCERA PRUEBA SEMÁNTICA ---\n')


# Medición del tiempo de procesamiento

tiempo_inicio = perf_counter()

resultado = analizar_resenas(resenas)

tiempo_fin = perf_counter()


resultado['tiempoProcesamientoSegundos'] = round(
    tiempo_fin - tiempo_inicio,
    4
)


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

        'temasReferencia': temas_referencia,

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


# Guardar los resultados

with open(
    'resultado_prueba_3.json',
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
print('Resultados guardados en resultado_prueba_3.json')