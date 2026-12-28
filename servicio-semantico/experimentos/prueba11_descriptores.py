import spacy
from time import perf_counter
from keybert import KeyBERT
from sentence_transformers import SentenceTransformer

MODELO = "paraphrase-multilingual-MiniLM-L12-v2"

nlp = spacy.load("es_core_news_sm")

modelo = SentenceTransformer(MODELO, device="cpu")
keybert = KeyBERT(model=modelo)

RESENAS = [
    (
        "La iluminación genera una atmósfera agradable y aporta "
        "profundidad a la escena. La combinación de colores resulta "
        "armoniosa y transmite una sensación de tranquilidad. "
        "Sin embargo, algunos elementos del fondo distraen la "
        "atención del sujeto principal. Recomendaría mejorar la "
        "distribución del espacio y reforzar el protagonismo "
        "del sujeto mediante el contraste."
    ),
    (
        "La distribución de los elementos visuales me parece "
        "equilibrada y permite identificar claramente el sujeto "
        "principal. Sin embargo, la iluminación es demasiado "
        "tenue en algunas zonas, dificultando la apreciación "
        "de ciertos detalles. Mejoraría el tratamiento de las "
        "sombras para conseguir una mayor claridad visual."
    ),
    (
        "La cantidad de elementos presentes en la escena genera "
        "una competencia visual que dificulta identificar el "
        "punto de interés principal. Un encuadre más selectivo "
        "y una distribución equilibrada del espacio permitirían "
        "dirigir mejor la mirada del espectador."
    ),
    (
        "Los reflejos del pavimento y los tonos azules transmiten "
        "muy bien la sensación de lluvia. El contraste entre "
        "las luces cálidas y los colores fríos aporta profundidad "
        "y riqueza visual a la composición."
    ),
    (
        "La expresión del personaje transmite tristeza y soledad. "
        "El espacio negativo refuerza el impacto emocional de "
        "la imagen, aunque algunos detalles anatómicos requieren "
        "mayor precisión técnica."
    )
]


def extraer_candidatos(texto):

    documento = nlp(texto)
    candidatos = set()

    for frase in documento.noun_chunks:

        tokens = list(frase)

        while tokens and tokens[0].pos_ in {
            "DET", "ADP", "PRON"
        }:
            tokens.pop(0)

        while tokens and tokens[-1].pos_ in {
            "DET", "ADP", "PRON", "CCONJ"
        }:
            tokens.pop()

        if not tokens:
            continue

        if len(tokens) > 6:
            continue

        if any(
            token.pos_ in {"VERB", "AUX"}
            for token in tokens
        ):
            continue

        if not any(
            token.pos_ in {"NOUN", "PROPN"}
            for token in tokens
        ):
            continue

        candidato = documento[
            tokens[0].i:tokens[-1].i + 1
        ].text.lower().strip()

        candidatos.add(candidato)

    return sorted(candidatos)


def extraer_original(texto):

    return keybert.extract_keywords(
        texto,
        keyphrase_ngram_range=(1, 4),
        stop_words=None,
        top_n=5
    )


def extraer_mejorado(texto, candidatos):

    if not candidatos:
        return []

    return keybert.extract_keywords(
        texto,
        candidates=candidatos,
        keyphrase_ngram_range=(1, 6),
        stop_words=None,
        use_mmr=True,
        diversity=0.5,
        top_n=5
    )


def mostrar_resultados(resultados):

    if not resultados:
        print("Sin descriptores disponibles.")
        return

    for posicion, (texto, relevancia) in enumerate(
        resultados, start=1
    ):
        print(
            f"{posicion}. {texto} "
            f"| Relevancia: {relevancia:.4f}"
        )


def ejecutar_prueba():

    for indice, resena in enumerate(RESENAS, start=1):

        print("\n" + "=" * 70)
        print(f"RESEÑA {indice}")
        print("=" * 70)

        print("\nContenido:")
        print(resena)

        inicio = perf_counter()

        originales = extraer_original(resena)

        tiempo_original = perf_counter() - inicio

        inicio = perf_counter()

        candidatos = extraer_candidatos(resena)

        mejorados = extraer_mejorado(
            resena,
            candidatos
        )

        tiempo_mejorado = perf_counter() - inicio

        print("\nCANDIDATOS LINGÜÍSTICOS:")

        for candidato in candidatos:
            print(f"- {candidato}")

        print("\nKEYBERT CON N-GRAMAS:")
        mostrar_resultados(originales)

        print("\nKEYBERT + SPACY:")
        mostrar_resultados(mejorados)

        print("\nETIQUETAS PRINCIPALES:")

        print(
            "Original:",
            originales[0][0] if originales else "N/D"
        )

        print(
            "Mejorada:",
            mejorados[0][0] if mejorados else "N/D"
        )

        print("\nRENDIMIENTO:")

        print(
            f"KeyBERT: {tiempo_original:.4f} segundos"
        )

        print(
            f"KeyBERT + spaCy: "
            f"{tiempo_mejorado:.4f} segundos"
        )

        print(
            f"Candidatos lingüísticos: {len(candidatos)}"
        )


if __name__ == "__main__":
    ejecutar_prueba()