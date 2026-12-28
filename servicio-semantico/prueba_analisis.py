import json

from analisis import analizar_resenas


resenas = [

    {
        'id': 'resena001',
        'contenido': (
            'La distribución de los elementos visuales '
            'genera una composición equilibrada y dirige '
            'la mirada hacia el sujeto principal.'
        )
    },

    {
        'id': 'resena002',
        'contenido': (
            'El encuadre resulta demasiado cerrado y limita '
            'la percepción del espacio. Recomendaría dejar '
            'más aire alrededor del elemento central.'
        )
    },

    {
        'id': 'resena003',
        'contenido': (
            'La ubicación de los elementos dentro de la '
            'imagen permite establecer una jerarquía visual '
            'clara y una distribución armoniosa.'
        )
    },

    {
        'id': 'resena004',
        'contenido': (
            'La composición presenta demasiado peso visual '
            'en el lado derecho. Sería conveniente redistribuir '
            'los elementos para conseguir mayor equilibrio.'
        )
    },

    {
        'id': 'resena005',
        'contenido': (
            'El uso de la regla de los tercios favorece '
            'el recorrido visual y permite destacar '
            'adecuadamente el punto de interés.'
        )
    },

    {
        'id': 'resena006',
        'contenido': (
            'La iluminación natural proporciona profundidad '
            'a la escena y permite apreciar las texturas '
            'sin generar sombras excesivamente intensas.'
        )
    },

    {
        'id': 'resena007',
        'contenido': (
            'Las sombras son demasiado pronunciadas y '
            'ocultan detalles importantes. Una fuente '
            'de luz secundaria mejoraría la visibilidad.'
        )
    },

    {
        'id': 'resena008',
        'contenido': (
            'La dirección de la luz favorece el volumen '
            'de los objetos y genera una transición '
            'agradable entre luces y sombras.'
        )
    },

    {
        'id': 'resena009',
        'contenido': (
            'Algunas zonas presentan una exposición excesiva '
            'que provoca pérdida de detalles en las áreas '
            'más iluminadas de la imagen.'
        )
    },

    {
        'id': 'resena010',
        'contenido': (
            'El contraste entre las zonas iluminadas y '
            'las sombras aporta dramatismo y profundidad '
            'a la representación visual.'
        )
    },

    {
        'id': 'resena011',
        'contenido': (
            'La paleta cromática presenta una combinación '
            'armoniosa de tonos cálidos que transmite '
            'una sensación de tranquilidad.'
        )
    },

    {
        'id': 'resena012',
        'contenido': (
            'La saturación de los colores resulta excesiva '
            'en determinadas zonas. Reducir su intensidad '
            'permitiría conseguir una apariencia más natural.'
        )
    },

    {
        'id': 'resena013',
        'contenido': (
            'El contraste entre colores complementarios '
            'genera interés visual y permite diferenciar '
            'claramente los elementos de la obra.'
        )
    },

    {
        'id': 'resena014',
        'contenido': (
            'La temperatura cromática mantiene una coherencia '
            'adecuada y contribuye a transmitir la atmósfera '
            'emocional de la imagen.'
        )
    },

    {
        'id': 'resena015',
        'contenido': (
            'Los tonos del fondo compiten con los colores '
            'del sujeto principal. Una paleta más reducida '
            'favorecería la armonía cromática.'
        )
    }

]


print('\n--- INICIANDO ANÁLISIS SEMÁNTICO ---\n')

resultado = analizar_resenas(resenas)

print(
    json.dumps(
        resultado,
        indent=4,
        ensure_ascii=False
    )
)


# Guardar los resultados para su inspección

with open(
    'resultado_prueba.json',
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
print('Resultados guardados en resultado_prueba.json')