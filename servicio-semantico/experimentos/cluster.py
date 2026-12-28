# =======================================================
# INSTALACIONES NECESARIAS:
# pip install sentence-transformers torch scikit-learn matplotlib numpy
# =======================================================

from sentence_transformers import SentenceTransformer
from sklearn.manifold import TSNE
from sklearn.cluster import KMeans
import matplotlib.pyplot as plt
import numpy as np

# --- CONFIGURACIÓN DEL MODELO Y DATOS ---
MODELO_NOMBRE = 'all-MiniLM-L6-v2' 
NUM_CLUSTERS = 3  # Queremos 3 grupos muy claros

# 15 frases con vocabulario especializado y distinto
frases_cluster_limpio = [
    # Tema A: Ciencia y Tecnología
    "El algoritmo de búsqueda necesita ser optimizado.",
    "Python es un lenguaje de programación muy popular.",
    "La computación cuántica promete una gran velocidad.",
    "El código fuente fue revisado por el equipo de desarrollo.",
    "El software se actualiza automáticamente cada semana.",
    
    # Tema B: Biología y Naturaleza
    "La fotosíntesis convierte la luz en energía química.",
    "Las células eucariotas tienen un núcleo definido.",
    "El ADN contiene las instrucciones genéticas de la vida.",
    "La cadena alimenticia comienza con productores primarios.",
    "Los ecosistemas son complejos sistemas interconectados.",
    
    # Tema C: Emociones y Experiencias Abstractas
    "La felicidad es una meta abstracta y personal.",
    "La empatía mejora la comunicación interpersonal.",
    "Sentir esperanza es clave para la motivación.",
    "La tristeza es una emoción fundamental de la existencia.",
    "Las experiencias definen nuestra percepción del mundo."
]

frases2 = [
   # --- GRUPO A: INGENIERÍA INFORMÁTICA ---
    "El algoritmo de ordenamiento optimiza la memoria del sistema operativo.",
    "El código fuente desarrollado en Python compila sin errores sintácticos.",
    "La base de datos relacional almacena registros mediante llaves primarias.",
    "El software de infraestructura gestiona el despliegue de contenedores virtuales.",
    "La arquitectura de microservicios distribuye la carga en servidores en la nube.",

    # --- GRUPO B: BIOLOGÍA Y ECOREGIONES ---
    "La fotosíntesis celular transforma la radiación solar en glucosa orgánica.",
    "El ácido desoxirribonucleico almacena la información genética de los organismos.",
    "La cadena alimenticia transfiere energía entre productores y consumidores.",
    "Los ecosistemas boscosos regulan el ciclo hidrológico y el carbono.",
    "Las células eucariotas contienen orgánulos especializados dentro del citoplasma.",

    # --- GRUPO C: CONCEPTOS PSICOLÓGICOS ---
    "La empatía cognitiva facilita la comprensión del estado mental ajeno.",
    "La resiliencia psicológica permite la adaptación ante situaciones de trauma.",
    "La frustración emocional surge cuando un objetivo no es alcanzado.",
    "La motivación intrínseca impulsa la conducta sin recompensas externas.",
    "El bienestar subjetivo mide el grado de satisfacción de un individuo."
    
    # === ☣️ INYECCIÓN DE RUIDO: HOMÓNIMOS TRAMPA ===
    "La planta de energía nuclear requiere mantenimiento estricto en sus reactores.", # Planta = Tecnología/Industria
    "Esa planta de hojas verdes necesita riego constante y luz solar.",             # Planta = Botánica/Biología
    "El banco central decidió aumentar las tasas de interés este mes.",             # Banco = Finanzas (Tema nuevo)
    "Un gran banco de peces nadaba coordinadamente cerca del arrecife."
]

# --- PASO 1: Generar los Embeddings ---
print(f"1. Cargando el modelo: {MODELO_NOMBRE}...")
modelo = SentenceTransformer(MODELO_NOMBRE)

print("2. Generando vectores (Embeddings)...")
X_embeddings = modelo.encode(frases2)
print(f"   Shape de los embeddings: {X_embeddings.shape}")

# --- PASO 2: Clustering (K-Means) ---
print(f"3. Aplicando K-Means para encontrar {NUM_CLUSTERS} clusters...")
kmeans = KMeans(n_clusters=NUM_CLUSTERS, random_state=42, n_init=10)
labels = kmeans.fit_predict(X_embeddings) 
print(f"   Etiquetas de cluster asignadas: {labels}")

# --- PASO 3: Reducción de Dimensionalidad (t-SNE) ---
print("4. Aplicando t-SNE para reducir a 2D (usando perplexity=8)...")
# Usaremos perplexity=8 de tu último intento, ya que es un buen valor intermedio
tsne = TSNE(n_components=2, 
            random_state=42, 
            perplexity=5, 
            max_iter=250)
X_2D = tsne.fit_transform(X_embeddings)

# --- PASO 4: Visualización del Mapa Semántico ---
print("5. Generando el gráfico de dispersión (Scatter Plot)...")
plt.figure(figsize=(12, 10))
scatter = plt.scatter(
    X_2D[:, 0], 
    X_2D[:, 1], 
    c=labels,           
    cmap='viridis',     
    s=150,              
    alpha=0.7
)
plt.title(f'Mapa Semántico (t-SNE) con Vocabulario Distinto ({NUM_CLUSTERS} Clusters)')
plt.xlabel('Dimensión 1 de t-SNE')
plt.ylabel('Dimensión 2 de t-SNE')

# Añadir las frases como etiquetas
for i, frase in enumerate(frases2):
    plt.annotate(
        frase[:15] + '...', 
        (X_2D[i, 0], X_2D[i, 1]), 
        fontsize=9,
        alpha=0.8
    )

plt.legend(*scatter.legend_elements(), title="Cluster ID")
plt.grid(True)
plt.show()

print("\n--- Proceso Finalizado. ¡Revisa el nuevo gráfico! ---")