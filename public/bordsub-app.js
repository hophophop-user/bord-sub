// Bòrd Sub : trouver une aide, vérifier son éligibilité, savoir combien demander, repartir avec sa feuille de route
const GP="M87 22L61.5 42L44.5 59L28.5 80.5L14 105.5L.5 147L0 203.5L117 810L129 854.5L146.5 889L160.5 907.5L177.5 924.5L203 944.5L228.5 957.5L265.5 968.5L293.5 973L318 973L333.5 969.5L350 968.5L590.5 919.5L643 901.5L663 891L697.5 868L741 825L755 806L780 760.5L794 724.5L803 692.5L811 651.5L811.5 635L815.5 615.5L815.5 567L811.5 547.5L811.5 527L798 454.5L786 414L772 378L749 332L730.5 303.5L715 283L678 246L640.5 218L607 201L582 191L548.5 182.5L522 178L469.5 177.5L454 181L437.5 182L214 225L203 224.5L197 219.5L192.5 206L153.5 4.5L147 0L129 3L112.5 9Z";
const gimic=(color,h)=>`<svg class="gimic" viewBox="0 0 816 973.5" width="${Math.round(h*816/973.5)}" height="${h}" aria-hidden="true"><path d="${GP}" fill="${color}"/></svg>`;
const C={nuit:'#10243F',creme:'#F5F2EA',prune:'#6B3FA0'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MOIS=['JANV.','FÉVR.','MARS','AVR.','MAI','JUIN','JUIL.','AOÛT','SEPT.','OCT.','NOV.','DÉC.'];
const MOISL=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const today=(()=>{const d=new Date();d.setHours(0,0,0,0);return d;})();
const parse=iso=>{if(!iso)return null;const [y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d);};
const days=iso=>{const d=parse(iso);return d?Math.round((d-today)/864e5):null;};
const fmtDate=iso=>{const d=parse(iso);return d?`${String(d.getDate()).padStart(2,'0')} ${MOIS[d.getMonth()]} ${d.getFullYear()}`:'';};

let DB={aides:[],departements:[]};
const store={get(k,d){try{const v=localStorage.getItem('bordsub:'+k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('bordsub:'+k,JSON.stringify(v));}catch(e){}}};// Les anciennes données (dossiers, structure) restent dans S sans être lues ni effacées.
let S=Object.assign({dep:null,profil:null,projets:[],routes:{}},store.get('state',{}));
S.routes=S.routes||{};
const save=()=>store.set('state',S);

const PROFILS=[['artiste','Artiste ou groupe','en solo ou à plusieurs'],['compagnie','Compagnie ou ensemble','spectacle, théâtre musical, orchestre'],['lieu','Association ou lieu','salle, café-concert, école, collectivité'],['festival','Festival','une ou plusieurs éditions par an'],['label','Label, producteur, éditeur','disque, spectacle, tournée, édition'],['compositeur','Compositeur·rice','écriture, commande d\'œuvre']];
const PROJETS=[['spectacle','Créer un spectacle','création, reprise, résidence',/scéni|spectacle|résidence|création \/ production|création \(/i],['disque','Enregistrer un disque','production, édition, promotion',/phonograph|enregistr|disque|édition|promotion/i],['tournee','Partir en tournée','en France ou à l\'étranger',/export|tournée|diffusion|déplacement|international/i],['festival','Organiser un festival','une édition ou une saison',/festival|saison/i],['composer','Composer une œuvre','commande, écriture, bande originale',/compos|commande|écriture|auteur|bande originale|musique originale/i],['video','Faire un clip ou une vidéo','audiovisuel, musique à l\'image',/audiovisuel|image|clip|vidéo/i],['lieu','Faire vivre un lieu','programmation, équipement, travaux',/lieux|salle|investissement/i],['mediation','Mener des actions culturelles','écoles, santé, territoire rural',/\beac\b|territoire|amateur/i],['structurer','Se former, se structurer','emploi, formation, fonctionnement',/structur|formation|emploi|développement|accompagnement|fonctionnement|transition|innovation|crédit/i]];

function statusOf(a){
  const s=(a.statut||'').toLowerCase(), n=days(a.prochaine_date_limite);
  if(a.actif==='non'||s.startsWith('fermé')||s.startsWith('clôturé'))return {k:'fermee',w:'Fermée pour l\'instant'};
  const ouv=s.match(/^ouverture le (\d{2})\/(\d{2})\/(\d{4})/);
  if(s.startsWith('ouverture le')&&!(ouv&&days(`${ouv[3]}-${ouv[2]}-${ouv[1]}`)<=0)){return {k:'perm',w:'Ouvre le '+s.replace('ouverture le ','').split(' ')[0],n};}
  if(n!==null&&n>=0&&n<=14)return {k:'bientot',w:n===0?'Ferme aujourd\'hui':`dans ${n} jour${n>1?'s':''}`,n};
  if(n!==null&&n>14)return {k:'ouverte',w:`dans ${n} jours`,n};
  if(s.startsWith('permanent')||s.startsWith('automatique'))return {k:'perm',w:'Commissions régulières'};
  if(n!==null&&n<0)return {k:'verif',w:'Date passée, à vérifier'};
  return {k:'verif',w:'Calendrier à vérifier'};
}
const ICON={ouverte:'<svg width="8" height="8"><circle cx="4" cy="4" r="3.5" fill="currentColor"/></svg>',bientot:'<svg width="10" height="9"><path d="M5 0L10 9H0z" fill="#E3A21A"/></svg>',fermee:'<svg width="8" height="8"><rect width="8" height="8" fill="currentColor"/></svg>',perm:'<svg width="10" height="10"><circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',verif:'<svg width="10" height="10"><circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/></svg>'};
const stHTML=st=>`<span class="st ${st.k}">${ICON[st.k]}${esc(st.w)}</span>`;
const barHTML=st=>st.n!=null&&st.n>=0&&(st.k==='bientot'||st.k==='ouverte')?`<div class="bar ${st.k}"><i style="width:${Math.max(6,Math.min(100,100*(1-st.n/45)))}%"></i></div>`:'';
const REGS=()=>new Set(DB.departements.map(d=>d.region));
const orgName=a=>a.organisme==='Région'?'Région '+a.region:a.organisme==='DRAC'?(REGS().has(a.region)?'DRAC '+a.region:'DRAC (national)'):a.organisme;
const FAMILLES=()=>{const n={};DB.aides.forEach(a=>{n[a.organisme]=(n[a.organisme]||0)+1;});const O=['Adami','Spedidam','Sacem','SCPP','SPPF','CNM'],fin=['DRAC','Région'],k=Object.keys(n);return [...O.filter(x=>n[x]),...k.filter(x=>!O.includes(x)&&!fin.includes(x)),...fin.filter(x=>n[x])];};
const depObj=c=>DB.departements.find(d=>d.code===c);
function aidesDuDep(code){return DB.aides.filter(a=>!a.departements.length||a.departements.includes(code));}// sans département : aides nationales seulement
// Classement relu aide par aide : à qui elle s'adresse, pour quel projet. « * » = appel ouvert à plusieurs profils ou projets.
// Une aide absente d'ici (ajoutée plus tard à la base) est classée d'après son type de projet et ses bénéficiaires.
const LP={a:'artiste',c:'compagnie',l:'lieu',f:'festival',p:'label',o:'compositeur'},LJ={s:'spectacle',d:'disque',t:'tournee',f:'festival',o:'composer',v:'video',l:'lieu',e:'mediation',x:'structurer'};
const CLASSEMENT={};
`ADA:1 a x;2,3 ac d;4 cp st;5 a dsv;6 cp t;7,12 a s;8,9 cp s;10,11 a v
SPE:1,2 cp st;3,10,11 f f;4 cp t;5 cp os;6 cp v;7,9 l x;8 l s;12 lc e;13 lf x;14 p v;15 cp st;16 l t
SAC:1 oa x;2,33 oa d;3 clf os;4 cp s;5,6 o ov;7 op ov;8,9,21 p ov;10,22,23,24 p v;11,12,13 p x;14,15 f f;16 c st;17,19,20 clo eo;18,28 l x;25 cp st;26,27 lcf os;29,32 l l;30 l sl;31 o o;34,35 cp s;36 cp t;37 o x;38 lo oe;39 l le;40 ao o
CNM:1,2,4 p d;3 p v;5 cp st;6 cp s;7 cplf st;8,11,12,15 l l;9 p t;10 f f;13 lf l;14 lfp lx;16,17 o o;18,19,20 p x;21,22,34,35,36 l x;23 ap t;24,25,26,27,28,29 apc t;30,31,32,33 pl x;37,38 clfp x;39 clfp st;40 * *
DRA:56 o o;57 clp s;58 l ol;59,67 l e;60,62 l l;61 l lx;63,64,66 * *;65 clfp x
REG:1,2,14,20,23,24,32,34,82 ac s;3,21 c x;44 c s;4,11,17,18,29,36,52,53,56,57,64,71 l l;5,22 lp tl;6,86 lp x;7,15,26,31,45,49,55,63,69,77,85 f f;8 lc et;9,51 p d;10,33,67 c x;12,13,65,66,87 l x;16,73 l ls;19 c s;62 ac sx;25,35,37,41,78 ac t;27 l l;28 l el;30,59 aclfp x;38 lc e;39 cfl stf;40,58 lfc xl;42 l lf;43 lcf x;46 pl dvtx;47 lc s;48 acl t;50,75 lp lx;54 acp s;60,76,88 * *;61 acp std;68 aco sot;70 l e;72 pa dv;74 alp sx;79 acl sdv;80 acfl tf;81 a t;83 c x;84 acl t;89 clp x;90 lp x;91 lp x
SCP:1 p d;2 p v;3 p dt;4 p d;5 pa x;6 p d
SPP:1,2 p d;3 p v;4 p d;5 p d;6 p dt;7 p d
EUR:1 clfp tse;2 aco tox;3 clf os;4 acplf x;5 clp x;6 * *`.split('\n').forEach(li=>{const [org,reste]=li.split(':');reste.split(';').forEach(g=>{const [ids,p,j]=g.split(' ');ids.split(',').forEach(n=>{CLASSEMENT[org+'-'+n.padStart(3,'0')]=[p==='*'?null:[...p].map(x=>LP[x]),j==='*'?null:[...j].map(x=>LJ[x])];});});});
const RE_PROFIL={artiste:/artiste|groupe|musicien/i,compagnie:/compagnie|ensemble|équipes? artistique|producteur de spectacle/i,lieu:/lieu|salle|association|collectivité|établissement|école|organisme/i,festival:/festival/i,label:/label|producteur|éditeur|phonographique/i,compositeur:/composit|auteur/i};
function classer(a){if(a._cl)return a._cl;let c=CLASSEMENT[a.id];
 if(!c&&/^ADSV/.test(a.programme))c=[['artiste','compagnie'],['spectacle']];
 if(!c&&a.organisme==='DRAC'&&/^Soutien aux festivals/.test(a.programme))c=[['festival'],['festival']];
 if(!c){const p=Object.keys(RE_PROFIL).filter(k=>RE_PROFIL[k].test(a.beneficiaires||'')),j=PROJETS.filter(x=>x[3].test(a.type_projet||'')).map(x=>x[0]);c=[p.length?p:null,j.length?j:null];}
 return a._cl=c;}
// Le projet choisi donne aussi un rôle : une association ou un artiste qui organise un festival voit les aides aux festivals.
const ROLE={festival:'festival',composer:'compositeur',lieu:'lieu'};
const okProfil=(a,v=S.profil)=>{const [c,j]=classer(a);return !v||!c||c.includes(v)||S.projets.some(p=>ROLE[p]&&c.includes(ROLE[p])&&j&&j.includes(p));};
const okProjets=(a,L=S.projets)=>{const c=classer(a)[1];return !L.length||!c||L.some(p=>c.includes(p));};
// Recherche : tous les mots doivent être présents, sans tenir compte des accents ni du pluriel, avec quelques synonymes du métier
const SYN=[['disque','album','ep','phono','enregistrement'],['clip','video','audiovisuel'],['concert','spectacle','diffusion','live'],['tournee','diffusion','export','mobilite'],['ecole','eac','eleve'],['salle','lieu'],['compositeur','composition','composer'],['etranger','international','export']];
const okTexte=(a,q)=>{if(!q)return true;const mots=sansAcc([a.programme,a.description,a.type_projet,a.beneficiaires,a.conditions_cles,orgName(a)].join(' ')).split(/[^a-z0-9]+/);
 return q.split(/[^a-z0-9]+/).filter(m=>m.length>1&&!/^(de|du|des|la|le|les|un|une|et|en|pour|au|aux|sur|mon|ma|mes)$/.test(m)).every(m=>{const b=m.length>3?m.replace(/[sx]$/,''):m,G=[b,...SYN.filter(g=>g.includes(b)).flat()];return G.some(x=>mots.some(w=>x.length<3?w===x:w.startsWith(x)));});};
const dlLab=a=>!a.prochaine_date_limite?'Sans date fixe':(days(a.prochaine_date_limite)<0?'Dernière date connue : ':'Ferme le ')+fmtDate(a.prochaine_date_limite).toLowerCase();
const sansAcc=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const verifLe=()=>DB.aides.map(a=>a.date_derniere_verification||'').sort().pop().split('-').reverse().join('/');
function sortAides(list){const rank=a=>{const st=statusOf(a);return st.k==='fermee'?3e6:(st.n!=null&&st.n>=0?st.n:(st.k==='perm'?1e6:2e6)+(classer(a)[1]?0:5e5));};return list.slice().sort((x,y)=>rank(x)-rank(y));}


/* ---------- Contact, site et réseaux de HopHopHop ---------- */
const CONTACT={nom:'HopHopHop',email:'contact@hophophop-conseil.fr',tel:'',rdv:''};
const SITE='https://hophophop-conseil.fr/';
const RESEAUX=[['Instagram','https://www.instagram.com/hophophop_consulting/'],['Facebook','https://www.facebook.com/hophophop.consulting'],['LinkedIn','https://www.linkedin.com/in/jeff-bonnier/']];
const court=u=>u.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');
const PRUDENCE='HopHopHop essaie de tenir toutes les aides à jour, mais il peut y avoir des oublis ou des erreurs. Avant de déposer, vérifiez toujours sur le site du financeur.';
const suivre=site=>`<nav class="suivre" aria-label="HopHopHop en ligne">${(site?[['Site web',SITE],...RESEAUX]:RESEAUX).map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</nav>`;

/* ---------- Menus ---------- */
let NAVK='';
const MENU=[['accueil','Accueil','accueil'],['resultats','Trouver une aide','aides'],['mes-routes','Mes feuilles de route','routes']];
const filet='<div class="filet"><i></i><i></i><i></i><i></i><i></i></div>';
const liens=(M,active)=>M.map(([h,l,k])=>`<a href="#${h}" ${active===k?'class="on" aria-current="page"':''}>${l}</a>`).join('');
function nav(active){NAVK=active;
  return `${filet}<header class="topnav"><div class="wrap"><a class="brand" href="#accueil">${gimic(C.nuit,26)}Bòrd Sub</a><nav class="navlinks" aria-label="Navigation">${liens(MENU,active)}</nav></div></header>`;}
function tabbar(active){
  document.getElementById('tabbar').innerHTML=[['accueil','Accueil','accueil'],['resultats','Aides','aides'],['mes-routes','Feuilles de route','routes']].map(([h,l,k])=>`<a href="#${h}" ${k===active?'class="on" aria-current="page"':''}>${k===active?gimic(C.creme,18):'<span class="ring"></span>'}${l}</a>`).join('');
  document.body.classList.add('has-tabbar');
}
function footer(){return `<footer>${filet}<div class="wrap"><span class="brand">${gimic(C.creme,20)}Bòrd Sub</span><span>Un service HopHopHop · gratuit et sans compte · sources officielles relues chaque mois</span>${suivre(true)}<p class="prudence">${PRUDENCE}</p></div></footer>`;}

/* ---------- Accueil ---------- */
function vAccueil(){
  NAVK='accueil';const dep=S.dep, list=sortAides(aidesDuDep(dep)).filter(a=>{const st=statusOf(a);return st.k==='bientot'||st.k==='ouverte';}).slice(0,4), d=dep?depObj(dep):null;
  return `<div class="hero">${filet}
  <div class="wrap topin"><a class="brand" href="#accueil">${gimic(C.creme,28)}Bòrd Sub</a><nav class="navlinks" aria-label="Navigation">${liens(MENU,'accueil')}</nav></div>
  <div class="wrap hero-grid"><div><div class="pills"><span class="pill">GRATUIT</span><span class="pill">SANS COMPTE</span><span class="pill">RELU CHAQUE MOIS</span></div>
  <h1>Quelles aides pour votre musique&nbsp;?</h1><p class="lead">Trouvez la bonne subvention, vérifiez si vous y avez droit, sachez combien demander. Vous repartez avec une feuille de route pour monter votre dossier.</p>
  <form class="herosearch" id="hsearch" role="search"><label for="hq">Vous savez déjà ce que vous cherchez ?</label><div><input id="hq" type="search" placeholder="festival, disque, résidence…"><button class="btn btn-ghost-dark" type="submit">Chercher</button></div></form></div>
  ${qStep1()}</div><div class="filigrane">${gimic(C.creme,430).replace('class="gimic"','class="gimic" style="width:100%;height:auto"')}</div></div>
  <section class="band" id="comment"><div class="wrap"><div class="eyebrow">Comment ça marche</div>
  <div class="how quatre"><article><span class="n">01</span><h3>Trouver la bonne aide</h3><p class="muted">Trois questions sur vous et votre projet. Vous voyez les aides à regarder en premier.</p></article><article><span class="n">02</span><h3>Suis-je éligible&nbsp;?</h3><p class="muted">Quelques questions, oui ou non, avant de passer du temps sur un dossier.</p></article><article><span class="n">03</span><h3>Combien demander&nbsp;?</h3><p class="muted">Vous indiquez vos dépenses, le calcul se fait avec les règles du financeur.</p></article><article><span class="n">04</span><h3>Votre feuille de route</h3><p class="muted">Les documents qui manquent, ce qu'il reste à faire et quand. À garder en PDF.</p></article></div></div></section>
  <section class="band creme"><div class="wrap"><div class="sechead"><div><div class="eyebrow">${d?esc(d.nom+' ('+d.code+') · '+d.region):'Aides nationales'}</div><h2>Ça ferme bientôt</h2></div><a class="linkarrow" href="#resultats">Voir toutes les aides →</a></div>
  <div class="dl">${list.map(dlRow).join('')}</div></div></section>
  <section class="band" id="financeurs"><div class="wrap"><div class="eyebrow">Les financeurs suivis</div>
  <div class="stats"><div><b>${DB.aides.length}</b><span class="muted">aides recensées</span></div><div><b>${DB.departements.length}</b><span class="muted">départements</span></div><div><b>${FAMILLES().length}</b><span class="muted">familles de financeurs</span></div></div>
  <div class="orgs">${FAMILLES().map(o=>`<span>${esc(o==='Région'?'Conseils régionaux':o)}</span>`).join('')}</div></div></section>
  ${lienContact()?`<section class="band creme"><div class="wrap">${ctaHTML()}</div></section>`:''}${footer()}`;
}
function dlRow(a){const st=statusOf(a),d=parse(a.prochaine_date_limite);return `<a class="dlrow" href="#aide-${a.id}"><div class="date"><b>${String(d.getDate()).padStart(2,'0')}</b><small>${MOIS[d.getMonth()]}</small></div><div style="min-width:0"><div class="org">${esc(orgName(a))}</div><div class="t">${esc(a.programme)}</div></div><div class="m mono muted" style="font-size:13px">${esc(shortMontant(a))}</div><div class="cd">${stHTML(st)}${barHTML(st)}</div></a>`;}
function shortMontant(a){let m=(a.montant_resume||'').replace(/^Indicatif\s*:\s*/i,'').split(/\.\s/)[0];return m.length>52?m.slice(0,50).replace(/[ ,;.(]+\S*$/,'')+'…':m;}

let RETOUR=false;// vrai quand on modifie une réponse depuis la liste des aides
function qStep1(){
  const d=S.dep?depObj(S.dep):null;
  return `<form class="qcard" id="q1form" autocomplete="off"><div class="qhead"><span class="eyebrow">Étape 1 sur 3</span><span class="demo">30 SECONDES</span></div><div class="progress"><i class="on"></i><i></i><i></i></div>
  <h2>Où êtes-vous installé·e&nbsp;?</h2>
  <div class="field"><label for="depInput" class="demo" style="display:block;margin-bottom:6px">VOTRE DÉPARTEMENT</label><input id="depInput" placeholder="Nom ou numéro, ex. 34" value="${d?esc(d.code+' · '+d.nom):''}" aria-autocomplete="list"><div class="suggest" id="sugg" hidden></div></div>
  <div class="quick">${['34','31','75','69','33'].map(c=>{const x=depObj(c);return x?`<button type="button" class="chip" data-dep="${c}" aria-pressed="${S.dep===c}">${c} · ${esc(x.nom)}</button>`:'';}).join('')}</div>
  <button class="btn btn-primary" type="submit" id="q1next">${RETOUR?'Enregistrer et revenir à mes aides':'Continuer →'}</button><p class="aierr" id="q1err" role="alert" hidden>Choisissez votre département dans la liste.</p>
  <span class="muted" style="font-size:14px">Ensuite : qui vous êtes, puis votre projet.</span></form>`;
}
function bindQ1(){
  const hs=document.getElementById('hsearch');if(hs)hs.addEventListener('submit',e=>{e.preventDefault();F.q=hs.querySelector('#hq').value.trim();location.hash='resultats';});
  const f=document.getElementById('q1form');if(!f)return;const inp=f.querySelector('#depInput'),sg=f.querySelector('#sugg');
  const pick=c=>{S.dep=c;save();const d=depObj(c);inp.value=c+' · '+d.nom;sg.hidden=true;f.querySelector('#q1err').hidden=true;f.querySelectorAll('[data-dep]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.dep===c));};
  inp.addEventListener('input',()=>{const q=inp.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');if(!q){sg.hidden=true;return;}
    const m=DB.departements.filter(d=>d.code.toLowerCase().startsWith(q)||d.nom.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').includes(q)).slice(0,8);
    sg.innerHTML=m.map(d=>`<button type="button" data-c="${d.code}"><span><b class="mono">${d.code}</b> · ${esc(d.nom)}</span><span class="muted" style="font-size:13px">${esc(d.region)}</span></button>`).join('')||'<div style="padding:12px 16px" class="muted">Aucun département trouvé</div>';sg.hidden=false;});
  sg.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){pick(b.dataset.c);f.querySelector('#q1next').focus();}});
  inp.addEventListener('focus',()=>inp.select());
  inp.addEventListener('keydown',e=>{const b=sg.querySelector('button');if(e.key==='ArrowDown'&&!sg.hidden&&b){e.preventDefault();b.focus();}else if(e.key==='Escape')sg.hidden=true;});
  sg.addEventListener('keydown',e=>{const b=document.activeElement;if(e.key==='ArrowDown'&&b.nextElementSibling){e.preventDefault();b.nextElementSibling.focus();}else if(e.key==='ArrowUp'){e.preventDefault();(b.previousElementSibling||inp).focus();}else if(e.key==='Escape'){sg.hidden=true;inp.focus();}});
  f.querySelectorAll('[data-dep]').forEach(b=>b.addEventListener('click',()=>pick(b.dataset.dep)));
  f.addEventListener('submit',e=>{e.preventDefault();
    if(!sg.hidden){const b=sg.querySelector('[data-c]');if(b)pick(b.dataset.c);}// Entrée valide la première proposition
    const d=S.dep&&depObj(S.dep);if(!d||inp.value!==d.code+' · '+d.nom){f.querySelector('#q1err').hidden=false;inp.focus();return;}
    location.hash=RETOUR?'resultats':'q2';});
}

/* ---------- Questionnaire 2 et 3 ---------- */
function vQuiz(step){
  const d=S.dep?depObj(S.dep):null;NAVK='aides';
  const multi=step===3, opts=step===2?PROFILS:PROJETS, sel=step===2?(S.profil?[S.profil]:[]):S.projets;
  return `${filet}<header class="topnav"><div class="wrap"><a class="brand" href="#accueil">${gimic(C.nuit,26)}Bòrd Sub</a><a href="#q1" class="muted" style="margin-left:auto;font-weight:500">${d?`${esc(d.nom)} (${d.code}) · modifier`:'Choisir mon département'}</a></div></header>
  <div class="wrap"><div class="quiz"><div class="qhead"><span class="eyebrow">Étape ${step} sur 3</span><span class="demo">${step===2?'ENCORE 1 QUESTION APRÈS':'DERNIÈRE QUESTION'}</span></div><div class="progress"><i class="on"></i><i class="on"></i><i class="${step===3?'on':''}"></i></div>
  <h1>${step===2?'Vous êtes…':'Votre projet'}</h1><p class="muted" style="margin:0;font-size:18px">${step===2?'Choisissez ce qui vous décrit le mieux. Vous pourrez changer plus tard.':'Choisissez-en au moins un pour savoir par où commencer.'}</p>
  <div class="choices" role="group" aria-label="${step===2?'Profil':'Projet'}">${opts.map(o=>{const on=sel.includes(o[0]);return `<button type="button" class="choice" data-v="${o[0]}" aria-pressed="${on}"><span class="ch-top">${gimic(on?C.creme:C.nuit,22)}<span class="ck"></span></span><b>${esc(o[1])}</b><span class="d">${esc(o[2])}</span></button>`;}).join('')}</div>
  <div class="quiznav"><a class="linkbtn" href="#${RETOUR?'resultats':step===2?'q1':'q2'}" style="text-decoration:none">← Retour</a><a class="btn btn-primary" href="#${step===2&&!RETOUR?'q3':'resultats'}">${RETOUR?'Revenir à mes aides':step===2?'Continuer →':'Voir mes aides →'}</a></div></div></div>`;
}
function bindQuiz(step){
  document.querySelectorAll('.choice').forEach(b=>b.addEventListener('click',()=>{const v=b.dataset.v;
    if(step===2){S.profil=S.profil===v?null:v;}else{S.projets=S.projets.includes(v)?S.projets.filter(x=>x!==v):[...S.projets,v];}
    save();render(true);}));
}

/* ---------- Résultats ---------- */
const F0=()=>({statut:new Set(['ouverte','bientot','perm','verif']),org:new Set(),q:'',shown:12});
let F=F0(),FOPEN=false;
function vResultats(){
  const dep=S.dep,d=dep?depObj(dep):null,base=aidesDuDep(dep),q=sansAcc(F.q.trim());
  const dispo=new Set(base.map(orgName));F.org=new Set([...F.org].filter(o=>dispo.has(o)));// un financeur d'une autre région ne bloque plus la liste
  const kSt=a=>{const k=statusOf(a).k;return k==='verif'?'perm':k;};
  const T={profil:a=>okProfil(a),proj:a=>okProjets(a),statut:a=>!F.statut.size||F.statut.has(kSt(a)),org:a=>!F.org.size||F.org.has(orgName(a)),q:a=>okTexte(a,q)};
  // chaque nombre dit combien d'aides on verrait en cochant la case, compte tenu des autres filtres
  const sauf=x=>base.filter(a=>Object.keys(T).every(k=>k===x||T[k](a)));
  const list=sortAides(base.filter(a=>Object.values(T).every(f=>f(a)))),bPf=sauf('profil'),bPj=sauf('proj'),bSt=sauf('statut'),bOr=sauf('org');
  const orgs={};base.forEach(a=>{orgs[orgName(a)]=0;});bOr.forEach(a=>{orgs[orgName(a)]++;});
  const nf=(S.profil?1:0)+S.projets.length+F.org.size+(F.statut.size!==4||F.statut.has('fermee')?1:0);
  const prof=PROFILS.find(p=>p[0]===S.profil),proj=S.projets.map(p=>PROJETS.find(x=>x[0]===p)).filter(Boolean);
  const nFerm=F.statut.has('fermee')||!F.statut.size?0:bSt.filter(a=>kSt(a)==='fermee').length,nAutres=S.profil?bPf.length-list.length:0;
  const case_=(attr,v,on,l,n,type='checkbox')=>`<label class="${n||on?'':'vide'}"><input type="${type}" ${type==='radio'?'name="profil"':''} ${attr}="${esc(v)}" ${on?'checked':''}>${esc(l)}<span class="c">${n}</span></label>`;
  return nav('aides')+`<div class="summary"><div class="wrap"><div class="ans"><span class="demo" style="font-weight:600">VOS RÉPONSES</span><a class="chip" data-edit href="#q1">${d?`${esc(d.nom)} (${d.code})`:'Choisir mon département'} ✎</a><a class="chip" data-edit href="#q2">${esc(prof?prof[1]:'Tous les profils')} ✎</a><a class="chip" data-edit href="#q3">${esc(proj.length?proj.map(p=>p[1]).join(', '):'Tous les projets')} ✎</a></div>
  <h1 role="status">${list.length} aide${list.length>1?'s':''} ${proj.length===1?'pour '+esc(proj[0][1].charAt(0).toLowerCase()+proj[0][1].slice(1)):'pour vous'}</h1><p class="muted" style="margin:0">${d?`Aides nationales, de la DRAC et de la Région ${esc(d.region)}.`:'Aides nationales seulement. Choisissez votre département pour voir aussi celles de votre région.'} Base vérifiée le ${verifLe()}. ${PRUDENCE}</p></div></div>
  <div class="wrap results"><aside class="facets ${FOPEN?'open':''}" id="facets" aria-label="Filtres">
   <div class="facet" role="radiogroup" aria-label="Vous êtes"><h3>Vous êtes</h3>${case_('data-prof','',!S.profil,'Tous les profils',bPf.length,'radio')}${PROFILS.map(p=>case_('data-prof',p[0],S.profil===p[0],p[1],bPf.filter(a=>okProfil(a,p[0])).length,'radio')).join('')}</div>
   <div class="facet"><h3>Type de projet</h3>${PROJETS.map(p=>case_('data-proj',p[0],S.projets.includes(p[0]),p[1],bPj.filter(a=>okProjets(a,[p[0]])).length)).join('')}</div>
   <div class="facet"><h3>Statut</h3>${[['bientot','Ferment dans 14 jours'],['ouverte','Ferment plus tard'],['perm','Permanentes ou à vérifier'],['fermee','Fermées pour l\'instant']].map(([k,l])=>case_('data-st',k,F.statut.has(k),l,bSt.filter(a=>kSt(a)===k).length)).join('')}</div>
   <div class="facet"><h3>Financeur</h3>${Object.entries(orgs).sort((a,b)=>b[1]-a[1]).map(([o,n])=>case_('data-org',o,F.org.has(o),o,n)).join('')}</div>
   ${nf?'<button class="btn btn-secondary" data-raz>Effacer les filtres</button>':''}
   <button class="btn btn-primary fbtn" id="fvoir">Voir ${list.length>1?'les '+list.length+' aides':list.length+' aide'}</button>
  </aside><div class="list"><div class="listhead"><button class="btn btn-secondary fbtn" id="fbtn" aria-expanded="${FOPEN}" aria-controls="facets">${FOPEN?'Fermer les filtres':'Filtres'}${nf?` · ${nf}`:''}</button><div class="search"><input id="q" type="search" placeholder="Rechercher : festival, disque, résidence…" value="${esc(F.q)}" aria-label="Rechercher une aide"></div><span class="muted" style="font-size:14px">${list.length} aide${list.length>1?'s':''} · les plus urgentes d'abord</span></div>
  ${F.q?'':conseilsHTML(list)}
  ${list.length?list.slice(0,F.shown).map((a,i)=>cardHTML(a,i===0&&statusOf(a).k==='bientot')).join(''):'<div class="empty"><p style="margin:0 0 16px">Aucune aide ne correspond à tous ces critères.</p><button class="btn btn-secondary" data-raz>Effacer la recherche et les filtres</button></div>'}
  ${list.length>F.shown?`<button class="btn btn-secondary more" id="more">Voir ${Math.min(12,list.length-F.shown)} aides de plus</button>`:''}
  ${list.length<=F.shown&&(nFerm||nAutres)?`<div class="aussi"><b>Non affichées</b>${nFerm?`<button class="lien" id="voirferm">${nFerm} aide${nFerm>1?'s':''} fermée${nFerm>1?'s':''} pour l'instant : les afficher</button>`:''}${nAutres?`<button class="lien" id="voirprof">${nAutres} aide${nAutres>1?'s':''} pour d'autres profils : les afficher</button>`:''}</div>`:''}</div></div>${footer()}`;
}
function cardHTML(a,hl){const st=statusOf(a),r=S.routes[a.id];
  return `<a class="card ${hl?'hl':''}" href="#aide-${a.id}"><div class="head"><span style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="org">${esc(orgName(a))}</span>${hl?'<span class="flag">À NE PAS MANQUER</span>':''}${r&&r.maj?'<span class="flag mienne">FEUILLE DE ROUTE COMMENCÉE</span>':''}</span></div>
  <h3>${esc(a.programme)}</h3>${a.description?`<p>${esc(a.description.length>150?a.description.slice(0,148)+'…':a.description)}</p>`:''}
  <div class="foot"><div class="kv"><small>MONTANT</small><b>${esc(shortMontant(a)||'Selon le projet')}</b></div><div class="kv"><small>DATE LIMITE</small><b class="mono">${a.prochaine_date_limite?fmtDate(a.prochaine_date_limite):'—'}</b></div><div class="cd">${stHTML(st)}${barHTML(st)}</div></div></a>`;}
function bindResultats(){
  document.getElementById('fbtn').addEventListener('click',()=>{FOPEN=!FOPEN;render(true);});
  document.querySelectorAll('[data-raz]').forEach(b=>b.addEventListener('click',()=>{F=F0();S.projets=[];S.profil=null;save();render(true);}));
  document.querySelectorAll('[data-st]').forEach(i=>i.addEventListener('change',()=>{i.checked?F.statut.add(i.dataset.st):F.statut.delete(i.dataset.st);render(true);}));
  document.querySelectorAll('[data-prof]').forEach(i=>i.addEventListener('change',()=>{S.profil=i.dataset.prof||null;F.shown=12;save();render(true);}));
  document.getElementById('fvoir').addEventListener('click',()=>{FOPEN=false;render(true);document.querySelector('.listhead').scrollIntoView();});
  const vf=document.getElementById('voirferm');if(vf)vf.addEventListener('click',()=>{F.statut.add('fermee');F.shown=Math.max(F.shown,500);render(true);});
  const vp=document.getElementById('voirprof');if(vp)vp.addEventListener('click',()=>{S.profil=null;save();render(true);});
  document.querySelectorAll('[data-proj]').forEach(i=>i.addEventListener('change',()=>{const v=i.dataset.proj;S.projets=i.checked?[...new Set([...S.projets,v])]:S.projets.filter(x=>x!==v);F.shown=12;save();render(true);}));
  document.querySelectorAll('[data-org]').forEach(i=>i.addEventListener('change',()=>{i.checked?F.org.add(i.dataset.org):F.org.delete(i.dataset.org);render(true);}));
  const q=document.getElementById('q');if(q){q.addEventListener('input',()=>{F.q=q.value;clearTimeout(q._t);q._t=setTimeout(()=>{render(true);},250);});}
  const m=document.getElementById('more');if(m)m.addEventListener('click',()=>{F.shown+=12;render(true);});
}
document.addEventListener('click',e=>{if(e.target.closest('[data-edit]'))RETOUR=true;},true);

/* ---------- Par où commencer : les aides à regarder en premier ---------- */
// Seulement des aides ouvertes, classées pour ce profil ET ce projet, dont on connaît les conditions. Priorité à celles qui laissent le temps de préparer le dossier.
const HORS_MUSIQUE=/théâtre|danse|cirque|marionnette|chorégraph|humour|dramatique|audiovisuel|court métrage|long métrage/i;
function conseils(list){
  if(!S.dep||!S.profil||!S.projets.length)return [];
  return list.map(a=>{const st=statusOf(a),[c,j]=classer(a),x=RG[a.id];
    if(!c||!j||!x||sansParcours(a)||st.k==='fermee'||/^Ouvre/.test(st.w)||(st.n!=null&&st.n<(/20 jours/.test(a.mode_depot)?30:14))||!c.includes(S.profil))return null;
    const p=j.length===1?2:1,t=st.n==null?(st.k==='perm'?1.5:0):st.n>=21&&st.n<=120?2:st.n>120?1:0;
    return {a,st,note:p+t+(x.m.some(m=>m.p||m.f||m.t)?1:0)+(a.conditions_cles&&!FLOU.test(a.conditions_cles)?1:0)+(a.departements.length?.5:0)-(HORS_MUSIQUE.test(a.programme)&&!/musi/i.test(a.programme)?3:0)};}).filter(Boolean).sort((x,y)=>y.note-x.note).slice(0,3);
}
function conseilsHTML(list){const L=conseils(list);if(!L.length)return '';
  return `<section class="debut" aria-labelledby="debut"><h2 id="debut">Par où commencer</h2><p class="muted">Ces aides sont faites pour votre profil et votre projet, et vous laissent le temps de préparer le dossier.</p><ol>${L.map(({a,st})=>`<li><a href="#route-${a.id}-1"><span class="org">${esc(orgName(a))}</span><b>${esc(a.programme)}</b><span class="muted">${esc([shortMontant(a),st.n!=null&&st.n>=0?`il vous reste ${st.n} jours`:st.w.toLowerCase()].filter(Boolean).join(' · '))}</span><span class="aact">Suis-je éligible ? →</span></a></li>`).join('')}</ol></section>`;}

/* ---------- Fiche ---------- */
function vFiche(id){
  const a=DB.aides.find(x=>x.id===id);if(!a)return nav('aides')+'<div class="wrap"><p class="empty" style="margin-top:40px">Aide introuvable.</p></div>';
  const st=statusOf(a),r=S.routes[a.id],off=a.url_officielle?`<a class="btn ${sansParcours(a)?'btn-primary':'btn-secondary'}" href="${esc(a.url_officielle)}" target="_blank" rel="noopener">Site officiel ↗</a>`:'';
  const sec=(t,v)=>v?`<section><h2>${t}</h2><p>${esc(v)}</p></section>`:'';
  return nav('aides')+`<div class="wrap"><div class="crumb"><a href="#resultats">← Retour aux aides</a></div>
  <div class="fiche-h"><span class="eyebrow">${esc(orgName(a))} · ${esc(a.type_projet)}</span><h1>${esc(a.programme)}</h1>
  <div class="keys"><div><span class="demo">MONTANT</span><b>${esc((a.montant_resume||'Selon le projet').replace(/^Indicatif\s*:\s*/i,''))}</b></div><div><span class="demo">${a.prochaine_date_limite&&days(a.prochaine_date_limite)<0?'DERNIÈRE DATE CONNUE':'DATE LIMITE'}</span><b class="mono">${a.prochaine_date_limite?fmtDate(a.prochaine_date_limite):'Pas de date fixe'}</b>${stHTML(st)}</div><div><span class="demo">DÉPÔT</span><b style="font-family:var(--f-text);font-size:17px">${esc((a.mode_depot||'Voir la fiche officielle').replace(/\s*\(.*$/,''))}</b></div></div></div>
  <div class="fiche-cols"><article>${sec('Pour qui ?',a.beneficiaires)}${sec('Ce qui est financé',a.description)}${sec('Calendrier',a.calendrier)}${sec('Conditions',a.conditions_cles)}
  <section><h2>Pièces à fournir</h2><ul class="pieces">${piecesOf(a).filter(p=>p.k!=='compte'&&p.k!=='ref').map(p=>`<li class="puce">${esc(p.l)}</li>`).join('')}</ul><p class="muted" style="font-size:14px;margin-top:10px">Liste à confirmer sur la fiche officielle.</p></section></article>
  <aside class="aside"><b>${dlLab(a)}</b>${stHTML(st)}${barHTML(st)}
  ${sansParcours(a)?off:`<a class="btn btn-primary" href="#route-${a.id}-${r?r.etape||1:1}">${r?'Reprendre ma feuille de route →':'Suis-je éligible ? →'}</a><span class="muted" style="font-size:14px">Quelques questions, puis le montant à demander, les documents et votre feuille de route.</span>${off}`}
  <hr><span class="muted" style="font-size:13px">Vérifiée le ${esc((a.date_derniere_verification||'').split('-').reverse().join('/'))} sur la page officielle.</span></aside></div></div>${footer()}`;
}

/* ---------- Parcours d'une aide : éligibilité, montant, documents, feuille de route ---------- */
// Les questions et les montants viennent de regles-aides.json, écrit à partir des fiches (voir regles/questions-et-montants.txt).
let RG={};
const FLOU=/voir (la |le |l'|cadre|règlement|catalogue|fiche)|selon |à relire|règlement des aides|cadre d'intervention/i;// la fiche renvoie au règlement
const sansParcours=a=>/^non applicable/i.test(a.statut||'')||/^—?$/.test((a.beneficiaires||'').trim())||a.id==='REG-088';
function empreinte(a){const t=[a.beneficiaires,a.conditions_cles,a.montant_resume].map(x=>x||'').join('|');let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16);}
// Si la fiche a changé depuis que les questions ont été écrites, on revient aux conditions officielles telles quelles.
function regle(a){if(a._rg)return a._rg;const x=RG[a.id];if(x&&x.h===empreinte(a))return a._rg={q:x.q,m:x.m};
  const q=[['!',`La fiche s'adresse à : « ${a.beneficiaires} ». Est-ce votre cas ?`,`Cette aide s'adresse à : ${a.beneficiaires}.`]];
  String(a.conditions_cles||'').split(/\s*;\s*|\.\s+/).map(s=>s.replace(/\.$/,'').trim()).filter(s=>s.length>8&&!/^voir /i.test(s)).forEach(s=>q.push(['~',`Condition : « ${s} ». Est-ce votre cas ?`,`Vérifier cette condition : ${s}.`]));
  return a._rg={q,m:a.montant_max_eur?[{p:Number(a.montant_max_eur)}]:[]};}
const R=id=>S.routes[id]||(S.routes[id]={rep:{},cas:0,val:{},docs:{},fait:{},date:'',projet:'',nom:'',etape:1,maj:''});
const touche=id=>{R(id).maj=new Date().toISOString().slice(0,10);save();};
const eur=n=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0}).format(Math.floor(n+1e-6))+' €';
const nb=v=>{const t=String(v??'').replace(/[\s€]/g,'').replace(',','.');return t===''||isNaN(t)||+t<0?null:+t;};
const jourTxt=d=>`${d.getDate()===1?'1er':d.getDate()} ${MOISL[d.getMonth()]} ${d.getFullYear()}`;
const isoDe=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

// Questions communes à toutes les aides : on y répond une seule fois, les réponses servent partout.
S.commun=S.commun||{};
const N1=today.getFullYear()-1;
const QUI=[['asso','Une association'],['societe','Une société'],['autre','Une autre structure'],['perso','Moi, en mon nom'],['nsp','Je ne sais pas']];
const BILANS=[
 {k:'n1budget',l:`Le budget de l'année ${N1}`,t:'Ce que votre structure avait prévu de dépenser et de recevoir cette année-là.'},
 {k:'n1resultat',l:`Le compte de résultat ${N1}`,t:'Ce que votre structure a vraiment dépensé et reçu dans l\'année. Demandez-le à la personne qui tient vos comptes.'},
 {k:'n1bilan',l:`Le bilan financier ${N1}`,t:'Ce que votre structure possède et ce qu\'elle doit, à la fin de l\'année comptable.'},
 {k:'n1moral',asso:1,l:`Le bilan moral ${N1}`,t:'Le texte présenté à l\'assemblée générale : ce que l\'association a fait dans l\'année et où elle va. On dit aussi « rapport moral ».'}].map(x=>({...x,com:1}));
const enStructure=()=>['asso','societe','autre'].includes(S.commun.qui);
const bilans=()=>enStructure()?BILANS.filter(x=>!x.asso||S.commun.qui==='asso'):[];
const etatDoc=(r,p)=>p.com?S.commun[p.k]:r.docs[p.k];
// La fiche ne cite que des structures : une personne seule doit vérifier avant de se lancer.
const pourStructures=a=>!/artistes?\b|auteur|composit|interprète|comédien|particulier|sociétaire|entreprises? individuelle|micro-entreprise|professionnels de|disquaire|acteurs/i.test(a.beneficiaires||'');
function pCommun(){const c=S.commun,opts=(n,v,L)=>`<div>${L.map(([k,l])=>`<label class="opt ${v===k?'on':''}"><input type="radio" name="c-${n}" data-com="${n}" value="${k}" ${v===k?'checked':''}>${l}</label>`).join('')}</div>`;
  return `<section class="commun"><h3>Votre situation</h3><p class="muted">À remplir une seule fois : vos réponses servent pour toutes les aides.</p><div class="qlist"><fieldset class="qoui cas"><legend>Qui demande l'aide ?<small class="muted">Une association ou une société est une « personne morale ». Un·e artiste ou une micro-entreprise demande en son nom.</small></legend>${opts('qui',c.qui,QUI)}</fieldset>
  ${bilans().map(b=>`<fieldset class="qoui"><legend>Avez-vous ${minus(b.l)} ?<small class="muted">${b.t}</small></legend>${opts(b.k,c[b.k],[['ok','Oui'],['faire','Non'],['sans','Structure trop récente']])}</fieldset>`).join('')}</div></section>`;}

function verdict(a){const r=R(a.id),q=regle(a).q,C=['qui',...bilans().map(b=>b.k)],o={ko:[],verif:[],regler:[],reste:C.filter(k=>!S.commun[k]).length,total:q.length+C.length};
  if(S.commun.qui==='perso'&&pourStructures(a))o.verif.push(['',`une personne sans structure peut-elle demander cette aide ? La fiche s'adresse à : « ${a.beneficiaires} ».`]);
  if(S.commun.qui==='nsp')o.verif.push(['','qui signera la demande : vous, ou une association ou une société qui porte le projet ?']);
  q.forEach(([t,question,x],i)=>{const v=r.rep[i];if(!v)o.reste++;else if(v==='oui')return;else if(t==='~')o.regler.push(x);else if(v==='non')o.ko.push(x);else o.verif.push([question,x]);});
  o.k=o.ko.length?'ko':o.reste?'attente':o.verif.length?'verif':o.regler.length?'regler':'ok';
  o.flou=!a.conditions_cles||FLOU.test(a.conditions_cles);
  o.t={ko:'Cette aide ne semble pas faite pour vous',attente:`Encore ${o.reste} question${o.reste>1?'s':''}`,verif:'Peut-être : il reste des points à vérifier',regler:'Oui, si vous réglez quelques points avant le dépôt',ok:'Vous semblez éligible'}[o.k];
  return o;}
const VCL={ko:'ko',attente:'neutre',verif:'warn',regler:'warn',ok:'ok'};
function verdictHTML(a){const v=verdict(a),autres=`<a class="btn btn-secondary sm" href="#resultats">Voir d'autres aides</a>`;
  return `<div class="verdict ${VCL[v.k]}"><b>${v.t}</b>${v.ko.length?`<ul>${v.ko.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${autres}`:''}${v.k!=='ko'&&(v.verif.length||v.regler.length)?`<ul>${v.verif.map(([,x])=>`<li>À vérifier : ${esc(x)}</li>`).join('')}${v.regler.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${v.k!=='ko'&&v.k!=='attente'?`<p>${v.flou?'Notre fiche ne détaille pas toutes les conditions. ':''}C'est le règlement du financeur qui fait foi${a.url_officielle?` : <a href="${esc(a.url_officielle)}" target="_blank" rel="noopener">le lire ↗</a>`:'.'}</p>`:''}</div>`;}
function pElig(a){const r=R(a.id),q=regle(a).q;
  return `<h2>Suis-je éligible&nbsp;?</h2><p class="muted">Si vous hésitez, choisissez « Je ne sais pas » : le point ira dans votre feuille de route.</p>
  ${pCommun()}<h3>Les conditions de cette aide</h3>
  <div class="qlist">${q.map(([,t],i)=>`<fieldset class="qoui"><legend>${esc(t)}</legend><div>${[['oui','Oui'],['non','Non'],['nsp','Je ne sais pas']].map(([v,l])=>`<label class="opt ${r.rep[i]===v?'on':''}"><input type="radio" name="q${i}" data-rep="${i}" value="${v}" ${r.rep[i]===v?'checked':''}>${l}</label>`).join('')}</div></fieldset>`).join('')}</div>
  <div id="direct" aria-live="polite">${verdictHTML(a)}</div>`;}

// Montant : le plus petit entre ce que permet la règle du financeur et ce qui manque au budget
const casDe=a=>{const m=regle(a).m,r=R(a.id);return m[Math.min(r.cas||0,m.length-1)]||{};};
function calcul(a){const m=casDe(a),v=R(a.id).val,T=m.t||[],U=m.u||[],iT=T.findIndex(x=>/^Budget total/.test(x[1])),vt=T.map((x,i)=>nb(v['t'+i])),vu=U.map((x,i)=>nb(v['u'+i]));
  const total=iT>=0?vt[iT]:nb(v.total),trouve=nb(v.trouve)||0,n=m.pp?nb(v.pp):null,o={m,total,trouve,lignes:[],alertes:[],connu:!!(T.length||U.length||m.f||m.p||m.pp)};
  // Avec plusieurs sommes possibles, une case vide compte pour zéro, mais il en faut au moins une
  const saisi=[...vt,...vu].some(x=>x!=null);let brut=null;
  if(T.length||U.length){if(saisi){brut=m.f||0;T.forEach(([t,l],i)=>{if(vt[i]){brut+=vt[i]*t/100;o.lignes.push(`${t} % de ${eur(vt[i])} (${minus(l.replace(/\s*\(.*$/,''))}) = ${eur(vt[i]*t/100)}`);}});U.forEach(([e,l],i)=>{if(vu[i]){brut+=vu[i]*e;o.lignes.push(`${vu[i]} × ${eur(e)} (${minus(l.replace(/\s*\(.*$/,''))}) = ${eur(vu[i]*e)}`);}});if(m.f)o.lignes.push(`Somme fixe : ${eur(m.f)}`);}}
  else if(m.f)brut=m.f;
  let plaf=m.p||null;if(m.pp&&n){const k=Math.min(n,m.pm||n),x=k*m.pp[0];plaf=plaf?Math.min(plaf,x):x;o.lignes.push(`Plafond : ${k} × ${eur(m.pp[0])} = ${eur(x)}`);if(m.pm&&n>m.pm)o.alertes.push(`L'aide compte ${m.pm} personnes au plus.`);}
  else if(plaf&&brut!=null&&brut>plaf)o.lignes.push(`Plafond de l'aide : ${eur(plaf)}`);
  o.pret=!(T.length||U.length)||saisi;if(m.pp&&!n)o.pret=false;
  o.max=!o.pret?null:brut!=null?(plaf!=null?Math.min(brut,plaf):brut):plaf;
  o.fixe=!!m.f&&!T.length&&!U.length;o.besoin=total!=null?Math.max(0,total-trouve):null;
  o.conseil=o.max==null?null:o.fixe||o.besoin==null?o.max:Math.min(o.max,o.besoin);
  o.reste=o.conseil!=null&&o.besoin!=null?Math.max(0,o.besoin-o.conseil):null;
  const base=T.length?vt[0]:total;if(m.min&&base!=null&&base<m.min)o.alertes.push(`Il faut au moins ${eur(m.min)}${T.length?` (${minus(T[0][1])})`:' de dépenses'} pour demander cette aide.`);
  if(iT<0&&total!=null&&vt.some(x=>x!=null&&x>total))o.alertes.push('Le budget total est plus petit que les dépenses indiquées au-dessus : vérifiez les deux sommes.');
  if(o.besoin===0&&total)o.alertes.push('Votre budget est déjà couvert : le financeur demandera pourquoi vous avez besoin de l\'aide.');
  if(o.fixe&&o.besoin!=null&&o.besoin<m.f)o.alertes.push('La somme fixe dépasse ce qui manque à votre budget : demandez au financeur si c\'est accepté.');
  return o;}
function montantHTML(a){const c=calcul(a),al=c.alertes.map(x=>`<p class="alerte">${esc(x)}</p>`).join(''),note=c.m.n?`<p>${esc(c.m.n)}</p>`:'';
  const reste=c.reste>0?`<p>Il restera <b>${eur(c.reste)}</b> à trouver ailleurs pour équilibrer votre budget.</p>`:c.reste===0&&c.besoin>0?'<p>Avec cette somme, votre budget est équilibré.</p>':'';
  if(!c.connu)return `<div class="somme"><span class="demo">MONTANT DE L'AIDE</span><b class="petit">Pas de montant calculable dans notre fiche</b>${a.montant_resume?`<p>Ce qu'elle indique : « ${esc(a.montant_resume)} »</p>`:''}${note}${c.besoin!=null?`<p>Il manque <b>${eur(c.besoin)}</b> à votre budget. Demandez au financeur quelle part de cette somme il est raisonnable de demander.</p>`:'<p>Indiquez votre budget pour savoir ce qu\'il vous manque, puis posez la question au financeur.</p>'}${al}</div>`;
  if(c.max==null)return `<div class="somme"><span class="demo">VOUS POUVEZ DEMANDER</span><b class="petit">Remplissez ${c.m.pp?'les cases':'la première case'} pour voir le montant</b>${c.m.p?`<p>Dans tous les cas : ${eur(c.m.p)} au plus.</p>`:''}${note}</div>`;
  return `<div class="somme"><span class="demo">${c.fixe?'SOMME FIXE':'VOUS POUVEZ DEMANDER JUSQU\'À'}</span><b>${eur(c.conseil)}</b>${c.lignes.length?`<ul>${c.lignes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${!c.fixe&&c.besoin!=null&&c.besoin<c.max?`<p>La règle de l'aide permettrait ${eur(c.max)}, mais il ne manque que ${eur(c.besoin)} à votre budget.</p>`:''}${reste}${note}${al}<p class="muted">C'est un maximum, pas une promesse : le financeur décide.</p></div>`;}
function pMontant(a){const r=R(a.id),M=regle(a).m,m=casDe(a),T=m.t||[],U=m.u||[],aT=T.some(x=>/^Budget total/.test(x[1]));
  const ch=(k,l,aide,u='€')=>`<label class="sfield">${esc(l)}<span class="unite"><input inputmode="decimal" autocomplete="off" data-val="${k}" value="${esc(r.val[k]??'')}" placeholder="0">${u?`<i>${u}</i>`:''}</span>${aide?`<small class="muted">${aide}</small>`:''}</label>`;
  const AIDE=l=>/coût employeur/i.test(l)?'Le brut des fiches de paie, plus les cotisations payées par l\'employeur.':/^Salaires bruts/.test(l)?'Le total avant cotisations, tel qu\'il figure sur les fiches de paie.':/^Dépenses du projet concern/.test(l)?'Le règlement liste les dépenses acceptées. En cas de doute, mettez le total du projet.':/^Budget artistique/.test(l)?'La définition exacte est dans le règlement : à vérifier.':/^Budget total/.test(l)?'Tout ce que le projet va coûter.':'';
  return `<h2>Combien je peux demander&nbsp;?</h2><p class="muted">Des sommes approximatives suffisent. Vous pourrez revenir les corriger.</p>
  ${M.length>1?`<fieldset class="qoui cas"><legend>Quel est votre cas ?</legend><div>${M.map((x,i)=>`<label class="opt ${(r.cas||0)===i?'on':''}"><input type="radio" name="cas" data-cas="${i}" ${(r.cas||0)===i?'checked':''}>${esc(x.l)}</label>`).join('')}</div></fieldset>`:''}
  <div class="deuxcol"><div class="saisie">${T.map((x,i)=>ch('t'+i,x[1],AIDE(x[1]))).join('')}${U.map((x,i)=>ch('u'+i,x[1],'','')).join('')}${m.pp?ch('pp',m.pp[1],'',''):''}${aT?'':ch('total','Budget total du projet',T.length?'Tout ce que le projet va coûter, y compris ce que cette aide ne prend pas en compte.':'Tout ce que le projet va coûter.')}${ch('trouve','Argent déjà trouvé','Votre apport, les ventes de billets ou de disques, les autres aides.')}</div>
  <div id="direct" aria-live="polite">${montantHTML(a)}</div></div>`;}


/* ---------- Documents ---------- */
const RE_DOC=/budget|présentation|statut|\brib\b|licence|déclaration|attestation|lettres?|courriels?|contrat|feuille|comptes|bilan|rapport|devis|\bcv\b|kbis|sirene|document|fiche technique|dossier artistique|revue de presse/i;
const RE_PAS_DOC=/listées|pièces demandées|pièces du pdf|dossier incomplet|pas plus de|solde du dossier|formulaire en ligne|^dossier complet sur/i;
const RE_REF=/listées|pièces demandées|pièces du pdf|sur la fiche|rubrique|règlement/i;
const minus=s=>s.charAt(0).toLowerCase()+s.slice(1);
const majus=s=>s.charAt(0).toUpperCase()+s.slice(1);
const lien=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t} ↗</a>`;
// Ce qu'est chaque document, en mots simples, et où le trouver. d : jours à prévoir quand l'attente ne dépend pas de vous.
const DOCS=[
 {k:'ref',re:/^liste officielle/i,l:'La liste officielle des pièces',t:'Notre fiche ne reprend pas toute la liste. Lisez-la en premier : elle peut ajouter des documents.',oui:'Je l\'ai lue',non:'À lire'},
 {k:'compte',re:/^compte/i,oui:'Je l\'ai',non:'À créer'},
 {k:'budget',re:/budget/i,l:'Le budget prévisionnel',t:'Un tableau avec toutes les dépenses d\'un côté et tout l\'argent qui rentre de l\'autre. Les deux totaux doivent être égaux.'},
 {k:'pres',re:/présentation/i,l:'La présentation du projet',t:'Quelques pages : ce que vous faites, avec qui, quand, où et pourquoi. Votre feuille de route vous donne le plan.'},
 {k:'statuts',re:/statut/i,l:'Les statuts de votre structure',t:'Le texte signé à la création de l\'association ou de la société. Sans structure, vous n\'êtes pas concerné·e.'},
 {k:'rib',re:/\brib\b/i,l:'Un RIB',t:'Au nom de la personne ou de la structure qui demande l\'aide. Il se télécharge sur le site de votre banque.'},
 {k:'sirene',re:/sirene|kbis/i,l:'L\'avis de situation SIRENE',t:`La preuve que votre structure a un numéro SIRET. Gratuit : ${lien('https://avis-situation-sirene.insee.fr/','avis-situation-sirene.insee.fr')}`},
 {k:'licence',re:/licence/i,l:'La licence d\'entrepreneur de spectacles',d:30,t:`Obligatoire à partir de 7 spectacles par an. La déclaration se fait en ligne et il faut compter 30 jours : ${lien('https://www.service-public.gouv.fr/associations/vosdroits/F22365','service-public.gouv.fr')}`},
 {k:'vhss',re:/vhss/i,l:'L\'engagement contre les violences et le harcèlement sexistes et sexuels (VHSS)',t:'Une déclaration à signer. Le financeur indique le modèle à utiliser.'},
 {k:'invit',re:/invitation/i,t:'À demander tout de suite aux lieux : leur réponse peut prendre du temps.'},
 {k:'contrat',re:/contrat signé|contrat/i,t:'Le contrat signé avec le lieu ou l\'organisateur qui vous accueille.'},
 {k:'engag',re:/engagement ferme|lettres?|courriels?/i,t:'Un courrier ou un e-mail du lieu qui confirme la date et le prix convenus.'},
 {k:'autre',re:/./,t:'Le détail est sur la fiche officielle.'}];
const COURANTES=['Statuts','RIB','Avis de situation SIRENE','Licence d\'entrepreneur de spectacles','Budget prévisionnel','Présentation du projet'];
// Pièces citées par la fiche. Quand elle renvoie à la liste officielle, on ajoute cette lecture et les pièces courantes.
function piecesOf(a){const t=(a.pieces_a_fournir||'').trim(),items=[];
 const ajoute=s=>{s=s.replace(/\s+/g,' ').replace(/^[\s:+-]+|[\s.;,]+$/g,'').trim();if(s.length<3||RE_PAS_DOC.test(s)||!RE_DOC.test(s))return;if(!items.some(x=>x.toLowerCase()===s.toLowerCase()))items.push(majus(s));};
 const hors=t.replace(/\(([^)]*)\)/g,(m,inner,pos)=>{const gen=/^\s*en général\s*:/i.test(inner),parts=inner.replace(/^\s*en général\s*:\s*/i,'').split(/\s*[,;]\s*/).filter(Boolean),avant=t.slice(0,pos).split(/\.\s+/).pop();
  if((gen||parts.length>1||RE_REF.test(avant))&&parts.every(p=>RE_DOC.test(p))){parts.forEach(ajoute);return '';}return m;});
 hors.split(/\.\s+|\s\+\s/).forEach(ajoute);
 const L=['Liste officielle',...items,...(items.length?['Budget prévisionnel','Présentation du projet']:COURANTES)],vus=new Set(),out=[];
 for(const s of L){const d=DOCS.find(x=>x.re.test(s)),k=d.l?d.k:d.k+out.length;if(vus.has(k))continue;vus.add(k);out.push({...d,k,l:d.l||s,url:d.k==='ref'?a.url_conditions_pdf||a.url_officielle:''});}
 if(a.mode_depot){const cnm=/CNM/.test(a.mode_depot),compte=/compte|espace/i.test(a.mode_depot);out.splice(1,0,{...DOCS[1],l:cnm?'Un espace personnel CNM, avec l\'affiliation':compte?'Un compte sur le site de dépôt':'Un accès au site où déposer le dossier',d:/20 jours ouvrés/.test(a.mode_depot)?28:0,t:esc(a.mode_depot)});}
 out.push(...bilans().filter(b=>S.commun[b.k]!=='sans').map(b=>({...b,note:' Souvent demandé aux structures : à confirmer dans la liste officielle.'})));
 return out;}
const ditOui=p=>p.oui||'Je l\'ai',ditNon=p=>p.non||'À préparer';
function docsBilan(a){const r=R(a.id),P=piecesOf(a);return {P,ok:P.filter(p=>etatDoc(r,p)==='ok'),faire:P.filter(p=>etatDoc(r,p)!=='ok'&&etatDoc(r,p)!=='sans'),sans:P.filter(p=>etatDoc(r,p)==='sans')};}
function docsHTML(a){const b=docsBilan(a),n=b.faire.length;return `<div class="verdict ${n?'warn':'ok'}"><b>${n?`Il vous manque ${n} élément${n>1?'s':''} sur ${b.P.length-b.sans.length}`:'Vous avez tout ce qu\'il faut'}</b>${n?`<ul>${b.faire.map(p=>`<li>${esc(p.l)}${p.d?` : comptez environ ${p.d} jours`:''}</li>`).join('')}</ul>`:''}</div>`;}
function pDocs(a){const r=R(a.id);
  return `<h2>Avez-vous tous les documents&nbsp;?</h2><p class="muted">Dites où vous en êtes. Rien n'est à envoyer ici.</p>
  <div class="qlist">${piecesOf(a).map(p=>`<fieldset class="qoui"><legend>${esc(p.l)}<small class="muted">${p.t}${p.note||''}${p.url?` ${lien(esc(p.url),'L\'ouvrir')}`:''}</small></legend><div>${[['ok',ditOui(p)],['faire',ditNon(p)],...(p.k==='ref'||p.k==='budget'||p.k==='pres'?[]:[['sans','Pas concerné·e']])].map(([v,l])=>`<label class="opt ${etatDoc(r,p)===v?'on':''}"><input type="radio" name="d-${p.k}" ${p.com?'data-com':'data-doc'}="${p.k}" value="${v}" ${etatDoc(r,p)===v?'checked':''}>${l}</label>`).join('')}</div></fieldset>`).join('')}</div>
  <div id="direct" aria-live="polite">${docsHTML(a)}</div>`;}

/* ---------- Feuille de route ---------- */
// Le plan du dossier : des questions auxquelles répondre avec ses mots.
const QUAND={disque:'Quand et où enregistrez-vous ? Quand sort le disque, et qui le distribue ?',tournee:'Quelles dates, dans quels lieux ? Lesquelles sont confirmées ?',festival:'Quelles dates, quels lieux, quels artistes ? Combien de personnes attendez-vous ?',composer:'Quelle œuvre, pour qui, et quand sera-t-elle jouée ?',video:'Quand tournez-vous, avec qui, et où la vidéo sera-t-elle diffusée ?',lieu:'Que se passe-t-il dans votre lieu sur l\'année, et pour qui ?',mediation:'Quand et où ont lieu les ateliers, avec quels groupes ?',structurer:'Quelles sont les étapes, et sur quelle durée ?',spectacle:'Quand et où répétez-vous ? Quand a lieu la première ? Quelles dates sont confirmées ?'};
function plan(a){const j=classer(a)[1],p=S.projets.find(x=>j&&j.includes(x))||(j&&j[0])||'spectacle',c=calcul(a);
  return [['Le projet','Que faites-vous, et pour quel public ? Qu\'est-ce qui rend ce projet différent ?'],['L\'équipe','Qui participe, dans quel rôle ? Qui est payé, et comment ? Qu\'avez-vous déjà réalisé ?'],['Le calendrier',QUAND[p]],['Le budget',`Combien coûte le projet, poste par poste ? Quelles recettes sont sûres, lesquelles sont en attente ?${c.conseil!=null?` Écrivez la somme demandée (${eur(c.conseil)} au plus).`:''}`],['Pourquoi cette aide',`Montrez que le projet correspond à ce que le financeur soutient${a.description?` : « ${a.description.replace(/\.$/,'')} »`:''}.${c.reste>0?` Dites aussi comment vous trouverez les ${eur(c.reste)} qui restent.`:''}`]];}
const dateCible=a=>{const r=R(a.id);if(r.date&&days(r.date)>=0)return r.date;return statusOf(a).k!=='fermee'&&a.prochaine_date_limite&&days(a.prochaine_date_limite)>=0?a.prochaine_date_limite:'';};
function etapes(a){const v=verdict(a),b=docsBilan(a),c=calcul(a),q=regle(a).q,r=R(a.id),E=[[],[],[],[]],put=(n,k,t,plus)=>E[n].push({k,t,plus:plus||''});
  const dejaLicence=v.regler.some(x=>/licence/i.test(x)),contact=/contacter|appeler|rendez-vous/i,F=b.faire;
  if(F.some(p=>p.k==='ref')||v.flou)put(0,'ref','Lire le règlement et la liste des pièces sur le site officiel',a.url_conditions_pdf||a.url_officielle);
  v.ko.forEach((x,i)=>put(0,'ko'+i,'Vérifier avant d\'aller plus loin : '+x));
  v.verif.forEach(([,x],i)=>put(0,'v:'+x,'Vérifier avec le financeur : '+x));
  if(v.reste)put(0,'reste',`Répondre aux ${v.reste>1?v.reste+' questions':'questions'} d'éligibilité restantes`);
  if(!c.connu||c.max==null)put(0,'mt',c.connu?'Calculer le montant à demander':'Demander au financeur quel montant est raisonnable pour votre projet');
  v.regler.forEach(x=>put(contact.test(x)||/licence|affilier/i.test(x)?0:1,'r:'+x,x));
  const cpt=F.find(p=>p.k==='compte');if(cpt)put(0,'d:compte',`${/CNM/.test(cpt.l)?'Créer votre espace CNM et demander l\'affiliation (20 jours ouvrés)':'Créer votre accès au site de dépôt'}`,'');
  F.filter(p=>!['ref','compte','budget','pres'].includes(p.k)&&!(p.k==='licence'&&dejaLicence)).forEach(p=>put(p.d?0:1,'d:'+p.k,'Obtenir : '+minus(p.l)));
  if(F.some(p=>p.k==='pres'))put(2,'d:pres','Écrire la présentation du projet, avec le plan donné plus bas');
  if(F.some(p=>p.k==='budget'))put(2,'d:budget','Faire le budget : le total des dépenses doit être égal au total des recettes');
  put(2,'coherence','Vérifier que les sommes et les dates sont les mêmes partout dans le dossier');
  put(3,'relire','Faire relire le dossier par quelqu\'un qui ne connaît pas le projet');
  put(3,'depot','Déposer le dossier, et garder la preuve du dépôt',a.url_officielle);
  const cible=dateCible(a),n=cible?days(cible):null,marge=n==null?0:Math.min(3,Math.floor(n/8)),noms=['Vérifier et lancer ce qui prend du temps','Réunir les documents et les accords','Écrire le dossier et le budget','Relire et déposer'],pas=[.25,.55,.85,1];
  return E.map((l,i)=>{const d=n==null?null:new Date(today.getFullYear(),today.getMonth(),today.getDate()+Math.round((n-marge)*pas[i]));return {nom:noms[i],l,d,quand:d?(days(isoDe(d))<=0?'aujourd\'hui':`avant le ${jourTxt(d)}`):`étape ${i+1}`};}).filter(e=>e.l.length);}
function alertesRoute(a){const o=[],st=statusOf(a),cible=dateCible(a),n=cible?days(cible):null,b=docsBilan(a),v=verdict(a);
  if(st.k==='fermee')o.push(`Cette aide est fermée pour l'instant. Notre fiche indique : « ${a.statut} ». Vous pouvez préparer votre dossier à l'avance.`);
  if(/^Ouvre/.test(st.w))o.push(`Le dépôt n'est pas encore ouvert : il ${minus(st.w)}.`);
  const long=Math.max(0,...b.faire.map(p=>p.d||0),v.regler.some(x=>/30 jours/.test(x))?30:0);
  if(n!=null&&long&&n<long+3)o.push(`Le délai est court : il reste ${n} jour${n>1?'s':''}, et une démarche en demande environ ${long}. Appelez le financeur ou visez la session suivante.`);
  else if(n!=null&&n<14)o.push(`Il reste ${n} jour${n>1?'s':''} : c'est court pour un dossier complet.`);
  return o;}
const ouvreLien=u=>/^https?:/.test(u||'')?` <a href="${esc(u)}" target="_blank" rel="noopener">Ouvrir ↗</a>`:'';
const resume=a=>{const v=verdict(a),c=calcul(a),b=docsBilan(a);return [
  ['Éligibilité',v.k==='attente'?`${v.total-v.reste} réponse${v.total-v.reste>1?'s':''} sur ${v.total}`:v.t],
  ['À demander',c.conseil!=null?`${c.fixe?'':'Jusqu\'à '}${eur(c.conseil)}`:c.connu?'À calculer':'À voir avec le financeur'],
  ['Documents',`${b.ok.length} prêt${b.ok.length>1?'s':''} sur ${b.P.length-b.sans.length}`],
  ['Dépôt',dateCible(a)?jourTxt(parse(dateCible(a))):'Date à choisir']];};
function pRoute(a){const r=R(a.id),E=etapes(a),b=docsBilan(a),c=calcul(a),cible=dateCible(a),tot=E.reduce((s,e)=>s+e.l.length,0),fait=E.reduce((s,e)=>s+e.l.filter(x=>r.fait[x.k]).length,0);
  return `<div class="rtete"><h2>Ma feuille de route</h2><div class="acts2"><button class="btn btn-secondary sm" id="pdf">Enregistrer en PDF ou imprimer</button>${cible?'<button class="btn btn-secondary sm" id="ics">Ajouter les dates à mon agenda</button>':''}</div></div>
  <div class="deuxcol egal"><label class="sfield">Nom du projet<input data-txt="projet" value="${esc(r.projet)}" placeholder="Ex. Premier album"></label><label class="sfield">Date de dépôt visée<input type="date" data-txt="date" min="${isoDe(today)}" value="${esc(cible)}"></label></div>
  <dl class="resume">${resume(a).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  ${alertesRoute(a).map(x=>`<p class="alerte">${esc(x)}</p>`).join('')}
  <section class="rsec"><div class="rtete"><h3>Ce qu'il reste à faire</h3><span class="muted">${fait} sur ${tot} fait${fait>1?'s':''}</span></div>
  ${cible?'':'<p class="muted">Choisissez une date de dépôt ci-dessus pour obtenir un calendrier.</p>'}
  <ol class="phases">${E.map(e=>`<li><div class="ph"><b>${e.nom}</b><span class="mono">${e.quand}</span></div><ul>${e.l.map(x=>`<li><label><input type="checkbox" data-fait="${esc(x.k)}" ${r.fait[x.k]?'checked':''}><span>${esc(x.t)}</span></label>${ouvreLien(x.plus)}</li>`).join('')}</ul></li>`).join('')}</ol></section>
  ${b.ok.length?`<section class="rsec"><h3>Ce que vous avez déjà</h3><ul class="pieces">${b.ok.map(p=>`<li class="coche">${esc(p.l)}</li>`).join('')}</ul></section>`:''}
  <section class="rsec"><h3>Le plan de votre dossier</h3><p class="muted">Répondez à ces questions avec vos mots, dans cet ordre. Si le financeur impose un formulaire, suivez le sien.</p><ol class="plan">${plan(a).map(([t,q])=>`<li><b>${t}</b><span>${esc(q)}</span></li>`).join('')}</ol></section>
  <section class="rsec"><h3>Où déposer</h3><p>${esc(a.mode_depot||'Voir la fiche officielle.')}${ouvreLien(a.url_officielle)}</p></section>
  ${ctaHTML(a)}`;}

/* ---------- Appel à HopHopHop ---------- */
const resumeTexte=a=>{const v=verdict(a),b=docsBilan(a),r=R(a.id);return ['Bonjour,','',`Je prépare une demande d'aide et j'aimerais être accompagné·e.`,'',`Projet : ${r.projet||'(à préciser)'}`,`Aide visée : ${a.programme} (${orgName(a)})`,...resume(a).map(([k,x])=>`${k} : ${x}`),...(b.faire.length?['Il me manque : '+b.faire.map(p=>p.l).join(' ; ')]:[]),...(v.regler.length?['À régler : '+v.regler.join(' ')]:[]),'','Merci !'].join('\n');};
function lienContact(a){if(CONTACT.email)return `mailto:${CONTACT.email}?subject=${encodeURIComponent(a?`Demande d'aide : ${a.programme} (${orgName(a)})`:'Accompagnement pour une demande de subvention')}&body=${encodeURIComponent(a?resumeTexte(a):'Bonjour,\n\nJ\'aimerais être accompagné·e pour une demande de subvention.\n\nMon projet : ')}`;
  return CONTACT.rdv||(CONTACT.tel?'tel:'+CONTACT.tel.replace(/[^\d+]/g,''):'');}
const contactClair=()=>[CONTACT.email,CONTACT.tel,CONTACT.rdv].filter(Boolean).join(' · ');
function ctaHTML(a){const u=lienContact(a);
  return `<section class="cta"><div><span class="eyebrow">${a?'Et maintenant':'Accompagnement'}</span><h2>${a?'On le monte ensemble ?':'Vous préférez être accompagné·e ?'}</h2><p>${a?`${CONTACT.nom} peut relire votre dossier, vous aider sur le budget ou le monter avec vous.${CONTACT.email?' Votre feuille de route est déjà résumée dans le message : il ne reste qu\'à l\'envoyer.':''}`:`${CONTACT.nom} vous aide à choisir la bonne aide, à faire le budget et à monter le dossier.`}</p></div>
  <div class="ctab">${u?`<a class="btn btn-primary" href="${esc(u)}" ${/^http/.test(u)?'target="_blank" rel="noopener"':''}>${CONTACT.email?`Écrire à ${CONTACT.nom}`:CONTACT.rdv?'Prendre rendez-vous':`Appeler ${CONTACT.nom}`}</a><span>${esc(contactClair())}</span><a class="btn btn-ghost-dark" href="${SITE}" target="_blank" rel="noopener">Voir le site ↗</a>`:'<button class="btn btn-primary" disabled>Demander un accompagnement</button><span>Coordonnées bientôt disponibles.</span>'}${a&&u?'<button class="btn btn-ghost-dark sm" id="copier">Copier mon résumé</button>':''}</div>${a?suivre():''}</section>`;}

/* ---------- PDF et agenda ---------- */
const lp=(u,t)=>/^https?:/.test(u||'')?`<a href="${esc(u)}">${esc(t||court(u))}</a>`:'';
function imprimer(a){const r=R(a.id),E=etapes(a),b=docsBilan(a),c=calcul(a),v=verdict(a),cible=dateCible(a),n=cible?days(cible):null;let p=document.getElementById('print');if(!p){p=document.createElement('div');p.id='print';document.body.appendChild(p);}
  const pts=[...v.ko,...v.verif.map(([,x])=>'À vérifier : '+x),...v.regler],lg=(k,x,cl='')=>`<tr class="${cl}"><th>${k}</th><td>${x}</td></tr>`;
  const ordre=[...b.faire,...b.ok],d8=e=>e.d?`<b>${e.d.getDate()===1?'1er':e.d.getDate()}</b><span>${MOISL[e.d.getMonth()]}</span>`:`<b>${e.quand.replace(/\D/g,'')}</b><span>étape</span>`;
  p.innerHTML=`<header class="phead"><div class="pmarque">${gimic(C.creme,22)}<b>Bòrd Sub</b><span>Feuille de route du ${jourTxt(today)}</span></div><h1>${esc(r.projet||a.programme)}</h1><p>${r.projet?esc(a.programme)+' · ':''}${esc(orgName(a))}</p></header>
  <dl class="presume"><div><dt>${c.fixe?'Somme fixe':'À demander'}</dt><dd>${c.conseil!=null?(c.fixe?'':'<small>jusqu\'à</small> ')+eur(c.conseil):c.connu?'À calculer':'À voir avec le financeur'}</dd></div><div><dt>À déposer</dt><dd>${cible?`<small>avant le</small> ${jourTxt(parse(cible))}`:'Date à choisir'}</dd>${n!=null?`<small>${n===0?'aujourd\'hui':`dans ${n} jour${n>1?'s':''}`}</small>`:''}</div><div><dt>Documents</dt><dd>${b.ok.length} sur ${b.P.length-b.sans.length}</dd><small>${b.faire.length?`${b.faire.length} à préparer`:'tout est prêt'}</small></div></dl>
  <section class="pverdict ${VCL[v.k]}"><b>Éligibilité : ${minus(v.t)}</b>${pts.length?`<ul>${pts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</section>
  ${alertesRoute(a).map(x=>`<p class="palerte">${esc(x)}</p>`).join('')}
  <h2><i>1</i>Ce qu'il vous reste à faire</h2><div class="pcal">${E.map(e=>`<div class="pph"><div class="pdate">${d8(e)}</div><div><h3>${e.nom}</h3><ul class="pcases">${e.l.map(x=>`<li class="${r.fait[x.k]?'vu':''}">${esc(x.t)}${lp(x.plus)?`&nbsp;: ${lp(x.plus,'ouvrir la page')}`:''}</li>`).join('')}</ul></div></div>`).join('')}</div>
  <h2><i>2</i>Vos documents</h2><table class="pdocs"><thead><tr><th>Document</th><th>Ce que c'est, où le trouver</th><th>État</th></tr></thead><tbody>${ordre.map(x=>{const ok=etatDoc(r,x)==='ok';return `<tr><th>${esc(x.l)}</th><td>${x.t.replace(/ ↗/g,'')}${x.url?' '+lp(x.url,'Ouvrir la page'):''}</td><td class="${ok?'pret':'afaire'}">${ok?'✓ Prêt':esc(ditNon(x))}</td></tr>`;}).join('')}</tbody></table>${b.P.some(x=>x.note)?`<p class="psmall">Les documents de l'année ${N1} sont souvent demandés aux structures : à confirmer dans la liste officielle.</p>`:''}
  <div class="pbloc"><h2><i>3</i>La somme à demander</h2><table class="psomme">${c.total!=null?lg('Budget total du projet',eur(c.total)):''}${c.total!=null?lg('Argent déjà trouvé',eur(c.trouve)):''}${c.besoin!=null?lg('Il vous manque',eur(c.besoin)):''}${c.lignes.length?lg('Calcul du financeur',c.lignes.map(esc).join('<br>')):''}${c.conseil!=null?lg(c.fixe?'Somme fixe':'À demander, au plus',eur(c.conseil),'fort'):lg('Montant',esc(a.montant_resume?`La fiche indique : « ${a.montant_resume} »`:'La fiche ne donne pas de montant : posez la question au financeur.'))}${c.reste>0?lg('Reste à trouver ailleurs',eur(c.reste)):''}</table>${c.m.n?`<p class="psmall">${esc(c.m.n)}</p>`:''}${c.alertes.map(x=>`<p class="palerte">${esc(x)}</p>`).join('')}</div>
  <div class="pbloc"><h2><i>4</i>Le plan de votre dossier</h2><p>Répondez à ces questions avec vos mots, dans cet ordre.</p><table class="pplan">${plan(a).map(([t,q])=>lg(t,esc(q))).join('')}</table></div>
  <div class="pbloc"><h2><i>5</i>Où déposer</h2><p>${esc(a.mode_depot||'Voir la fiche officielle.')}</p>${lp(a.url_officielle)?`<p>Fiche officielle : ${lp(a.url_officielle)}</p>`:''}${lp(a.url_conditions_pdf)&&a.url_conditions_pdf!==a.url_officielle?`<p>Règlement : ${lp(a.url_conditions_pdf)}</p>`:''}</div>
  <section class="pcta"><div><b>On le monte ensemble ?</b><p>${CONTACT.nom} peut relire votre dossier, vous aider sur le budget ou le monter avec vous.</p></div><div><a class="pmail" href="mailto:${CONTACT.email}">${CONTACT.email}</a><a href="${SITE}">${court(SITE)}</a><span>${RESEAUX.map(([k,u])=>`<a href="${u}">${k}</a>`).join(' · ')}</span></div></section>
  <p class="psmall">${PRUDENCE} Fiche relue le ${esc((a.date_derniere_verification||'').split('-').reverse().join('/'))}.</p>`;
  typo(p);const t=document.title;document.title='Feuille de route - '+(r.projet||a.programme);setTimeout(()=>{window.print();document.title=t;},50);}
function telecharger(nom,txt,type){const u=URL.createObjectURL(new Blob([txt],{type})),l=document.createElement('a');l.href=u;l.download=nom;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);}
function agenda(a){const t=x=>String(x||'').replace(/\\/g,'\\\\').replace(/([,;])/g,'\\$1').replace(/\r?\n/g,'\\n'),jour=d=>isoDe(d).replace(/-/g,''),nom=R(a.id).projet||a.programme;
 const plie=l=>{const o=[];while(l.length>36){o.push(l.slice(0,36));l=' '+l.slice(36);}o.push(l);return o.join('\r\n');},now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bord Sub//FR','CALSCALE:GREGORIAN'],ev=(k,d,s,desc)=>{const f=new Date(d);f.setDate(f.getDate()+1);L.push('BEGIN:VEVENT',`UID:${a.id}-${k}@bord-sub`,`DTSTAMP:${now}`,`DTSTART;VALUE=DATE:${jour(d)}`,`DTEND;VALUE=DATE:${jour(f)}`,`SUMMARY:${t(s)}`,`DESCRIPTION:${t(desc)}`,'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${t(s)}`,'TRIGGER:-P2D','END:VALARM','END:VEVENT');};
 etapes(a).forEach((e,i)=>ev('e'+i,e.d,`${e.nom} · ${nom}`,e.l.map(x=>'- '+x.t).join('\n')));ev('limite',parse(dateCible(a)),`Date de dépôt · ${nom}`,a.url_officielle||'');
 L.push('END:VCALENDAR');return L.map(plie).join('\r\n')+'\r\n';}

/* ---------- Vue du parcours ---------- */
const ETAPES=[['Suis-je éligible ?',pElig],['Combien demander ?',pMontant],['Mes documents',pDocs],['Ma feuille de route',pRoute]];
function vRoute(id,n){const a=DB.aides.find(x=>x.id===id);if(!a||sansParcours(a))return vFiche(id);
  const r=R(id),v=verdict(a),b=docsBilan(a),fait=[v.k!=='attente',calcul(a).pret&&Object.values(r.val).some(x=>nb(x)!=null),b.P.every(p=>etatDoc(r,p)),false];
  return nav('routes')+`<div class="wrap parcours"><div class="crumb"><a href="#aide-${id}">← Fiche de l'aide</a></div><div class="ptit"><span class="eyebrow">${esc(orgName(a))}</span><h1>${esc(a.programme)}</h1></div>
  <nav class="etapes" aria-label="Étapes"><ol>${ETAPES.map(([t],i)=>`<li class="${n===i+1?'on ':''}${fait[i]?'fait':''}"><a href="#route-${id}-${i+1}" ${n===i+1?'aria-current="step"':''}><span class="num">${fait[i]?'✓':i+1}</span><b>${t}</b></a></li>`).join('')}</ol></nav>
  <main class="pcorps">${ETAPES[n-1][1](a)}
  <div class="stepnav">${n>1?`<a class="btn btn-secondary" href="#route-${id}-${n-1}">← ${ETAPES[n-2][0]}</a>`:'<span></span>'}${n<4?`<a class="btn ${n===1&&v.k==='ko'?'btn-secondary':'btn-primary'}" id="suite" href="#route-${id}-${n+1}">${n===1&&v.k==='ko'?'Continuer quand même':ETAPES[n][0]} →</a>`:`<a class="btn btn-secondary" href="#resultats">Chercher une autre aide</a>`}</div></main></div>${footer()}`;}
function bindRoute(id,n){const a=DB.aides.find(x=>x.id===id);if(!a||sansParcours(a))return;const r=R(id);r.etape=n;save();
  const dir=h=>{const d=document.getElementById('direct');if(d){d.innerHTML=h;typo(d);}};
  document.querySelectorAll('[data-rep]').forEach(i=>i.addEventListener('change',()=>{r.rep[i.dataset.rep]=i.value;touche(id);render(true);}));
  document.querySelectorAll('[data-doc]').forEach(i=>i.addEventListener('change',()=>{r.docs[i.dataset.doc]=i.value;touche(id);render(true);}));
  document.querySelectorAll('[data-com]').forEach(i=>i.addEventListener('change',()=>{S.commun[i.dataset.com]=i.value;touche(id);render(true);}));
  document.querySelectorAll('[data-cas]').forEach(i=>i.addEventListener('change',()=>{const av=casDe(a);r.cas=+i.dataset.cas;const ap=casDe(a);// une somme n'est gardée que si elle désigne la même chose
    for(const k of ['t','u'])for(let j=0;j<4;j++)if(((av[k]||[])[j]||[])[1]!==((ap[k]||[])[j]||[])[1])delete r.val[k+j];touche(id);render(true);}));
  document.querySelectorAll('[data-val]').forEach(i=>i.addEventListener('input',()=>{r.val[i.dataset.val]=i.value;i.setAttribute('aria-invalid',i.value.trim()!==''&&nb(i.value)==null);touche(id);dir(montantHTML(a));}));
  document.querySelectorAll('[data-fait]').forEach(i=>i.addEventListener('change',()=>{if(i.checked)r.fait[i.dataset.fait]=1;else delete r.fait[i.dataset.fait];touche(id);render(true);}));
  document.querySelectorAll('[data-txt]').forEach(i=>i.addEventListener('change',()=>{r[i.dataset.txt]=i.value.trim();touche(id);renderDoux();}));
  const on=(k,f)=>{const b=document.getElementById(k);if(b)b.addEventListener('click',f);};
  on('pdf',()=>imprimer(a));on('ics',()=>{telecharger('feuille-de-route.ics',agenda(a),'text/calendar;charset=utf-8');toast('Fichier téléchargé : ouvrez-le pour ajouter les dates.');});
  on('copier',async()=>{try{await navigator.clipboard.writeText(resumeTexte(a));toast('Résumé copié.');}catch(e){toast('La copie n\'a pas marché.');}});}

/* ---------- Mes feuilles de route ---------- */
const mesRoutes=()=>Object.entries(S.routes).filter(([,r])=>r.maj).map(([id,r])=>[DB.aides.find(a=>a.id===id),r]).filter(([a])=>a).sort((x,y)=>y[1].maj.localeCompare(x[1].maj));
function vRoutes(){const L=mesRoutes();
  return nav('routes')+`<div class="wrap parcours"><div class="ptit"><h1>Mes feuilles de route</h1><p class="muted">Elles sont gardées sur cet appareil, dans ce navigateur. Pensez à les enregistrer en PDF.</p></div>
  ${L.length?`<div class="rliste">${L.map(([a,r])=>`<article class="card"><span class="org">${esc(orgName(a))}</span><h3><a href="#route-${a.id}-${r.etape||1}">${esc(r.projet?r.projet+' · '+a.programme:a.programme)}</a></h3><dl class="resume">${resume(a).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="acts2"><button class="lien" data-suppr="${a.id}">Supprimer</button><a class="btn btn-secondary sm" href="#route-${a.id}-${r.etape||1}">Continuer →</a></div></article>`).join('')}</div>`:'<div class="empty"><p style="margin:0 0 16px">Choisissez une aide et répondez aux questions : votre feuille de route apparaîtra ici.</p><a class="btn btn-primary" href="#resultats">Trouver une aide →</a></div>'}</div>${footer()}`;}
function bindRoutes(){document.querySelectorAll('[data-suppr]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.suppr,r=S.routes[id];delete S.routes[id];save();render(true);toast('Feuille de route supprimée.',()=>{S.routes[id]=r;save();render(true);});}));}

/* ---------- Confort de saisie ---------- */
// Message bref en bas d'écran, avec « Annuler » si besoin
function toast(txt,annuler){let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.appendChild(t);}
 t.innerHTML=`<span>${esc(txt)}</span>${annuler?'<button type="button">Annuler</button>':''}`;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>{t.hidden=true;},annuler?8000:4000);
 const b=t.querySelector('button');if(b)b.addEventListener('click',()=>{t.hidden=true;annuler();});}
// Après une saisie, on attend la fin du clic en cours avant de redessiner : sinon le clic est perdu.
let APPUI=false,ATTENTE=false;
document.addEventListener('pointerdown',()=>{APPUI=true;},true);
const finAppui=()=>{setTimeout(()=>{APPUI=false;if(ATTENTE){ATTENTE=false;render(true);}},0);};
document.addEventListener('pointerup',finAppui,true);document.addEventListener('pointercancel',finAppui,true);
function renderDoux(){if(APPUI)ATTENTE=true;else setTimeout(()=>render(true),0);}
// Retrouver le champ actif après un nouveau dessin
function reperer(){const e=document.activeElement;if(!e||e===document.body||!document.getElementById('app').contains(e))return null;const at=[...e.attributes].filter(a=>a.name==='id'||a.name.startsWith('data-'));if(!at.length)return null;
 let sel=null;try{sel=[e.selectionStart,e.selectionEnd];}catch(_){}return {q:e.tagName.toLowerCase()+at.map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join(''),sel,st:e.scrollTop};}
function retrouver(m){if(!m)return;const e=document.querySelector('#app '+m.q);if(!e)return;e.focus({preventScroll:true});if(m.sel&&m.sel[0]!=null)try{e.setSelectionRange(m.sel[0],m.sel[1]);}catch(_){}e.scrollTop=m.st;}
// Espaces insécables devant ? ! : ; » € % : pas de signe seul en début de ligne
function typo(el){const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.data,u=t.replace(/ (?=[?!:;»€%])/g,'\u00a0').replace(/« /g,'«\u00a0').replace(/(\d) (?=\d{3}(\D|$))/g,'$1\u00a0');if(u!==t)n.data=u;}}

/* ---------- Routeur ---------- */
function render(keepScroll){
  let h=(location.hash||'#accueil').slice(1);const app=document.getElementById('app'), y=window.scrollY,actif=keepScroll?reperer():null;
  if(h==='resultats')RETOUR=false;
  document.body.classList.remove('has-tabbar');document.getElementById('tabbar').innerHTML='';
  const mr=h.match(/^route-([A-Z]+-\d+)-([1-4])$/);
  if(h==='q2'||h==='q3'){const n=h==='q2'?2:3;app.innerHTML=vQuiz(n);bindQuiz(n);}
  else if(h==='resultats'){app.innerHTML=vResultats();bindResultats();tabbar('aides');}
  else if(h.startsWith('aide-')){app.innerHTML=vFiche(h.slice(5));tabbar('aides');}
  else if(mr){app.innerHTML=vRoute(mr[1],+mr[2]);bindRoute(mr[1],+mr[2]);tabbar('routes');}
  else if(h==='mes-routes'){app.innerHTML=vRoutes();bindRoutes();tabbar('routes');}
  else {if(!['accueil','q1','comment','financeurs'].includes(h)){history.replaceState(null,'','#accueil');h='accueil';}// ancienne adresse
    app.innerHTML=vAccueil();bindQ1();tabbar('accueil');
    if(h==='q1')setTimeout(()=>{const i=document.getElementById('depInput');if(i)i.focus();},50);
    else{const t=document.getElementById(h);if(t&&!keepScroll)setTimeout(()=>t.scrollIntoView(),0);}}
  typo(app);
  if(keepScroll)window.scrollTo(0,y);else if(!['comment','financeurs'].includes(h))window.scrollTo(0,0);
  if(actif)retrouver(actif);
  const ti=app.querySelector('h1');document.title=(ti&&!['accueil','q1','comment','financeurs'].includes(h)?ti.textContent.trim()+' · ':'')+'Bòrd Sub';
  app.querySelectorAll('.etapes .on').forEach(e=>{const n=e.closest('ol');n.scrollLeft=e.offsetLeft-n.offsetLeft-16;});
}
// Revenir d'une fiche ramène au même endroit de la liste
let PREC=location.hash,YLISTE=0;
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',()=>{if(PREC==='#resultats')YLISTE=window.scrollY;const retour=/^#aide-/.test(PREC)&&location.hash==='#resultats';if(!retour&&!/^#aide-/.test(location.hash))F.shown=12;PREC=location.hash;render();if(retour)window.scrollTo(0,YLISTE);});
document.getElementById('app').innerHTML='<p class="wrap" style="padding-block:40px" role="status">Chargement des aides…</p>';
// Sans le fichier des questions, l'appli marche quand même : elle pose les conditions officielles telles quelles.
Promise.all([window.chargerBase(),fetch('/regles-aides.json?v='+Date.now()).then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([j,rg])=>{DB=j;RG=rg;render();}).catch(e=>{console.error(e);document.getElementById('app').innerHTML='<div class="wrap" style="padding-block:56px;max-width:640px"><h1 style="font-size:32px">La base des aides ne répond pas</h1><p>Réessayez dans quelques minutes.</p><p class="muted">Si vous gérez Bòrd Sub : le projet Supabase s\'est peut-être mis en pause après une semaine sans utilisation. Ouvrez-le sur <a href="https://supabase.com/dashboard" target="_blank" rel="noopener">supabase.com</a> et cliquez sur « Restore project ».</p><p class="muted">Vos feuilles de route ne sont pas perdues : elles sont gardées sur cet appareil.</p><button class="btn btn-primary" onclick="location.reload()">Réessayer</button></div>';});
