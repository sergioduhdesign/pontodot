# -*- coding: utf-8 -*-
# Junta os dicionários (i18n-*.py) e o motor (engine.js) em ../i18n.js
import re,json,glob,os
here=os.path.dirname(os.path.abspath(__file__))
def nk(s): return re.sub(r'\s+',' ',s.replace('&nbsp;',' ').replace(' ',' ')).strip()
LG=['en','es','fr','ar']
UN=set(json.load(open(os.path.join(here,'units.json'),encoding='utf8')))
KEEP={'IA de atendimento · Pontodot','1 de 4','Oi, eu sou a Gigi, a IA de atendimento da Pontodot. Quem está falando comigo?','Uma agência','Uma empresa','Profissional autônomo','Voltar','Se preferir conversar comigo em vez de ficar apertando botões, é só vir.','online','Vídeo de apresentação da Pontodot.ai','Descer para a próxima seção','Minimizar conversa','Digite uma mensagem','Mensagem para a Gigi','Enviar','Conversar com a Gigi'}
D={l:{} for l in LG}
for f in sorted(glob.glob(os.path.join(here,'i18n-*.py'))):
    ns={}; exec(open(f,encoding='utf8').read(),ns)
    for name in ('A','B','W'):
        for row in ns.get(name,[]):
            if name=='A' and nk(row[0]) not in UN and nk(row[0]) not in KEEP: continue
            assert len(row)==5,(f,row[0][:50])
            for i,l in enumerate(LG): D[l][nk(row[0])]=row[i+1]
eng=open(os.path.join(here,'engine.js'),encoding='utf8').read()
out='window.PDI18N='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n'+eng
open(os.path.join(here,'..','i18n.js'),'w',encoding='utf8').write(out)
print({l:len(D[l]) for l in LG},len(out))
