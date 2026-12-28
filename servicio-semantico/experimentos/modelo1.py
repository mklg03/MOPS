# 1. Instalar la librería (si aún no lo has hecho):
# pip install sentence-transformers torch

from sentence_transformers import SentenceTransformer
from scipy.spatial.distance import cosine
import numpy as np # Importar numpy para la función cosine

# --- Configuración ---
# El modelo mini 64 (MiniLM-L6-v2) es muy rápido y eficaz.
MODELO_NOMBRE = 'all-MiniLM-L6-v2' 

# Texto de prueba para el análisis semántico
frase_1 = "tu hermano es duro, pero me agrada"
frase_2 = "brrr anuel"
frase_3 = "eso fue triste"

# --- Paso 1: Cargar el Modelo ---
# Se descarga y carga el modelo pre-entrenado
print(f"Cargando el modelo: {MODELO_NOMBRE}...")
modelo = SentenceTransformer(MODELO_NOMBRE)
print("Modelo cargado.")

# --- Paso 2: Generar los Embeddings (Vectores) ---
# Se convierten las frases en vectores numéricos (embeddings)
# El modelo all-MiniLM-L6-v2 produce vectores de 384 dimensiones.
frases = [frase_1, frase_2, frase_3]
print("\nGenerando embeddings para las frases...")
# La función .encode() convierte las frases en vectores
embeddings = modelo.encode(frases)

embedding_1 = embeddings[0]
embedding_2 = embeddings[1]
embedding_3 = embeddings[2]

# 

print(f"Embedding 1 generado. Dimensión: {embedding_1.shape}") # Debería ser (384,)

# --- Paso 3: Calcular la Similitud Semántica ---
# La distancia del coseno se usa para medir qué tan cerca están los vectores.
# Un valor cerca de 0 indica alta similitud (vectores apuntan en misma dirección).
# Un valor cerca de 1 indica baja similitud (alta distancia).

# Calcular similitud entre Frase 1 y Frase 2 (deberían ser muy similares)
distancia_cercana = cosine(embedding_1, embedding_2)
similitud_cercana = 1 - distancia_cercana # 1 - distancia = similitud

# Calcular similitud entre Frase 1 y Frase 3 (deberían ser muy diferentes)
distancia_lejana = cosine(embedding_1, embedding_3)
similitud_lejana = 1 - distancia_lejana

# --- Paso 4: Mostrar Resultados ---
print("\n--- Resultados del Análisis Semántico ---")
print(f"Frase 1: '{frase_1}'")
print(f"Frase 2: '{frase_2}'")
print(f"Frase 3: '{frase_3}'")

print(f"\nSimilitud semántica (Frase 1 vs Frase 2): {similitud_cercana:.4f} (Alta, mismo significado)")
print(f"Similitud semántica (Frase 1 vs Frase 3): {similitud_lejana:.4f} (Baja, diferente significado)")