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
SALIDA = Path(__file__).resolve().parent / 'resultados_prueba_8'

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


from keybert import KeyBERT
from sklearn.feature_extraction.text import CountVectorizer
from matplotlib.lines import Line2D

STOP = '''a al algo ante aqui aquí asi así aunque bajo bien cada casi como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta está estas este esto estos fue ha hay hasta la las le les lo los mas más me mi mientras muy nada ni no nos o otra otro para pero poco por porque que qué se sea ser si sí sin sobre son su sus tan tanto te tiene todo tras tu un una unas uno unos ya y e'''.split()
TOP_VECINOS = 3


def caracterizar(modelo, r):
    kw = KeyBERT(model=modelo)
    puntos = r['puntos']
    matriz = np.asarray(r['matrizSimilitudes'])
    emb = modelo.encode([p['contenido'] for p in puntos], normalize_embeddings=True, convert_to_numpy=True, show_progress_bar=False)
    for g in r['grupos']:
        indices = [i for i,p in enumerate(puntos) if p['grupo']==g['id']]
        textos = [puntos[i]['contenido'] for i in indices]
        centro = emb[indices].mean(axis=0, keepdims=True)
        afinidades = cosine_similarity(emb[indices], centro).ravel()
        representante = puntos[indices[int(np.argmax(afinidades))]]
        g['resenaRepresentativa'] = representante
        sub = matriz[np.ix_(indices,indices)]
        g['similitudInternaPromedio'] = float(sub[np.triu_indices(len(indices),1)].mean()) if len(indices)>1 else None
        g['etiquetasAspectos'] = sorted([
            {'aspecto':a['aspecto'],'cantidad':a['cantidad'], 'porcentajeResenas':100*a['cantidad']/len(indices),'promedio':a['promedio']}
            for a in g['estadisticasPorAspecto']], key=lambda a:(-a['cantidad'],a['aspecto']))
        # Separate sentences/reviews with punctuation. Candidates are literal phrases.
        documento = '. '.join(textos)
        vectorizador = CountVectorizer(ngram_range=(1,3),stop_words=STOP)
        try:
            # Rank actual contiguous phrases; avoid stopword removal joining distant words.
            candidatos = vectorizador.build_analyzer()(documento)
            import re
            candidatos = sorted({c for c in candidatos if re.search(r'(?<!\w)'+re.escape(c)+r'(?!\w)',documento.lower())})
            palabras = kw.extract_keywords(documento,candidates=candidatos,top_n=5,stop_words=None) if candidatos else []
        except ValueError:
            palabras = []
        g['descriptores'] = [{'expresion':str(t),'similitud':float(s)} for t,s in palabras]
        g['interpretacionHumana'] = None
        g['advertencia'] = 'Grupo unitario: no representa consenso colectivo.' if len(indices)==1 else 'Agrupacion exploratoria; interpretar leyendo las reseñas.'
    r['relacionesPorResena'] = []
    for i,p in enumerate(puntos):
        vecinos = sorted((j for j in range(len(puntos)) if j!=i),key=lambda j:(-matriz[i,j],puntos[j]['id']))
        a = {v['aspecto']:v['puntuacion'] for v in p['valoraciones']}
        relaciones=[]
        for j in vecinos:
            q=puntos[j]; b={v['aspecto']:v['puntuacion'] for v in q['valoraciones']}
            relaciones.append({'resenaId':q['id'],'similitudCoseno':float(matriz[i,j]),'mismoGrupo':p['grupo']==q['grupo'], 'aspectosCompartidos':[{'aspecto':k,'puntuacionOrigen':a[k],'puntuacionDestino':b[k],'diferenciaAbsoluta':abs(a[k]-b[k])} for k in sorted(a.keys() & b.keys())]})
        r['relacionesPorResena'].append({'resenaId':p['id'],'relaciones':relaciones})
    r['relacionesEntreGrupos']=[]
    for a,b in combinations(r['grupos'],2):
        ia=[i for i,p in enumerate(puntos) if p['grupo']==a['id']]; ib=[i for i,p in enumerate(puntos) if p['grupo']==b['id']]
        sub=matriz[np.ix_(ia,ib)]; u,v=np.unravel_index(np.argmax(sub),sub.shape)
        r['relacionesEntreGrupos'].append({'grupoA':a['id'],'grupoB':b['id'],'similitudPromedio':float(sub.mean()),'parMasSimilar':{'resenaA':puntos[ia[u]]['id'],'resenaB':puntos[ib[v]]['id'],'similitudCoseno':float(sub[u,v])}})


def mapa(r, aspecto, seleccion):
    pts=r['puntos']; por_id={p['id']:p for p in pts}; origen=por_id[seleccion]
    relaciones=next(a['relaciones'] for a in r['relacionesPorResena'] if a['resenaId']==seleccion)
    def nota(p): return next((v['puntuacion'] for v in p['valoraciones'] if v['aspecto']==aspecto),None)
    def color(p):
        v=nota(p)
        return '#9ca3af' if v is None else '#BC5148' if v<3 else '#D5AC49' if v<4 else '#668C62'
    fig,ax=plt.subplots(figsize=(11,8))
    marcas=['o','s','^','D','P','X','v','<','>','h']
    for rel in [q for q in relaciones if nota(por_id[q['resenaId']]) is not None][:TOP_VECINOS]:
        q=por_id[rel['resenaId']]; s=rel['similitudCoseno']
        ax.plot([origen['x'],q['x']],[origen['y'],q['y']],color='#537EAA',alpha=.7,linewidth=1+2*max(0,s),linestyle='--' if not rel['mismoGrupo'] else '-')
        ax.annotate(f'{s:.3f}',((origen['x']+q['x'])/2,(origen['y']+q['y'])/2),fontsize=9,bbox=dict(facecolor='white',alpha=.8,edgecolor='none'))
    for p in pts:
        ax.scatter(p['x'],p['y'],s=220,c=color(p),marker=marcas[(p['grupo']-1)%len(marcas)],edgecolors='#302C28',linewidths=2.5 if p['id']==seleccion else .7,zorder=3)
        ax.annotate(p['id']+' / '+(str(nota(p)) if nota(p) is not None else 'NE'),(p['x'],p['y']),xytext=(7,8),textcoords='offset points',fontsize=9)
    handles=[Line2D([0],[0],marker=marcas[(g['id']-1)%len(marcas)],color='none',markerfacecolor='white',markeredgecolor='black',label=f"G{g['id']}: "+', '.join(a['aspecto'] for a in g['etiquetasAspectos'][:2])) for g in r['grupos']]
    ax.legend(handles=handles,loc='upper left',bbox_to_anchor=(1.02,1),title='Grupos / aspectos frecuentes')
    ax.set_title(f'Red de percepciones | {aspecto} | {seleccion}\nColor: puntuación; forma: grupo; línea discontinua: relación externa')
    ax.set_xlabel('t-SNE 1 (sin significado propio)'); ax.set_ylabel('t-SNE 2 (sin significado propio)'); ax.margins(.18)
    fig.text(.08,.02,'Rojo: 1–2.5 | Amarillo: 3–3.5 | Verde: 4–5 | Gris/NE: no evaluado',fontsize=10)
    fig.tight_layout(rect=(0,.05,1,1)); fig.savefig(SALIDA/f'mapa_prueba_8_{aspecto}_{seleccion}.png',dpi=160); plt.close(fig)


def validar(r):
    pts=r['puntos']; ids={p['id'] for p in pts}; miembros=[i for g in r['grupos'] for i in g['resenasIds']]
    assert len(miembros)==len(ids) and set(miembros)==ids
    assert sum(a['cantidad'] for g in r['grupos'] for a in g['estadisticasPorAspecto'])==r['totalValoraciones']
    for g in r['grupos']:
        assert g['resenaRepresentativa']['id'] in g['resenasIds']
        assert all(0<a['porcentajeResenas']<=100 for a in g['etiquetasAspectos'])
        assert all(1<=a['promedio']<=5 for a in g['etiquetasAspectos'])
    for q in r['relacionesPorResena']:
        assert len(q['relaciones'])==len(ids)-1
        assert all(a['resenaId']!=q['resenaId'] for a in q['relaciones'])
    json.dumps(r,allow_nan=False)


def main():
    SALIDA.mkdir(exist_ok=True)
    inicio=perf_counter(); modelo=SentenceTransformer(MODELO,device='cpu'); carga=perf_counter()-inicio
    inicio=perf_counter(); r=analizar(modelo,CORPUS)
    if not r['grupos']: raise RuntimeError('No se obtuvieron agrupaciones validas.')
    caracterizar(modelo,r); validar(r)
    r['tiempoAnalisisCompletoSegundos']=round(perf_counter()-inicio,4)
    r['modelo']=MODELO; r['corpus']='simulado, identico a prueba 7'; r['tiempoCargaModeloSegundos']=round(carga,4)
    r['validacionesEstructurales']='correctas'; r['validacionInterpretativa']='pendiente de revision humana'
    ruta=SALIDA/'resultado_prueba_8.json'; ruta.write_text(json.dumps(r,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
    for aspecto,seleccion in [('Composición','R07'),('Iluminación','R03'),('Color','R05')]: mapa(r,aspecto,seleccion)
    print('Reseñas:',r['totalResenas'],'| Grupos:',len(r['grupos']),'| Silueta:',r['silueta'])
    for g in r['grupos']:
        print('\nGRUPO',g['id'],'|',g['cantidad'],'reseñas:',', '.join(g['resenasIds']))
        print('Aspectos:',', '.join(f"{a['aspecto']} ({a['cantidad']}/{g['cantidad']}, {a['promedio']:.2f} estrellas)" for a in g['etiquetasAspectos']))
        print('Descriptores:',', '.join(a['expresion'] for a in g['descriptores']))
        print('Representante:',g['resenaRepresentativa']['id'],g['resenaRepresentativa']['contenido'])
        print(g['advertencia'])
    print('\nValidaciones estructurales correctas. Interpretacion humana pendiente.')
    print('Resultados:',ruta)

if __name__=='__main__':
    main()
