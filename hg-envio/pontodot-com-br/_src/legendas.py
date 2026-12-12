# -*- coding: utf-8 -*-
# Legendas por idioma para os seis filmes (que trazem a legenda em português gravada na imagem).
# Tempos e posição vieram da leitura da própria legenda gravada (OCR, 4 quadros por segundo).
import json,os
here=os.path.dirname(os.path.abspath(__file__))
cues=json.load(open(os.path.join(here,'cues.json'),encoding='utf8'))
TXT={
'en':{
 'gigi':["Gigi, can I get it yesterday?","Sure. Send me the brief last week.","Still writing it."],
 'nami':["What a lovely palette.","Terrible spacing.","Hush, Nami.","Everyone, two pixels to the left."],
 'oru':["Just one more chapter.","The client approved the first version.","Ah.","Fantasy."],
 'tumi':["That little cake just blinked.","A/B test.","I want both.","B won."],
 'boku':["Three months. One block.","Can we go back to the previous version?","Yes. It was that mountain."],
 'brum':["What is the linotype for?","To cast lines of type.","And the thread counter?","To see what “nobody will notice.”"]},
'es':{
 'gigi':["Gigi, ¿puedes entregarlo para ayer?","Claro. Mándame el briefing la semana pasada.","Lo estoy terminando."],
 'nami':["Qué paleta tan linda.","Espaciado pésimo.","Quédate quieta, Nami.","Todos, dos píxeles a la izquierda."],
 'oru':["Solo un capítulo más.","El cliente aprobó la primera versión.","Ah.","Fantasía."],
 'tumi':["Ese bollito parpadeó.","Prueba A/B.","Quiero los dos.","Ganó la B."],
 'boku':["Tres meses. Un solo bloque.","¿Se puede volver a la versión anterior?","Sí. Era aquella montaña."],
 'brum':["¿Para qué sirve la linotipia?","Para fundir líneas de tipos.","¿Y el cuentahílos?","Para ver lo que “nadie va a notar”."]},
'fr':{
 'gigi':["Gigi, tu peux livrer pour hier ?","Bien sûr. Envoie-moi le brief la semaine dernière.","Je suis en train de le finir."],
 'nami':["Quelle jolie palette.","Espacement affreux.","Tais-toi, Nami.","Tout le monde, deux pixels vers la gauche."],
 'oru':["Encore un chapitre.","Le client a validé la première version.","Ah.","Fantaisie."],
 'tumi':["Ce petit gâteau a cligné.","Test A/B.","Je veux les deux.","B a gagné."],
 'boku':["Trois mois. Un seul bloc.","On peut revenir à la version précédente ?","Oui. C’était cette montagne."],
 'brum':["À quoi sert la linotype ?","À fondre des lignes de caractères.","Et le compte-fils ?","À voir ce que « personne ne remarquera »."]},
'ar':{
 'gigi':["جيجي، هل تستطيعين التسليم لأمس؟","طبعًا. أرسل لي الموجز الأسبوع الماضي.","أنا أنهيه الآن."],
 'nami':["يا لها من لوحة ألوان جميلة.","تباعد سيئ للغاية.","اهدئي يا نامي.","الجميع، بكسلان نحو اليسار."],
 'oru':["فصل واحد فقط.","وافق العميل على النسخة الأولى.","آه.","خيال."],
 'tumi':["هذه الكعكة الصغيرة رمشت.","اختبار A/B.","أريد الاثنين.","فازت B."],
 'boku':["ثلاثة أشهر. كتلة واحدة.","هل يمكن الرجوع إلى النسخة السابقة؟","نعم. كان ذلك الجبل."],
 'brum':["ما فائدة آلة اللينوتايب؟","لصبّ أسطر الحروف.","وماذا عن عدّاد الخيوط؟","لرؤية ما «لن يلاحظه أحد»."]}}
out={'cues':{},'txt':TXT}
for n,cs in cues.items():
    out['cues'][n]=[[round(max(0,c['t0']-.2),2),round(c['t1']+.3,2)]+[int(x) for x in c['b']] for c in cs]
    for l in TXT: assert len(TXT[l][n])==len(cs),(l,n,len(TXT[l][n]),len(cs))
open(os.path.join(here,'..','legendas.js'),'w',encoding='utf8').write('/* legendas por idioma dos filmes: [início, fim, x0, y0, x1, y1] no quadro 720x1280 */\nwindow.PDCAP='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
print('ok')
