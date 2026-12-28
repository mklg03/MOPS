import json
from pathlib import Path
from time import perf_counter
from collections import defaultdict
from itertools import combinations
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sentence_transformers import SentenceTransformer
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.manifold import TSNE

MODELO = 'paraphrase-multilingual-MiniLM-L12-v2'
SEMILLA = 42
SALIDA = Path(__file__).resolve().parent / 'resultados_prueba_7'

# Corpus simulado: una ilustracion digital de una ciudad bajo la lluvia.
def resena(numero, contenido, **valoraciones):
    return {'id': f'R{numero:02d}', 'contenido': contenido,
            'valoraciones': [{'aspecto': a, 'puntuacion': p}
                             for a, p in valoraciones.items()]}

CORPUS = [
    resena(1, 'La distribución de los elementos funciona bastante bien, pero las sombras ocultan detalles importantes.', Composición=4.5, Iluminación=2),
    resena(2, 'La combinación de colores es excelente, aunque el acabado de algunas figuras podría mejorar.', Color=5, Técnica=3.5),
    resena(3, 'Las sombras son demasiado densas y cuesta distinguir las figuras del fondo.', Iluminación=2),
    resena(4, 'Las sombras están muy bien resueltas y permiten distinguir las figuras del fondo.', Iluminación=5),
    resena(5, 'Los reflejos del pavimento y los tonos azules transmiten muy bien la sensación de lluvia.', Color=4.5, Narrativa=4),
    resena(6, 'Me gusta el contraste entre los azules de la calle y las luces cálidas de los edificios.', Color=4.5),
    resena(7, 'El personaje queda perdido entre tantos anuncios. Reduciría los elementos del fondo para dirigir mejor la mirada.', Composición=2, Encuadre=2.5),
    resena(8, 'La perspectiva de la calle es convincente, aunque las ventanas del edificio izquierdo parecen desalineadas.', Perspectiva=3.5, Técnica=3),
    resena(9, 'Esta brutal la lluvia, pero el fondo esta demasiado oscuro y casi no se ve el personaje.', Iluminación=2.5, Impacto_emocional=4.5),
    resena(10, 'La escena transmite soledad sin necesidad de explicar nada. El personaje pequeño frente a los edificios funciona muy bien.', Narrativa=5, Impacto_emocional=5, Composición=4),
    resena(11, 'Los colores se ven apagados y el contraste cromático no me convence.', Color=2),
    resena(12, 'El acabado de los reflejos es irregular. Algunas superficies parecen mojadas y otras no, a pesar de estar expuestas a la misma lluvia.', Técnica=2.5),
    resena(13, 'El encuadre es correcto, aunque no encuentro nada especialmente novedoso en la propuesta.', Encuadre=3, Creatividad=3),
    resena(14, 'La luz de los escaparates crea profundidad y separa muy bien los planos de la escena.', Iluminación=4.5, Perspectiva=4),
    resena(15, 'La paleta funciona, pero hay demasiados focos de atención. Mantendría los tonos fríos y simplificaría los carteles para que el personaje tenga más protagonismo.', Color=4, Composición=2.5, Narrativa=3.5),
]
for r in CORPUS:
    for v in r['valoraciones']:
        v['aspecto'] = v['aspecto'].replace('_', ' ')

CASOS = [
    ('01_sin_resenas', []),
    ('02_primera_resena', [CORPUS[0]]),
    ('03_aspectos_distintos', CORPUS[:2]),
    ('04_aspecto_compartido', [CORPUS[0], CORPUS[2]]),
    ('05_opiniones_similares', [CORPUS[4], CORPUS[5]]),
    ('06_opiniones_contradictorias', [CORPUS[2], CORPUS[3]]),
    ('07_tres_resenas', CORPUS[:3]),
    ('08_cinco_resenas', CORPUS[:5]),
    ('09_diez_resenas', CORPUS[:10]),
    ('10_corpus_completo', CORPUS),
    ('11_textos_identicos', [resena(21+i, CORPUS[2]['contenido'], Iluminación=p) for i,p in enumerate([2, 3, 5])]),
]


def estadisticas(resenas):
    datos = defaultdict(list)
    for r in resenas:
        for v in r['valoraciones']:
            datos[v['aspecto']].append(float(v['puntuacion']))
    return [{'aspecto': a, 'cantidad': len(p), 'promedio': float(np.mean(p)),
             'mediana': float(np.median(p)), 'minimo': min(p), 'maximo': max(p),
             'desviacionEstandar': float(np.std(p)) if len(p)>1 else None,
             'distribucion': [{'puntuacion': i/2, 'cantidad': p.count(i/2)} for i in range(2,11)]}
            for a,p in sorted(datos.items())]


def analizar(modelo, resenas):
    inicio = perf_counter()
    n = len(resenas)
    resultado = {'totalResenas': n, 'totalValoraciones': sum(len(r['valoraciones']) for r in resenas),
                 'estadisticasPorAspecto': estadisticas(resenas), 'pares': [], 'grupos': [],
                 'evaluacionesK': [], 'puntos': [], 'silueta': None, 'perplejidad': None,
                 'similitudPromedio': None, 'matrizSimilitudes': [], 'estadoSemantico': 'sin_datos'}
    if n:
        emb = modelo.encode([r['contenido'] for r in resenas], convert_to_numpy=True, normalize_embeddings=True, show_progress_bar=False)
        matriz = np.clip(cosine_similarity(emb), -1, 1)
        resultado['matrizSimilitudes'] = matriz.tolist()
        resultado['estadoSemantico'] = 'resena_individual' if n == 1 else 'comparacion_por_pares'
        for i,j in combinations(range(n),2):
            a = {v['aspecto']:v['puntuacion'] for v in resenas[i]['valoraciones']}
            b = {v['aspecto']:v['puntuacion'] for v in resenas[j]['valoraciones']}
            comunes = sorted(a.keys() & b.keys())
            resultado['pares'].append({'resenaA':resenas[i]['id'], 'resenaB':resenas[j]['id'],
                'similitudCoseno':float(matriz[i,j]), 'aspectosCompartidos':comunes,
                'diferenciasPuntuacion':[{'aspecto':k,'diferenciaAbsoluta':abs(a[k]-b[k])} for k in comunes]})
        if n>=2:
            resultado['similitudPromedio'] = float(np.mean(matriz[np.triu_indices(n,1)]))
        etiquetas = None
        coords = None
        unicos = len(np.unique(np.round(emb,6),axis=0))
        if n>=3 and unicos>=2:
            mejor = -np.inf
            for k in range(2,min(10,n-1,unicos)+1):
                km = KMeans(n_clusters=k,n_init=10,random_state=SEMILLA)
                pred = km.fit_predict(emb)
                if not 2<=len(np.unique(pred))<n:
                    continue
                s = float(silhouette_score(emb,pred))
                resultado['evaluacionesK'].append({'k':k,'silueta':s})
                if s>mejor:
                    mejor, etiquetas = s,pred
            if etiquetas is not None:
                resultado['silueta'] = float(mejor)
                resultado['estadoSemantico'] = 'agrupacion_exploratoria'
                for g in sorted(np.unique(etiquetas)):
                    integrantes = [r for i,r in enumerate(resenas) if etiquetas[i]==g]
                    resultado['grupos'].append({'id':int(g)+1,'cantidad':len(integrantes),
                        'grupoUnitario':len(integrantes)==1,'resenasIds':[r['id'] for r in integrantes],
                        'estadisticasPorAspecto':estadisticas(integrantes)})
            perplejidad = min(30,max(2,n//3),n-1)
            coords = TSNE(n_components=2,perplexity=perplejidad,max_iter=1000,init='random',learning_rate='auto',random_state=SEMILLA).fit_transform(emb)
            resultado['perplejidad'] = perplejidad
        elif n>=3:
            resultado['estadoSemantico'] = 'sin_variacion_semantica'
        for i,r in enumerate(resenas):
            resultado['puntos'].append({**r,'grupo':int(etiquetas[i])+1 if etiquetas is not None else None,
                'x':float(coords[i,0]) if coords is not None else None,
                'y':float(coords[i,1]) if coords is not None else None})
    resultado['tiempoProcesamientoSegundos'] = round(perf_counter()-inicio,4)
    return resultado


def graficar(nombre,r):
    datos = r['estadisticasPorAspecto']
    if datos:
        fig,ax = plt.subplots(figsize=(9, max(3,len(datos)*.55)))
        barras = ax.barh([d['aspecto'] for d in datos],[d['promedio'] for d in datos])
        ax.bar_label(barras,labels=[f"{d['promedio']:.2f} (n={d['cantidad']})" for d in datos],padding=4)
        ax.set_xlim(0,6.3); ax.set_xticks(range(6)); ax.set_xlabel('Puntuación sobre 5')
        ax.set_title(f'{nombre}: valoraciones disponibles')
        fig.tight_layout(); fig.savefig(SALIDA/f'{nombre}_valoraciones.png',dpi=150); plt.close(fig)
    if r['totalResenas']>=2:
        fig,ax=plt.subplots(figsize=(7,6))
        im=ax.imshow(r['matrizSimilitudes'],vmin=-1,vmax=1,cmap='coolwarm')
        ids=[p['id'] for p in r['puntos']]
        ax.set_xticks(range(len(ids)),ids,rotation=90); ax.set_yticks(range(len(ids)),ids)
        fig.colorbar(im,ax=ax,label='Similitud coseno'); ax.set_title(nombre)
        fig.tight_layout(); fig.savefig(SALIDA/f'{nombre}_similitudes.png',dpi=150); plt.close(fig)
    if r['puntos'] and r['puntos'][0]['x'] is not None:
        fig,ax=plt.subplots(figsize=(8,6))
        for g in sorted({p['grupo'] or 0 for p in r['puntos']}):
            pts=[p for p in r['puntos'] if (p['grupo'] or 0)==g]
            ax.scatter([p['x'] for p in pts],[p['y'] for p in pts],label=f'Grupo {g}' if g else 'Sin grupo')
            for p in pts: ax.annotate(p['id'],(p['x'],p['y']),xytext=(4,4),textcoords='offset points')
        ax.legend(); ax.set_title(f'{nombre}: mapa exploratorio t-SNE')
        fig.tight_layout(); fig.savefig(SALIDA/f'{nombre}_mapa.png',dpi=150); plt.close(fig)


def validar(nombre,r,resenas):
    assert r['totalResenas']==len(resenas)
    assert sum(d['cantidad'] for d in r['estadisticasPorAspecto'])==r['totalValoraciones']
    for d in r['estadisticasPorAspecto']:
        reales=[v['puntuacion'] for x in resenas for v in x['valoraciones'] if v['aspecto']==d['aspecto']]
        assert d['cantidad']==len(reales) and np.isclose(d['promedio'],np.mean(reales))
        assert 1<=d['minimo']<=d['maximo']<=5
        assert sum(x['cantidad'] for x in d['distribucion'])==len(reales)
    if len(resenas)<3:
        assert r['silueta'] is None and not r['grupos']
    if nombre=='03_aspectos_distintos':
        assert len(r['estadisticasPorAspecto'])==4 and not r['pares'][0]['aspectosCompartidos']
    if nombre=='04_aspecto_compartido':
        assert r['pares'][0]['aspectosCompartidos']==['Iluminación']
    if nombre=='06_opiniones_contradictorias':
        assert r['pares'][0]['diferenciasPuntuacion'][0]['diferenciaAbsoluta']==3
    if nombre=='11_textos_identicos':
        assert not r['grupos'] and r['estadoSemantico']=='sin_variacion_semantica'
    json.dumps(r,allow_nan=False)


def main():
    SALIDA.mkdir(exist_ok=True)
    print('Cargando modelo...')
    modelo=SentenceTransformer(MODELO,device='cpu')
    resultados=[]
    for nombre,resenas in CASOS:
        print('\n---',nombre,'---')
        r=analizar(modelo,resenas)
        validar(nombre,r,resenas)
        graficar(nombre,r)
        resultados.append({'caso':nombre,'validaciones':'correctas',**r})
        print('Reseñas:',r['totalResenas'],'| Valoraciones:',r['totalValoraciones'])
        print('Estado semántico:',r['estadoSemantico'],'| Silueta:',r['silueta'])
        for d in r['estadisticasPorAspecto']:
            print(f"  {d['aspecto']}: {d['promedio']:.2f}/5 (n={d['cantidad']})")
        if r['totalResenas']==2: print('Comparación:',r['pares'][0])
        print('Validaciones correctas')
    ruta=SALIDA/'resultado_prueba_7.json'
    ruta.write_text(json.dumps({'modelo':MODELO,'corpus':'simulado','casos':resultados},ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
    print('\nResultados guardados en:',ruta)

if __name__=='__main__':
    main()
