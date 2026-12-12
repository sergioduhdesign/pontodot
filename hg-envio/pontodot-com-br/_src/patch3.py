p='index.html'
s=open(p,encoding='utf8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
rep(r"{k:/\b(oi|ola|opa|e ai|bom dia|boa tarde|boa noite|hey)\b/,",
    r"{k:/\b(oi|ola|opa|e ai|bom dia|boa tarde|boa noite|hey|hello|hi|hola|buenas|buenos dias|bonjour|salut|bonsoir)\b|مرحبا|اهلا|السلام/,")
rep(r"{k:/(preco|quanto|valor|custa|orcamento|investimento)/,",
    r"{k:/(preco|quanto|valor|custa|orcamento|investimento|price|pricing|cost|how much|quote|budget|precio|cuanto|presupuesto|prix|combien|tarif|devis|سعر|اسعار|تكلفة|كم )/,")
rep(r"{k:/(social|instagram|redes|post|conteudo)/,",
    r"{k:/(social|instagram|redes|post|conteudo|content|contenido|reseaux|contenu|publicacion|منشور|محتوى|انستغرام|التواصل)/,")
rep(r"{k:/(atendimento|whats|lead|responder)/,",
    r"{k:/(atendimento|whats|lead|responder|customer service|customer support|support|atencion|soporte|service client|assistance|خدمة العملاء|واتساب|رد )/,")
rep(r"{k:/(campanha|performance|anuncio|trafego|midia|resultado)/,",
    r"{k:/(campanha|performance|anuncio|trafego|midia|resultado|campaign|\bads?\b|traffic|media|results|campana|trafico|resultados|campagne|publicite|resultat|حملة|حملات|اعلان|اداء|نتائج)/,")
rep(r"{k:/(site|pagina|landing|seo|loja|qr)/,",
    r"{k:/(site|pagina|landing|seo|loja|qr|website|web page|shop|store|sitio|tienda|boutique|page web|موقع|صفحة)/,")
rep(r"{k:/(imobili|incorporad|lancamento|empreendimento|corretor|estande)/,",
    r"{k:/(imobili|incorporad|lancamento|empreendimento|corretor|estande|real estate|property|properties|developer|broker|inmobil|inmueble|propiedad|promotor|immobilier|promoteur|عقار)/,")
rep(r"{k:/(servico|fazem|oferecem|produto|catalogo)/,",
    r"{k:/(servico|fazem|oferecem|produto|catalogo|services|what do you do|offer|servicios|ofrecen|que hacen|que proposez|que faites|proposez|خدمات|ماذا تفعلون)/,")
rep(r"{k:/(pontodot.ai|plataforma|lancamento|ia externa|claude|chatgpt|gemini)/,",
    r"{k:/(pontodot.ai|plataforma|lancamento|ia externa|claude|chatgpt|gemini|platform|launch|external ai|lanzamiento|plateforme|lancement|منصة|اطلاق|إطلاق)/,")
rep(r"{k:/(humano|pessoa|atendente|falar com|ligar|telefone|zap)/,",
    r"{k:/(humano|pessoa|atendente|falar com|ligar|telefone|zap|human|person|agent|talk to|speak|call|phone|persona|hablar|llamar|telefono|personne|parler|appeler|humain|بشري|شخص|اتصال|تحدث|هاتف)/,")
open(p,'w',encoding='utf8').write(s); print('ok')
