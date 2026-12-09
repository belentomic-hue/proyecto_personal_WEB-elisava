// script.js — lo que se mueve y responde en MIA: la esfera de puntos,
// el cuestionario paso a paso, el scroll con pausas y lo que se guarda.
{
/* =========================================================
   1. AYUDANTES
   ========================================================= */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const mix = (a,b,t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const guardar = () => { try{ localStorage.setItem('polen.respuestas', JSON.stringify(R)); }catch(e){} };
let R = {}; try{ R = JSON.parse(localStorage.getItem('polen.respuestas')) || {}; }catch(e){ R = {}; }

/* =========================================================
   2. CONTENIDO: capítulos y pantallas del cuestionario
   ========================================================= */
const CAPS = ['Prólogo','Lo que te enciende','Tu mejor futuro','Lo que quieres construir','Cómo funciona tu mente','Tus voces internas','Lo que sientes','Tu vida en una mirada','Lo que encontramos'];

const EMOCIONES = [ // rueda de las emociones: 8 familias, suave y plena
  ['serenidad','#F2CE3A'],['alegría','#F2CE3A'],['aceptación','#8CC63F'],['confianza','#8CC63F'],
  ['temor','#3BAA5C'],['miedo','#3BAA5C'],['distracción','#35B5D6'],['sorpresa','#35B5D6'],
  ['melancolía','#4A7FD9'],['tristeza','#4A7FD9'],['aburrimiento','#8A63D2'],['aversión','#8A63D2'],
  ['enfado','#E2504F'],['ira','#E2504F'],['interés','#F39A3D'],['anticipación','#F39A3D']];
const AREAS = [['Cuerpo','#8FC79A'],['Emociones','#A99BE8'],['Vínculos','#EE9CB5'],['Propósito y sentido','#F0CF63'],['Proyectos y trabajo','#F2AE7E'],['Creatividad','#EF8F8A'],['Dinero','#6FC4B8'],['Descanso y disfrute','#86B8EC']];

const S = [
  // ---------- Prólogo ----------
  {t:'voz', cap:0, k:'centro', q:'Hola. Qué bueno que llegaste.', sub:'Este es un lugar para pensar despacio. Aquí no hay apuro, ni respuestas correctas.'},
  {t:'nombre', id:'nombre', cap:0, q:'¿Cómo te gustaría que te llame?'},
  {t:'voz', cap:0, q:a => `Una promesa antes de empezar${a.nombre ? ', '+a.nombre : ''}: lo que escribas aquí es tuyo.`, sub:'Puedes saltarte cualquier pregunta, volver atrás o seguir otro día. Yo te espero.'},
  {t:'varias', id:'trajo', cap:0, q:'¿Qué te trajo hasta aquí?', sub:'Puede ser más de una cosa.', ops:['quiero ordenarme','tengo un proyecto dando vueltas','necesito un espacio para mí','siento que algo tiene que cambiar','curiosidad','otra']},
  {t:'voz', cap:0, q:'Te propongo un recorrido corto, de unos quince minutos.', sub:'Vamos a mirar lo que te enciende, lo que quieres construir, cómo funciona tu mente y lo que sientes. Al final te mostraré dos mapas: uno para hacer y otro para sentir.'},

  // ---------- 1 ----------
  {t:'capitulo', cap:1},
  {t:'texto', id:'flujo', cap:1, q:'Piensa en un momento en que el tiempo se te pasó volando, en que estabas tan metida o metido en algo que olvidaste mirar el reloj.', sub:'¿Qué estabas haciendo?'},
  {t:'texto', id:'diaLibre', cap:1, q:'Imagina un día entero libre, sin nada que demostrarle a nadie.', sub:'¿En qué se te iría?'},
  {t:'varias', id:'curiosidad', cap:1, q:'¿Qué te da curiosidad últimamente?', sub:'Elige todas las que quieras.', ops:['un tema para aprender','un oficio o técnica','un lugar','una forma de vivir','una persona o comunidad','otra'], extra:'¿Cuáles?'},
  {t:'varias', id:'jardin', cap:1, max:3, q:'Si tu vida fuera un jardín, ¿qué te gustaría que creciera más?', sub:'Elige hasta tres.', ops:['aprender y crecer','vínculos profundos','aportar a otros','crear y expresarme','libertad','salud y energía','estabilidad','reconocimiento','bienestar económico','belleza','aventura','paz interior']},
  {t:'voz', cap:1, si:a => (a.jardin||[]).length, q:a => `Lo que te mueve tiene que ver con ${lista(a.jardin)}.`, sub:'Lo voy a recordar.'},
  {t:'respiro', cap:1, q:'Vamos bien.', sub:'Si quieres, suelta el aire lento antes de seguir.'},

  // ---------- 2 ----------
  {t:'capitulo', cap:2},
  {t:'voz', cap:2, q:'Te invito a imaginar algo.', sub:'Es dentro de un año. Todo salió tan bien como podía salir, gracias a tu esfuerzo y a tu cuidado. Tómate un momento para verlo.'},
  {t:'texto', id:'futuro', cap:2, grande:true, q:'Ahora escríbelo, sin cuidar la forma.', sub:'¿Dónde estás, qué haces, cómo te sientes, quién te acompaña?'},
  {t:'subrayar', id:'brillo', cap:2, de:'futuro', si:a => (a.futuro||'').trim(), q:'Lee lo que escribiste. ¿Qué parte te hace brillar más los ojos?', sub:'Toca las palabras para subrayarlas.'},

  // ---------- 3 ----------
  {t:'capitulo', cap:3},
  {t:'varias', id:'tipoProyecto', cap:3, q:'De ese futuro, ¿hay algo que ya quieras empezar a construir?', sub:'¿De qué tipo es? Puede ser más de uno.', ops:['un proyecto creativo','trabajo o estudios','un emprendimiento','un cambio personal','algo para otras personas','todavía no lo sé']},
  {t:'texto', id:'proyecto', cap:3, corto:true, q:'Escríbelo en una frase.'},
  {t:'texto', id:'proyecto2', cap:3, corto:true, si:a => /^(dejar de|no |evitar|menos)/i.test((a.proyecto||'').trim()), q:'Noto que lo escribiste como algo de lo que quieres alejarte.', sub:'¿Probamos escribirlo como algo hacia lo que quieres ir?'},
  {t:'escala', id:'porque', cap:3, q:'¿Por qué lo quieres?', sub:'No hay respuestas buenas ni malas. Marca qué tan cierto es para ti.', items:['porque lo disfruto o me da curiosidad','porque de verdad me importa','porque me sentiría culpable si no lo hago','porque otras personas esperan que lo haga'], ends:['nada','mucho']},
  {t:'texto', id:'porqueMio', cap:3, opcional:true, si:a => { const p=a.porque||[]; return (p[2]||0)+(p[3]||0) > (p[0]||0)+(p[1]||0); }, q:'A veces queremos cosas por otros, y está bien notarlo.', sub:'¿Hay una parte de este proyecto que sea tuya de verdad?'},
  {t:'uno', id:'etapa', cap:3, q:'¿En qué momento está?', ops:['es una semilla (idea)','está brotando (empezando)','va creciendo','se quedó quieto','ya casi florece']},
  {t:'num', id:'confianza', cap:3, q:'Del 1 al 10, ¿cuánto confías en que puedes lograrlo?'},
  {t:'texto', id:'resultado', cap:3, q:'Imagina el mejor resultado.', sub:'¿Cómo se siente?'},
  {t:'texto', id:'freno', cap:3, q:'Ahora mira hacia adentro.', sub:'¿Qué hay en ti que podría frenarte?'},
  {t:'sientonces', id:'plan', cap:3, q:'Cuando aparezca ese freno, ¿qué harás?', sub:'Completa la frase.'},
  {t:'tramos', id:'tramos', cap:3, q:'Si tu proyecto fuera un camino de tres tramos, ¿cuáles serían?', sub:'Puedes dejarlo en blanco; lo vemos después.'},
  {t:'texto', id:'pasoChico', cap:3, corto:true, q:'¿Cuál es el paso más pequeño que podrías dar esta semana?', sub:'Algo de menos de 30 minutos.'},
  {t:'respiro', cap:3, q:'Ya tienes un proyecto con forma.', sub:'Eso no es poco.'},

  // ---------- 4 ----------
  {t:'capitulo', cap:4},
  {t:'varias', id:'ideas', cap:4, q:'Cuando llega una idea, ¿qué haces con ella?', sub:'Elige todas las que te pasen.', ops:['la anoto de inmediato','la dejo madurar','empiezo varias a la vez','necesito verla dibujada','la converso con alguien','se me olvida']},
  {t:'varias', id:'pensar', cap:4, q:'¿Cómo piensas mejor?', sub:'Todas las que quieras.', ops:['escribiendo','dibujando o con mapas','hablando en voz alta','caminando','en silencio','con música','con otras personas']},
  {t:'eje', id:'panorama', cap:4, q:'Cuando empiezas algo, ¿qué necesitas primero?', ends:['ver el panorama completo','ir paso a paso']},
  {t:'eje', id:'estructura', cap:4, q:'Tener todo planificado…', ends:['me calma','me ahoga']},
  {t:'varias', id:'claridad', cap:4, q:'¿En qué momentos tienes la mente más clara?', sub:'Elige todos los que quieras.', ops:['temprano en la mañana','media mañana','tarde','noche','cambia mucho']},
  {t:'varias', id:'creatividad', cap:4, q:'¿Y en qué momentos se te ocurren las ideas más creativas?', ops:['temprano en la mañana','media mañana','tarde','noche','cambia mucho']},
  {t:'uno', id:'concentracion', cap:4, q:'¿Cuánto tiempo puedes concentrarte antes de necesitar una pausa?', ops:['15 minutos','30 minutos','1 hora','más']},
  {t:'varias', id:'trabas', cap:4, q:'¿Dónde te trabas más seguido?', sub:'Todas las que quieras.', ops:['me cuesta empezar','empiezo y no termino','me abruma tener tanto','me distraigo','me cuesta decidir','no sé qué va primero','me exijo demasiado','me canso rápido']},
  {t:'escala', id:'perfeccion', cap:4, q:'¿Qué tan cierto es para ti?', items:['Me pongo metas altas y me motiva alcanzarlas','Si algo no sale perfecto, siento que fallé'], ends:['nada','mucho']},
  {t:'texto', id:'logro', cap:4, q:'Cuéntame de una vez que lograste algo que te costó.', sub:'¿Qué te ayudó?'},

  // ---------- 5 ----------
  {t:'capitulo', cap:5},
  {t:'texto', id:'vozInterna', cap:5, q:'Todos tenemos una voz que nos habla por dentro.', sub:'Cuando algo no sale como esperabas, ¿qué te dice la tuya?'},
  {t:'varias', id:'frases', cap:5, q:'¿Cuáles de estas frases te suenan conocidas?', sub:'Puedes marcar varias.', ops:['“no soy capaz”','“tiene que quedar perfecto”','“no tengo tiempo”','“no es para mí”','“ya es muy tarde”','“si descanso, me quedo atrás”','“primero los demás”','“no lo merezco”','otra'], extra:'¿Cuál?'},
  {t:'texto', id:'desdeCuando', cap:5, opcional:true, q:'¿Desde cuándo te acompaña esa voz?', sub:'Si no quieres responder, puedes seguir.'},
  {t:'texto', id:'ancla', cap:5, q:'Imagina que alguien que quieres mucho te dice esa misma frase sobre sí.', sub:'¿Qué le responderías?'},
  {t:'voz', cap:5, si:a => (a.ancla||'').trim(), q:'Mira lo que le escribiste.', sub:'También es para ti.'},
  {t:'respiro', cap:5, q:'Ahora vamos hacia adentro.', sub:'Despacio.'},

  // ---------- 6 ----------
  {t:'capitulo', cap:6},
  {t:'emocion', id:'ahora', cap:6, max:2, intensidad:true, q:'Después de todo este recorrido, ¿cómo te sientes ahora mismo?', sub:'Elige una o dos emociones alrededor de la esfera.'},
  {t:'emocion', id:'frecuentes', cap:6, max:3, q:'Y estos días, ¿qué emociones te visitan más?', sub:'Hasta tres.'},
  {t:'varias', id:'cuerpo', cap:6, q:'Cuando aparece esa emoción, ¿dónde la sientes en el cuerpo?', sub:'Se pueden marcar varias zonas.', ops:['cabeza','garganta','pecho','estómago','hombros','espalda','manos','no sé']},
  {t:'varias', id:'manejo', cap:6, q:'Cuando una emoción es muy fuerte, ¿qué sueles hacer?', sub:'Todas las que quieras.', ops:['busco otra forma de mirar lo que pasó','me la guardo para que no se note','la escribo','la converso','la muevo con el cuerpo','me distraigo','me desborda','lloro y la dejo pasar']},
  {t:'texto', id:'pide', cap:6, q:'Si esa emoción pudiera hablar, ¿qué te pediría?'},
  {t:'varias', id:'necesito', cap:6, max:3, q:'En esta etapa, ¿qué necesitas más?', sub:'Hasta tres.', ops:['sentir que elijo mi camino','sentir que soy capaz','sentir compañía','descanso','orden','claridad','expresarme','silencio']},
  {t:'varias', id:'calma', cap:6, q:'¿Qué te devuelve la calma?', sub:'Elige todo lo que te sirva.', ops:['respirar','moverme','música','naturaleza','escribir','silencio','hablar con alguien','crear algo','dormir','ordenar mi espacio']},
  {t:'respirar', cap:6, q:'¿Respiramos un minuto antes de terminar?', sub:'La esfera marca el ritmo: dos inhalaciones por la nariz y una exhalación larga por la boca.'},

  // ---------- 7 ----------
  {t:'capitulo', cap:7},
  {t:'rueda', id:'rueda', cap:7, q:'Una última mirada, más amplia. ¿Qué tan en paz estás hoy con cada parte de tu vida?', sub:'Opcional. Las bolas crecen con tu respuesta.'},

  // ---------- Epílogo ----------
  {t:'capitulo', cap:8},
  {t:'resumen', cap:8},
  {t:'texto', id:'corregir', cap:8, opcional:true, q:'¿Hay algo que quieras corregir o agregar?'},
  {t:'texto', id:'diaDificil', cap:8, opcional:true, q:'Una última cosa: escríbete una frase para leer en un día difícil.', sub:'Aparecerá cuando más la necesites.'},
  {t:'final', cap:8, q:'Ya tenemos una base.', sub:'Ahora empecemos por lo pequeño: tu día.'},
];

function lista(arr){ arr = arr || []; if(arr.length < 2) return arr.join(''); return arr.slice(0,-1).join(', ') + ' y ' + arr[arr.length-1]; }
const val = v => typeof v === 'function' ? v(R) : v;
const visible = s => !s.si || !!s.si(R);
const requiere = s => ['texto','nombre','uno','varias','escala','eje','num','emocion','sientonces','subrayar'].includes(s.t) && !s.opcional;
function completo(s){
  if(!requiere(s)) return true;
  if(R[s.id+'_saltada']) return true;
  const v = R[s.id];
  if(s.t==='escala') return Array.isArray(v) && s.items.every((_,i)=>v[i]);
  if(s.t==='sientonces') return v && (v.si||'').trim() && (v.entonces||'').trim();
  if(s.t==='emocion') return Array.isArray(v) && v.length && (!s.intensidad || R[s.id+'_int']);
  if(Array.isArray(v)) return v.length > 0;
  return v !== undefined && v !== null && String(v).trim() !== '';
}

/* =========================================================
   3. ÍNDICE, CONTADOR Y HORA
   ========================================================= */
// Apartados del menú
document.querySelector('.menu').addEventListener('click', e => {
  const b = e.target.closest('[data-ap]'); if(!b || respirando) return;
  const j = b.dataset.ap==='jardin' ? S.findIndex(s=>s.t==='resumen') : (R._ultimo ?? 0);
  ir(j, j<actual?-1:1); bloquear(900);
});
function hora(){ const d=new Date(); $('#hora').textContent = 'Hoy, ' + d.toLocaleTimeString('es', {hour:'2-digit', minute:'2-digit'}); }
hora(); setInterval(hora, 30000);

/* =========================================================
   4. DIBUJAR CADA PANTALLA
   ========================================================= */
const escena = $('#escena'), anillo = $('#anillo'), flecha = $('#flecha');
function palabras(txt){ return esc(txt).split(' ').map((w,i)=>`<span class="w" style="--i:${i}">${w}</span>`).join(' '); }
function cabeza(s){
  const q = val(s.q), sub = val(s.sub);
  return (s.cap>0 && s.cap<8 ? `<p class="meta">${esc(CAPS[s.cap])}</p>` : '') + (q ? `<p class="q">${palabras(q)}</p>` : '') + (sub ? `<p class="sub">${palabras(sub)}</p>` : '');
}
function pie(s){
  if(!requiere(s)) return ['texto','tramos','rueda'].includes(s.t) ? `<div class="acciones aparece"><button type="button" class="link" data-acc="seguir">Seguir</button></div>` : '';
  return `<div class="acciones aparece"><button type="button" class="link" data-acc="seguir">Seguir</button><button type="button" class="link" data-acc="saltar" style="color:var(--gris)">Saltar</button></div><p class="aviso" aria-live="polite"></p>`;
}
function opsHTML(s, multi){
  const v = R[s.id] || (multi ? [] : null);
  return `<div class="ops aparece" role="${multi?'group':'radiogroup'}">` + s.ops.map(o => {
    const on = multi ? v.includes(o) : v===o;
    return `<button type="button" class="op" ${multi?`aria-pressed="${on}"`:`role="radio" aria-checked="${on}"`} data-para="${esc(s.id)}" data-v="${esc(o)}">${esc(o)}</button>`;
  }).join('') + `</div>`;
}
function puntos(id, i, n, val, ends){
  let h = `<div class="puntos" role="radiogroup">` + (ends?`<span>${esc(ends[0])}</span>`:'');
  for(let k=1;k<=n;k++) h += `<button type="button" class="pt ${val && k<=val ? 'lleno':''}" role="radio" aria-checked="${val===k}" aria-label="${k} de ${n}" data-id="${id}" data-i="${i}" data-k="${k}"></button>`;
  return h + (ends?`<span>${esc(ends[1])}</span>`:'') + `</div>`;
}

function construir(s){
  const d = document.createElement('section');
  d.className = 'scr' + (s.t==='capitulo' ? ' cap' : '');
  let h = '';
  switch(s.t){
    case 'capitulo':
      h = `<p class="meta">${s.cap===0?'':s.cap===8?'Epílogo':'Capítulo '+s.cap}</p><p class="titulo">${palabras(CAPS[s.cap])}</p>`; break;
    case 'voz': case 'respiro':
      h = cabeza(s) + (s.t==='respiro' ? `<div class="acciones aparece"><button type="button" class="link" data-acc="respirar">Respirar un minuto</button></div>` : ''); break;
    case 'respirar':
      h = cabeza(s) + `<div class="acciones aparece"><button type="button" class="link" data-acc="respirar">Respirar un minuto</button><button type="button" class="link" data-acc="seguir" style="color:var(--gris)">Ahora no</button></div>`; break;
    case 'nombre':
      h = cabeza(s) + `<input class="campo aparece" id="f-${s.id}" autocomplete="given-name" maxlength="40" aria-label="Tu nombre" value="${esc(R.nombre||'')}"><p class="eco" id="ecoNombre">${R.nombre?esc(`Hola, ${R.nombre}.`):''}</p>` + pie(s); break;
    case 'texto':
      h = cabeza(s) + (s.corto ? `<input class="campo aparece" data-id="${s.id}" aria-label="Tu respuesta" value="${esc(R[s.id]||'')}">`
                               : `<textarea class="campo aparece ${s.grande?'grande':''}" data-id="${s.id}" aria-label="Tu respuesta" rows="${s.grande?6:2}">${esc(R[s.id]||'')}</textarea>`) + pie(s); break;
    case 'varias': case 'uno':
      h = cabeza(s) + opsHTML(s, s.t==='varias') + (s.extra ? `<input class="campo aparece" data-id="${s.id}_extra" aria-label="${esc(s.extra)}" placeholder="${esc(s.extra)}" value="${esc(R[s.id+'_extra']||'')}" style="font-size:15px">` : '') + pie(s); break;
    case 'escala':
      h = cabeza(s) + `<div class="aparece">` + s.items.map((it,i) => `<div class="fila"><p>${esc(it)}</p>${puntos(s.id,i,5,(R[s.id]||[])[i],s.ends)}</div>`).join('') + `</div>` + pie(s); break;
    case 'eje':
      h = cabeza(s) + `<div class="aparece fila">${puntos(s.id,0,7,R[s.id],s.ends)}</div>` + pie(s); break;
    case 'num':
      h = cabeza(s) + `<div class="aparece fila"><div class="num" role="radiogroup">` + Array.from({length:10},(_,k)=>`<button type="button" class="pt ${R[s.id]===k+1?'lleno':''}" role="radio" aria-checked="${R[s.id]===k+1}" data-id="${s.id}" data-i="0" data-k="${k+1}">${k+1}</button>`).join('') + `</div></div>` + pie(s); break;
    case 'sientonces': {
      const v = R[s.id] || {};
      h = cabeza(s) + `<div class="linea-si aparece">Si <input class="campo" data-id="${s.id}" data-parte="si" aria-label="Si…" value="${esc(v.si||'')}"> entonces yo <input class="campo" data-id="${s.id}" data-parte="entonces" aria-label="entonces yo…" value="${esc(v.entonces||'')}"></div>` + pie(s); break; }
    case 'tramos': {
      const v = R[s.id] || [];
      h = cabeza(s) + `<div class="aparece">` + [0,1,2].map(i => `<input class="campo" data-id="${s.id}" data-i="${i}" aria-label="Tramo ${i+1}" placeholder="Tramo ${i+1}" value="${esc(v[i]||'')}">`).join('') + `</div>` + pie(s); break; }
    case 'subrayar': {
      const marc = R[s.id] || [];
      const pal = (R[s.de]||'').split(/\s+/).filter(Boolean);
      h = cabeza(s) + `<p class="texto-sub aparece">` + pal.map((w,i) => `<button type="button" aria-pressed="${marc.includes(i)}" data-i="${i}">${esc(w)}</button>`).join(' ') + `</p>` + pie(s); break; }
    case 'emocion':
      h = cabeza(s) + (s.intensidad ? `<p class="sub aparece" style="margin-bottom:6px">¿Qué tan fuerte la sientes?</p>` + opsHTML({id:s.id+'_int', ops:['suave','media','intensa']}, false) : '') + `<div class="aparece solo-movil-emo"></div>` + pie(s); break;
    case 'rueda': {
      const v = R.rueda || [];
      h = cabeza(s) + `<div class="aparece">` + AREAS.map(([n,c],i) => `<div class="fila en-linea" style="--c:${c}"><p>${esc(n)}</p>${puntos('rueda',i,10,v[i])}</div>`).join('') + `</div>` + pie(s); break; }
    case 'resumen': h = resumen(); break;
    case 'final':
      h = cabeza(s) + `<div class="acciones aparece"><button type="button" class="link" data-acc="reiniciar" style="color:var(--gris)">Empezar de nuevo</button></div>`; break;
  }
  d.innerHTML = h;
  // En celular, el anillo de emociones se muestra como lista
  const m = d.querySelector('.solo-movil-emo');
  if(m && movil) m.innerHTML = opsHTML({id:s.id, ops:EMOCIONES.map(e=>e[0])}, true);
  return d;
}

function resumen(){
  const hacer = [
    R.proyecto2 || R.proyecto ? ['Tu proyecto', R.proyecto2 || R.proyecto] : null,
    (R.jardin||[]).length ? ['Lo que te mueve', lista(R.jardin)] : null,
    R.tramos && R.tramos.some(Boolean) ? ['Tres tramos', R.tramos.filter(Boolean).join(' · ')] : null,
    R.pasoChico ? ['Tu primer paso', R.pasoChico] : null,
    R.plan && R.plan.si ? ['Tu plan', `Si ${R.plan.si}, entonces yo ${R.plan.entonces}.`] : null,
    R.estructura ? ['Tu rutina sugerida', R.estructura <= 3 ? 'bloques con horario' : R.estructura >= 5 ? '3 cosas al día, sin horario' : 'bloques flexibles'] : null,
  ].filter(Boolean);
  const sentir = [
    (R.frecuentes||[]).length ? ['Te visitan', lista(R.frecuentes)] : null,
    (R.cuerpo||[]).length ? ['Las sientes en', lista(R.cuerpo)] : null,
    R.pide ? ['Te piden', R.pide] : null,
    (R.calma||[]).length ? ['Te calma', lista(R.calma)] : null,
    R.ancla ? ['Tu frase ancla', R.ancla] : null,
  ].filter(Boolean);
  const sem = semillas();
  const bloque = (t, arr) => `<div class="mapa aparece"><h3>${t}</h3>` + (arr.length ? arr.map(([a,b]) => `<p><span style="color:var(--gris)">${esc(a)}:</span> ${esc(b)}</p>`).join('') : `<p style="color:var(--gris)">Aún no hay respuestas aquí.</p>`) + `</div>`;
  return `<p class="meta">Lo que encontramos</p><p class="q">${palabras(`Gracias por confiarme todo esto${R.nombre?', '+R.nombre:''}. Esto es lo que escuché.`)}</p>`
    + bloque('Mapa de hacer', hacer) + bloque('Mapa de sentir', sentir)
    + `<div class="mapa aparece"><h3>Tus semillas</h3><div class="semillas">` + (sem.length ? sem.map(([w,n]) => `<span style="font-size:${13+Math.min(n,5)*2}px">${esc(w)}</span>`).join('') : '<span style="color:var(--gris)">Aparecerán cuando escribas.</span>') + `</div></div>`;
}

/* Semillas: palabras que se repiten + palabras subrayadas (sin IA) */
const VACIAS = new Set('a al algo ante así aunque bien cada como con cómo cual cuando de del desde donde dos el ella ello en entre era es esa ese eso esta este esto está estoy fue ha hace hacer hay la las le les lo los más me mi mis muy mucho nada ni no nos o otra otro para pero poco por porque que qué se ser si sí sin sobre solo son su sus también tan te tener tengo ti todo todos tu tus un una uno unos y ya yo estar sea siento creo cosas cosa veces vez algo'.split(' '));
function semillas(){
  const textos = Object.entries(R).filter(([k,v]) => typeof v === 'string' && k!=='nombre' && k[0]!=='_').map(([,v]) => v).join(' ');
  const cuenta = {};
  textos.toLowerCase().normalize('NFC').split(/[^a-záéíóúüñ]+/).forEach(w => { if(w.length>3 && !VACIAS.has(w)) cuenta[w]=(cuenta[w]||0)+1; });
  const fut = (R.futuro||'').split(/\s+/);
  (R.brillo||[]).forEach(i => { const w=(fut[i]||'').toLowerCase().replace(/[^a-záéíóúüñ]/g,''); if(w.length>2) cuenta[w]=(cuenta[w]||0)+3; });
  return Object.entries(cuenta).filter(([,n]) => n>1).sort((a,b) => b[1]-a[1]).slice(0,14);
}

/* =========================================================
   5. NAVEGACIÓN POR PASOS (el scroll avanza de a una pantalla)
   ========================================================= */
let actual = -1, capMax = 0, bloqueadoHasta = 0, inicioBloqueo = 0, respirando = false;
const visibles = () => S.map((s,i)=>i).filter(i=>visible(S[i]));

function ir(i, dir){
  const viejo = escena.querySelector('.scr:not(.sale)');
  if(viejo){ viejo.classList.add('sale'); if(dir<0) viejo.classList.add('atras'); setTimeout(()=>viejo.remove(), 650); }
  actual = i; const s = S[i];
  capMax = Math.max(capMax, s.cap);
  const nuevo = construir(s);
  escena.appendChild(nuevo);
  requestAnimationFrame(() => requestAnimationFrame(() => nuevo.classList.add('in')));
  // índice y contador
  if(s.t!=='resumen'){ R._ultimo = i; guardar(); }
  document.querySelectorAll('.menu [data-ap]').forEach(b => b.classList.toggle('on', (b.dataset.ap==='jardin') === (s.t==='resumen')));
  armarAnillo(s);
  actualizarEstado();
  objetivoAvatar(s);
  const f = nuevo.querySelector('input,textarea');
  if(f && !movil) setTimeout(() => f.focus({preventScroll:true}), 500);
}
function siguienteIndice(dir){
  let j = actual + dir;
  while(j>=0 && j<S.length && !visible(S[j])) j += dir;
  return (j>=0 && j<S.length) ? j : -1;
}
function mover(dir){
  if(respirando) return;
  const s = S[actual];
  if(dir>0 && !completo(s)){ avisar(); return; }
  const j = siguienteIndice(dir);
  if(j<0) return;
  ir(j, dir);
  bloquear(1100);
}
function bloquear(ms){ inicioBloqueo = performance.now(); bloqueadoHasta = inicioBloqueo + ms; }
function avisar(){
  const a = escena.querySelector('.scr:not(.sale) .aviso');
  if(a) a.textContent = 'Responde o toca “Saltar” para seguir.';
  pulso = .6; bloquear(700);
}
function actualizarEstado(){
  const s = S[actual]; if(!s) return;
  const ok = completo(s);
  flecha.hidden = siguienteIndice(1) < 0;
  flecha.classList.toggle('listo', ok && !respirando);
  flecha.setAttribute('aria-label', ok ? 'Seguir' : 'Responde o salta para seguir');
  const a = escena.querySelector('.scr:not(.sale) .aviso'); if(a && ok) a.textContent = '';
}

// Rueda del mouse / trackpad: un gesto = un paso. La inercia no cuenta como otro paso.
let acumulado = 0;
addEventListener('wheel', e => {
  const zona = e.target.closest('.scr, textarea');
  if(zona && zona.scrollHeight > zona.clientHeight + 2){
    const arriba = zona.scrollTop <= 0, abajo = zona.scrollTop + zona.clientHeight >= zona.scrollHeight - 2;
    if((e.deltaY > 0 && !abajo) || (e.deltaY < 0 && !arriba)) return; // deja que esa caja haga scroll
  }
  e.preventDefault();
  const ahora = performance.now();
  if(ahora < bloqueadoHasta){ bloqueadoHasta = Math.min(inicioBloqueo + 1800, Math.max(bloqueadoHasta, ahora + 160)); acumulado = 0; return; }
  acumulado += e.deltaY;
  if(Math.abs(acumulado) > 50){ const d = Math.sign(acumulado); acumulado = 0; mover(d); }
}, {passive:false});

// Dedo en el celular
let y0 = null;
addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, {passive:true});
addEventListener('touchend', e => {
  if(y0===null) return; const dy = y0 - e.changedTouches[0].clientY; y0 = null;
  const zona = e.target.closest('.scr');
  if(zona && zona.scrollHeight > zona.clientHeight + 2){
    const arriba = zona.scrollTop <= 0, abajo = zona.scrollTop + zona.clientHeight >= zona.scrollHeight - 2;
    if((dy > 0 && !abajo) || (dy < 0 && !arriba)) return;
  }
  if(Math.abs(dy) > 60 && performance.now() > bloqueadoHasta) mover(Math.sign(dy));
}, {passive:true});

// Teclado
addEventListener('keydown', e => {
  const campo = !!(e.target.matches && e.target.matches('input,textarea'));
  if(e.key==='Escape' && respirando){ terminarRespiro(); return; }
  if(campo){ if(e.key==='Enter' && e.target.tagName==='INPUT'){ e.preventDefault(); if(S[actual].t==='nombre') guardarNombre(); mover(1); } return; }
  if(['ArrowDown','PageDown',' '].includes(e.key)){ e.preventDefault(); if(performance.now()>bloqueadoHasta) mover(1); }
  if(['ArrowUp','PageUp'].includes(e.key)){ e.preventDefault(); if(performance.now()>bloqueadoHasta) mover(-1); }
});

/* =========================================================
   6. RESPUESTAS
   ========================================================= */
function guardarNombre(){
  const f = $('#f-nombre'); if(!f) return;
  const n = f.value.trim().replace(/\s+/g,' ');
  if(!n) return;
  R.nombre = n; guardar(); pulso = 1;
  const eco = $('#ecoNombre'); if(eco) eco.textContent = `Hola, ${n}. Lo voy a recordar.`;
}
document.addEventListener('input', e => {
  const el = e.target; const s = S[actual];
  if(el.id==='f-nombre'){ R.nombre = el.value.trim(); }
  else if(el.dataset.id){
    const id = el.dataset.id;
    if(el.dataset.parte){ R[id] = R[id] || {}; R[id][el.dataset.parte] = el.value; }
    else if(el.dataset.i!==undefined){ R[id] = R[id] || []; R[id][+el.dataset.i] = el.value; }
    else R[id] = el.value;
  }
  if(el.tagName==='TEXTAREA' && !el.classList.contains('grande')){ el.style.height='auto'; el.style.height = el.scrollHeight+'px'; }
  guardar(); actualizarEstado();
});
document.addEventListener('focusout', e => { if(e.target.id==='f-nombre') guardarNombre(); });

document.addEventListener('click', e => {
  const s = S[actual];
  const acc = e.target.closest('[data-acc]');
  if(acc){
    const a = acc.dataset.acc;
    if(a==='seguir'){ if(s.t==='nombre') guardarNombre(); mover(1); }
    if(a==='saltar'){ R[s.id+'_saltada'] = true; guardar(); mover(1); }
    if(a==='respirar') respirar();
    if(a==='reiniciar'){ R = {}; guardar(); ir(0,-1); }
    return;
  }
  const op = e.target.closest('.op');
  if(op){
    const grupo = op.parentElement;
    const multi = op.hasAttribute('aria-pressed');
    // ¿a qué respuesta pertenece? (emociones del anillo, intensidad o la pregunta actual)
    const id = op.dataset.para || s.id;
    const v = op.dataset.v;
    if(multi){
      let arr = R[id] || [];
      const max = (id===s.id && s.max) ? s.max : 99;
      if(arr.includes(v)) arr = arr.filter(x=>x!==v);
      else { if(arr.length >= max) arr = arr.slice(1); arr = arr.concat(v); }
      R[id] = arr;
      document.querySelectorAll('.op[aria-pressed]').forEach(b => { if(b.dataset.para===id) b.setAttribute('aria-pressed', arr.includes(b.dataset.v)); });
      if(s.t==='emocion' && id===s.id) tintarEmocion(arr);
    } else {
      R[id] = v;
      grupo.querySelectorAll('.op').forEach(b => b.setAttribute('aria-checked', b.dataset.v===v));
    }
    pulso = .7; guardar(); actualizarEstado(); return;
  }
  const pt = e.target.closest('.pt');
  if(pt){
    const id = pt.dataset.id, i = +pt.dataset.i, k = +pt.dataset.k;
    if(s.t==='escala' || id==='rueda'){ R[id] = R[id] || []; R[id][i] = k; } else R[id] = k;
    pt.parentElement.querySelectorAll('.pt').forEach(b => { const kk=+b.dataset.k; b.classList.toggle('lleno', s.t==='num' ? kk===k : kk<=k); b.setAttribute('aria-checked', kk===k); });
    pulso = .5; guardar(); actualizarEstado(); return;
  }
  const pal = e.target.closest('.texto-sub button');
  if(pal){
    const i = +pal.dataset.i; let arr = R[s.id] || [];
    arr = arr.includes(i) ? arr.filter(x=>x!==i) : arr.concat(i);
    R[s.id] = arr; pal.setAttribute('aria-pressed', arr.includes(i)); guardar(); actualizarEstado();
  }
});

/* Anillo de emociones alrededor de la esfera (computador) */
function armarAnillo(s){
  anillo.innerHTML = '';
  if(s.t!=='emocion' || movil) return;
  const v = R[s.id] || [];
  anillo.innerHTML = EMOCIONES.map(([n,c],i) => `<button type="button" class="op" aria-pressed="${v.includes(n)}" data-para="${s.id}" data-v="${n}" data-i="${i}" style="--c:${c}">${n}</button>`).join('');
  tintarEmocion(v);
}
function ubicarAnillo(cx, cy, R0){
  const bs = anillo.querySelectorAll('.op'); if(!bs.length) return;
  bs.forEach((b,i) => {
    const a = -Math.PI/2 + i/bs.length*Math.PI*2;
    b.style.left = (cx + Math.cos(a)*R0*1.55) + 'px';
    b.style.top = (cy + Math.sin(a)*R0*1.35) + 'px';
  });
}

/* Respiración guiada: suspiro cíclico */
let turnoResp = 0;
async function respirar(){
  const mio = ++turnoResp; respirando = true; actualizarEstado();
  const scr = escena.querySelector('.scr:not(.sale)');
  const guia = document.createElement('p'); guia.className = 'q'; guia.style.marginTop = '18px';
  const fin = document.createElement('button'); fin.className = 'link'; fin.type='button'; fin.textContent = 'Terminar la pausa'; fin.style.color='var(--gris)';
  fin.onclick = terminarRespiro;
  scr.querySelector('.acciones').replaceWith(guia); scr.appendChild(fin);
  const fases = [['Inhala por la nariz',2000,1.16],['un poco más',900,1.27],['y suelta lento por la boca',5200,.88]];
  for(let c=0;c<7;c++) for(const [t,ms,esc2] of fases){
    if(mio!==turnoResp) return;
    guia.textContent = t; respiro.desde = respiro.valor; respiro.hasta = esc2; respiro.inicio = performance.now(); respiro.dur = ms; respiro.activa = true;
    await new Promise(r => setTimeout(r, ms));
  }
  if(mio===turnoResp){ guia.textContent = 'Muy bien. Cuando quieras, seguimos.'; terminarRespiro(true); }
}
function terminarRespiro(silencio){
  turnoResp++; respirando = false; respiro.activa = false; actualizarEstado();
  if(pausaLibre){ pausaLibre = false; setTimeout(() => ir(actual, -1), silencio === true ? 2200 : 300); }
  if(silencio !== true){ const g = escena.querySelector('.scr:not(.sale) .q:last-of-type'); if(g) g.textContent = 'Cuando quieras, seguimos.'; }
  const b = [...escena.querySelectorAll('.scr:not(.sale) button.link')].find(x => x.textContent==='Terminar la pausa'); if(b) b.remove();
}

/* Pausa desde el menú: respirar en cualquier momento y volver donde estabas */
let pausaLibre = false;
$('#btnPausa').addEventListener('click', () => {
  if(respirando){ terminarRespiro(); return; }
  pausaLibre = true;
  const viejo = escena.querySelector('.scr:not(.sale)'); if(viejo){ viejo.classList.add('sale'); setTimeout(() => viejo.remove(), 650); }
  anillo.innerHTML = '';
  const d = construir({t:'respirar', cap:S[actual].cap, q:'Una pausa para ti.', sub:'La esfera marca el ritmo: dos inhalaciones por la nariz y una exhalación larga por la boca.'});
  escena.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in')));
  obj = movil ? {x:.5, y:.33, s:.8, d:0} : {x:.34, y:.5, s:.92, d:0};
  setTimeout(respirar, 450);
});
$('#flecha').addEventListener('click', () => mover(1));

/* =========================================================
   7. LA ESFERA DE PUNTOS
   ========================================================= */
const cv = $('#c'), ctx = cv.getContext('2d');
let W=0, H=0, N=0, P=null, POS=null, movil = innerWidth < 760, pulso = 0;
const respiro = {activa:false, desde:1, hasta:1, inicio:0, dur:1, valor:1};
const cursor = {x:-999, y:-999, on:false};
addEventListener('pointermove', e => { cursor.x=e.clientX; cursor.y=e.clientY; cursor.on=true; }, {passive:true});
addEventListener('touchmove', e => { const t=e.touches[0]; if(t){ cursor.x=t.clientX; cursor.y=t.clientY; cursor.on=true; } }, {passive:true});
document.addEventListener('pointerleave', () => cursor.on=false);

const hex = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
// Paletas por capítulo (del borde pálido al núcleo intenso)
const PAL = [
  ['#E3E8FA','#C6D3F7','#B6BEF2','#D9B2EE','#F1A7C7','#9A8CF0','#6A61DF','#3F35B3'],
  ['#FFF2C6','#FFE08A','#FFC777','#FCA67B','#F58A86','#EC6E87','#D8567F','#B4426C'],
  ['#FFF5BF','#FCE07F','#D2ECF7','#A3DAF2','#76C2EE','#559DE5','#3A6FD4','#2A46AA'],
  ['#EFF8D6','#D3EFA8','#AEE095','#86D0A1','#62BEB0','#45A2BD','#3A7BBE','#2E56A3'],
  ['#E8F4F2','#C4E8E3','#A2D5E8','#9AB5EE','#A497EA','#8B78DF','#6B57CD','#4A38A5'],
  ['#FBD9E3','#F5B3C8','#EE8FB0','#E4769F','#CB6DB8','#A35FC9','#7D4CC2','#5634A6'],
  ['#FFF0B5','#FFD178','#FF9C79','#F2789F','#B888E7','#7CA3EF','#5EC3BE','#55B066'],
  ['#E6F5D8','#BCE4A3','#8CD2B3','#78B5E9','#9B94EB','#E398C7','#F6B588','#F3D46A'],
  ['#FFF0B5','#FFD178','#FF9C79','#F2789F','#B888E7','#7CA3EF','#5EC3BE','#55B066'],
].map(p => p.map(hex));
let paleta = PAL[0].map(c => c.slice()), paletaObj = PAL[0];
function tintarEmocion(arr){
  if(!arr || !arr.length){ paletaObj = PAL[6]; return; }
  const cols = arr.map(n => hex((EMOCIONES.find(e=>e[0]===n)||['','#B888E7'])[1]));
  paletaObj = Array.from({length:8}, (_,i) => {
    const c = cols[i % cols.length], t = i/7;
    return t < .5 ? c.map(v => mix(255, v, .25 + t*1.4)) : c.map(v => v * (1.1 - (t-.5)*.9));
  });
}

function preparar(){
  movil = innerWidth < 760;
  const dpr = Math.min(devicePixelRatio||1, 2);
  W = innerWidth; H = innerHeight; cv.width = W*dpr; cv.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
  N = movil ? 6500 : 13000;
  P = new Float32Array(N*7); POS = new Float32Array(N*3);
  for(let i=0;i<N;i++){
    const y = Math.random()*2-1, r = Math.sqrt(1-y*y), a = Math.random()*Math.PI*2;
    // 72% en la superficie, 28% en el interior: la esfera se ve llena
    const d = Math.random() < .72 ? .96 + Math.random()*.06 : Math.cbrt(Math.random())*.95;
    P[i*7]=Math.cos(a)*r*d; P[i*7+1]=y*d; P[i*7+2]=Math.sin(a)*r*d;
    P[i*7+3]=Math.random(); P[i*7+4]=Math.random(); P[i*7+5]=Math.random(); P[i*7+6]=d;
  }
  if(actual >= 0) armarAnillo(S[actual]);
}
addEventListener('resize', preparar);

// Posición del avatar según el tipo de pantalla
const est = {x:.34, y:.5, s:.5, d:0};
let obj = {x:.34, y:.5, s:1, d:0};
function objetivoAvatar(s){
  const t = s.t;
  if(movil){
    obj = {x:.5, y:.31, s:.7, d:0};
    if(t==='capitulo') obj = {x:.5, y:.5, s:1, d:1};
    if(t==='voz' || t==='respiro' || t==='respirar' || t==='final') obj = {x:.5, y:.33, s:.85, d:0};
  } else {
    obj = {x:.34, y:.5, s:.95, d:0};
    if(t==='voz' || t==='respiro' || t==='final') obj = {x:.34, y:.5, s:1.05, d:0};
    if(t==='capitulo') obj = {x:.5, y:.5, s:1.1, d:1};
    if(t==='emocion') obj = {x:.34, y:.5, s:.6, d:0};
    if(t==='rueda' || t==='resumen') obj = {x:.32, y:.5, s:.5, d:0};
  }
  if(t!=='emocion') paletaObj = PAL[s.cap];
}

// Pequeñas bolas de la rueda de la vida alrededor de la esfera
const RUEDA_PTS = Array.from({length:8}, () => Array.from({length:170}, () => { const a=Math.random()*Math.PI*2, r=Math.sqrt(Math.random()); return [Math.cos(a)*r, Math.sin(a)*r]; }));

const grupos = Array.from({length:16}, () => []);
function cuadro(ms){
  const t = reduce ? 0 : ms/1000;
  const v = reduce ? 1 : .055;
  for(const k in est) est[k] = mix(est[k], obj[k], v);
  for(let i=0;i<8;i++) for(let c=0;c<3;c++) paleta[i][c] = mix(paleta[i][c], paletaObj[i][c], .04);
  pulso *= .94;
  if(respiro.activa){ const q = clamp((performance.now()-respiro.inicio)/respiro.dur, 0, 1); respiro.valor = mix(respiro.desde, respiro.hasta, ease(q)); }
  else respiro.valor = mix(respiro.valor, 1, .05);

  const R0 = Math.min(W,H) * (movil ? .3 : .27) * est.s * respiro.valor * (1 + pulso*.07);
  let cx = est.x*W, cy = est.y*H;
  if(cursor.on && !reduce){ cx += (cursor.x-cx)*.03; cy += (cursor.y-cy)*.03; }
  ubicarAnillo(cx, cy, R0);
  const ay = t*.16, ax = .35 + Math.sin(t*.27)*.16;
  const ca=Math.cos(ay), sa=Math.sin(ay), cb=Math.cos(ax), sb=Math.sin(ax);
  const d = est.d, tam = clamp(R0/200, .8, 1.35);
  const col = paleta.map(c => `rgb(${c[0]|0},${c[1]|0},${c[2]|0})`);
  for(const g of grupos) g.length = 0;

  for(let i=0;i<N;i++){
    const j=i*7, x=P[j], y=P[j+1], z=P[j+2];
    const n = (Math.sin(1.2*x + t*.55 + 1.3*Math.sin(1.4*y + t*.35)) + Math.sin(1.6*y - t*.45 + 1.2*Math.sin(1.3*z + t*.25)) + Math.sin(1.9*z + t*.5 + Math.sin(1.7*x - t*.3)))/3;
    const f2 = Math.sin(4.1*x + 3.7*y - t*.9) * Math.sin(3.3*z - t*.7) * .05;
    const r = 1 + (.24*n + f2) * P[j+6];
    const x1 = x*ca + z*sa, z1 = -x*sa + z*ca, y2 = y*cb - z1*sb, z2 = y*sb + z1*cb;
    const p = 1/(1 - z2*.32);
    let px = cx + x1*R0*r*p, py = cy + y2*R0*r*p;
    if(d > .001){
      const e = ease(clamp(d*1.5 - P[j+5]*.5, 0, 1));
      const tx = P[j+3]*(W+80) - 40 + Math.sin(t*.4 + i)*5;
      const ty = H*(.52 + .2*Math.sin(P[j+3]*3.4 + t*.18)) + (P[j+4]+P[j+5]-1)*H*.3 + Math.cos(t*.35 + i*.7)*5;
      px = mix(px, tx, e); py = mix(py, ty, e);
    }
    if(cursor.on && !reduce){
      const dx=px-cursor.x, dy=py-cursor.y, dd=dx*dx+dy*dy;
      if(dd < 12100 && dd > .01){ const q=Math.sqrt(dd), f=(1-q/110)**2*18; px+=dx/q*f; py+=dy/q*f; }
    }
    const sh = clamp(.16 + .6*z2 + .75*n + (P[j+6] < .9 ? .12 : 0), 0, .999);
    const g = (z2 < 0 && P[j+6] > .9 ? 0 : 8) + ((sh*8)|0);
    grupos[g].push(i);
    POS[i*3]=px; POS[i*3+1]=py; POS[i*3+2]=(.9 + 1.1*(z2+1)/2)*tam*(1 + d*.1);
  }
  ctx.clearRect(0,0,W,H);
  for(let g=0; g<16; g++){
    const L = grupos[g]; if(!L.length) continue;
    ctx.globalAlpha = (g < 8 ? .2 + d*.4 : .92) * (1 - d*.12);
    ctx.fillStyle = col[g%8];
    for(const i of L){ const s=POS[i*3+2]; ctx.fillRect(POS[i*3]-s/2, POS[i*3+1]-s/2, s, s); }
  }
  // Rueda de la vida: 8 bolas de puntos que crecen con cada respuesta
  const sAct = S[actual];
  if(sAct && (sAct.t==='rueda' || sAct.t==='resumen') && d < .2){
    const vals = R.rueda || [];
    ctx.font = '13px Belleza, Optima, sans-serif'; ctx.textAlign = 'center';
    AREAS.forEach(([nom,c],k) => {
      const a = -Math.PI/2 + k/8*Math.PI*2, dist = R0*2.15;
      const bx = cx + Math.cos(a)*dist, by = cy + Math.sin(a)*dist;
      const val2 = vals[k] || 0, rr = 6 + val2*4.2;
      ctx.fillStyle = c; ctx.globalAlpha = val2 ? .9 : .35;
      RUEDA_PTS[k].forEach(([u,w],m) => { if(m < 40 + val2*13) ctx.fillRect(bx + u*rr + Math.sin(t+m)*.6, by + w*rr, 1.6, 1.6); });
      ctx.globalAlpha = 1; ctx.fillStyle = '#8c8c8c'; ctx.fillText(nom, bx, by + rr + 16);
    });
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(cuadro);
}

/* =========================================================
   8. EMPEZAR
   ========================================================= */
preparar();
ir(0, 1);
requestAnimationFrame(cuadro);
}
