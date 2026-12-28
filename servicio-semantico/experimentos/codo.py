from sentence_transformers import SentenceTransformer
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
import matplotlib.pyplot as plt

# Usamos la misma lista de 15 frases controladas
frases2 = [
    "El algoritmo de ordenamiento optimiza la memoria del sistema operativo.",
    "El código fuente desarrollado en Python compila sin errores sintácticos.",
    "La base de datos relacional almacena registros mediante llaves primarias.",
    "El software de infraestructura gestiona el despliegue de contenedores virtuales.",
    "La arquitectura de microservicios distribuye la carga en servidores en la nube.",
    "La fotosíntesis celular transforma la radiación solar en glucosa orgánica.",
    "El ácido desoxirribonucleico almacena la información genética de los organismos.",
    "La cadena alimenticia transfiere energía entre productores y consumidores.",
    "Los ecosistemas boscosos regulan el ciclo hidrológico y el carbono.",
    "Las células eucariotas contienen orgánulos especializados dentro del citoplasma.",
    "La empatía cognitiva facilita la comprensión del estado mental ajeno.",
    "La resiliencia psicológica permite la adaptación ante situaciones de trauma.",
    "La frustración emocional surge cuando un objetivo no es alcanzado.",
    "La motivación intrínseca impulsa la conducta sin recompensas externas.",
    "El bienestar subjetivo mide el grado de satisfacción de un individuo."
]

print("1. Generando embeddings...")
modelo = SentenceTransformer('all-MiniLM-L6-v2')
X_embeddings = modelo.encode(frases2)

siluetas = []
# Probamos desde K=2 hasta K=10 (Silueta requiere al menos 2 clusters)
rango_k = range(2, 11) 

print("2. Calculando Silhouette Score para cada K...")
for k in rango_k:
    kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = kmeans.fit_predict(X_embeddings)
    
    # Calculamos la métrica de silueta
    score = silhouette_score(X_embeddings, labels)
    siluetas.append(score)

# 3. Graficar el resultado
plt.figure(figsize=(8, 5))
plt.plot(rango_k, siluetas, marker='s', linestyle='-', color='g')
plt.title('Análisis de Silueta para Selección de K Óptimo')
plt.xlabel('Número de Clusters (K)')
plt.ylabel('Puntaje de Silueta (Silhouette Score)')
plt.xticks(rango_k)
plt.grid(True)
plt.show()