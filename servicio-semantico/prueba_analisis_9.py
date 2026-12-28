"""Estabilidad exploratoria. Requiere prueba_analisis_8.py en la misma carpeta."""
import json
from pathlib import Path
from collections import Counter
from itertools import combinations
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.manifold import TSNE
from sentence_transformers import SentenceTransformer
from keybert import KeyBERT
from prueba_analisis_8 import CORPUS, MODELO, STOP

SEMILLAS = [42, 0, 1, 7, 13, 21, 99, 123, 2026, 314]
REFORMULACIONES = {
    'R03': 'La oscuridad de las sombras impide apreciar claramente las figuras que están detrás.',
    'R05': 'El suelo brillante y la gama azul recrean muy bien el ambiente lluvioso.',
    'R07': 'Los carteles distraen del protagonista; quitaría detalles del fondo para centrar la atención.',
    'R11': 'La paleta resulta poco viva y la diferencia entre los tonos no me satisface.',
    'R14': 'La iluminación de las vitrinas aporta profundidad y distingue claramente los distintos planos.'
}

def agrupar(x, semilla=42, fijo=None):
    ks = [fijo] if fijo else range(2, min(10, len(x)-1, len(np.unique(x.round(6),axis=0)))+1)
    mejor = None
    for k in ks:
        if not 2 <= k < len(x):
            continue
        y = KMeans(n_clusters=k, n_init=10, random_state=semilla).fit_predict(x)
        if not 2 <= len(set(y)) < len(x):
            continue
        s = float(silhouette_score(x,y))
        if mejor is None or s > mejor[1]:
            mejor = (y,s,k)
    if mejor is None:
        raise ValueError('No hay agrupacion valida')
    return mejor

def redondear(v):
    return round(float(v),4)

def main():
    modelo = SentenceTransformer(MODELO, device='cpu')
    kw = KeyBERT(model=modelo)
    ids = [r['id'] for r in CORPUS]
    textos = [r['contenido'] for r in CORPUS]
    def encode(t):
        return modelo.encode(t,normalize_embeddings=True,convert_to_numpy=True,show_progress_bar=False)
    x = encode(textos)
    base,s,k = agrupar(x)
    n = len(x)
    runs = []
    def comparar(tipo, nombre, indices, y, sil, kk, referencia=base):
        indices = np.asarray(indices)
        orden = np.argsort(indices)
        indices,y = indices[orden],y[orden]
        ref = referencia[indices]
        ari = adjusted_rand_score(ref,y)
        # ARI=1 can be trivial when all shared points are singletons.
        informativo = 1 < len(set(ref)) < len(ref) and 1 < len(set(y)) < len(y)
        runs.append(dict(tipo=tipo,caso=nombre,n=len(indices),k=int(kk),silueta=redondear(sil),ari=redondear(ari),ariInformativo=informativo,grupos=[int(v)+1 for v in y],ids=[ids[i] for i in indices]))
    for sem in SEMILLAS:
        for fijo in (None,k):
            y,ss,kk = agrupar(x,sem,fijo)
            comparar('semilla_k_dinamico' if fijo is None else 'semilla_k_fijo',str(sem),range(n),y,ss,kk)
    for sem in SEMILLAS[1:]:
        orden = np.random.default_rng(sem).permutation(n)
        y,ss,kk = agrupar(x[orden])
        comparar('orden',str(sem),orden,y,ss,kk)
    for sem in (42,7,99):
        orden = np.arange(n) if sem==42 else np.random.default_rng(sem).permutation(n)
        for m in (5,8,10,12):
            ii = orden[:m]
            y,ss,kk = agrupar(x[ii])
            comparar('crecimiento',f'{sem}: {m} a {n}',ii,y,ss,kk)
    nuevos = encode([REFORMULACIONES.get(i,t) for i,t in zip(ids,textos)])
    cambiados = [i for i,id_ in enumerate(ids) if id_ in REFORMULACIONES]
    for i in cambiados + [None]:
        xx = x.copy()
        jj = cambiados if i is None else [i]
        xx[jj] = nuevos[jj]
        y,ss,kk = agrupar(xx)
        comparar('reformulacion','todas' if i is None else ids[i],range(n),y,ss,kk)
    def descriptores(t):
        return [p for p,_ in kw.extract_keywords('. '.join(t),keyphrase_ngram_range=(1,3),stop_words=STOP,top_n=5)]
    # Compare descriptors only for matched groups, not numeric cluster IDs.
    grupos=[]
    for g in sorted(set(base)):
        ii=np.where(base==g)[0]; conjunto=set(ii.tolist())
        palabras=descriptores([textos[i] for i in ii])
        jaccards=[]; coincidencias=[]
        for r in runs:
            if r['tipo'] not in ('semilla_k_dinamico','orden','reformulacion') or r['caso']=='42': continue
            yy=np.asarray(r['grupos'])
            candidatos=[set(np.where(yy==h)[0].tolist()) for h in set(yy)]
            mejor=max(candidatos,key=lambda c:len(c&conjunto)/len(c|conjunto))
            jaccards.append(len(mejor&conjunto)/len(mejor|conjunto))
            tt=[REFORMULACIONES.get(ids[i],textos[i]) if r['tipo']=='reformulacion' and r['caso'] in ('todas',ids[i]) else textos[i] for i in sorted(mejor)]
            pp=set(descriptores(tt)); aa=set(palabras)
            coincidencias.append(len(pp&aa)/len(pp|aa) if pp|aa else 1)
        grupos.append(dict(grupo=int(g)+1,ids=[ids[i] for i in ii],descriptores=palabras,estabilidadMiembros=redondear(np.mean(jaccards)),estabilidadDescriptores=redondear(np.mean(coincidencias))))
    resumen={}
    for tipo in sorted({r['tipo'] for r in runs}):
        rr=[r for r in runs if r['tipo']==tipo and not (tipo.startswith('semilla') and r['caso']=='42')]
        aa=[r['ari'] for r in rr if r['ariInformativo']]
        resumen[tipo]=dict(pruebas=len(rr),comparacionesInformativas=len(aa),ariMedio=redondear(np.mean(aa)) if aa else None,ariMinimo=min(aa) if aa else None,ariMaximo=max(aa) if aa else None,kFrecuencias=dict(Counter(str(r['k']) for r in rr)))
    coords=TSNE(n_components=2,random_state=42,perplexity=5,max_iter=1000,init='random',learning_rate='auto').fit_transform(x)
    matriz=cosine_similarity(x)
    puntos=[dict(r,grupo=int(base[i])+1,x=redondear(coords[i,0]),y=redondear(coords[i,1])) for i,r in enumerate(CORPUS)]
    salida=dict(modelo=MODELO,corpus='simulado prueba 8',base=dict(k=k,silueta=redondear(s)),resumen=resumen,grupos=grupos,reformulaciones=REFORMULACIONES,puntos=puntos,matrizCoseno=[list(map(redondear,f)) for f in matriz],ejecuciones=runs)
    ruta=Path(__file__).with_name('resultado_prueba_9.json')
    # One compact line per item, preserving data for the interactive panel.
    with ruta.open('w',encoding='utf-8') as f:
        f.write('{\n'+',\n'.join(json.dumps(key,ensure_ascii=False)+': '+ ('[\n'+',\n'.join(json.dumps(v,ensure_ascii=False) for v in val)+'\n]' if isinstance(val,list) else json.dumps(val,ensure_ascii=False)) for key,val in salida.items())+'\n}\n')
    print('BASE:',salida['base'])
    for tipo,r in resumen.items(): print(tipo,r)
    for g in grupos: print('GRUPO',g)
    print('Resultado:',ruta)

if __name__=='__main__':
    main()
