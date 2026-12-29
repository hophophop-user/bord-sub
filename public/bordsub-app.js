// Bòrd Sub : interface reprise du prototype validé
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
const store={get(k,d){try{const v=localStorage.getItem('bordsub:'+k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('bordsub:'+k,JSON.stringify(v));}catch(e){}}};
let S=Object.assign({dep:null,profil:null,projets:[],suivies:[],coches:{}},store.get('state',{}));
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
REG:1,2,14,20,23,24,32,34,82 ac s;3,21 c x;44 c s;4,11,17,18,29,36,52,53,56,57,64,71 l l;5,22 lp tl;6,86 lp x;7,15,26,31,45,49,55,63,69,77,85 f f;8 lc et;9,51 p d;10,33,67 c x;12,13,65,66,87 l x;16,73 l ls;19 c s;62 ac sx;25,35,37,41,78 ac t;27 l l;28 l el;30,59 aclfp x;38 lc e;39 cfl stf;40,58 lfc xl;42 l lf;43 lcf x;46 pl dvtx;47 lc s;48 acl t;50,75 lp lx;54 acp s;60,76,88 * *;61 acp std;68 aco sot;70 l e;72 pa dv;74 alp sx;79 acl sdv;80 acfl tf;81 a t;83 c x;84 acl t;89 clp x;90 lp x;91 lp x`.split('\n').forEach(li=>{const [org,reste]=li.split(':');reste.split(';').forEach(g=>{const [ids,p,j]=g.split(' ');ids.split(',').forEach(n=>{CLASSEMENT[org+'-'+n.padStart(3,'0')]=[p==='*'?null:[...p].map(x=>LP[x]),j==='*'?null:[...j].map(x=>LJ[x])];});});});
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

// Deux vues : le portail public (sans compte) et l'espace abonné (menu à gauche).
// Tant que les comptes n'existent pas, l'espace ne s'ouvre qu'en aperçu, sur l'ordinateur où tourne l'appli. À remplacer par la vraie connexion.
const APERCU=/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$/.test(location.hostname);
const abonne=()=>APERCU&&!!S.espace;
const RESERVE=/^(bord|structure|dossiers|calendrier|nouveau-.*|dossier-.*)$/;// adresses de l'espace abonné
// Un inscrit qui ne paie pas a droit à un dossier, avec tout l'espace ; l'abonné n'a pas de limite.
const essai=()=>S.formule==='essai';
const dossierEnCours=aide=>S.dossiers.find(d=>d.aide===aide&&!['déposé','accepté','refusé'].includes(d.statut));
const limite=aide=>essai()&&!dossierEnCours(aide)&&mesDossiers().length>=1;
let SUITE='',NAVK='';
const MENU_PUB=[['accueil','Accueil','accueil'],['resultats','Trouver une aide','aides'],['offres','Offres','offres']];
const MENU_ABO=[['bord','Accueil','bord'],['structure','Ma structure','str'],['resultats','Ma recherche','aides'],['dossiers','Mes dossiers','dos']];
const filet='<div class="filet"><i></i><i></i><i></i><i></i><i></i></div>';
const liens=(M,active)=>M.map(([h,l,k])=>`<a href="#${h}" ${active===k?'class="on" aria-current="page"':''}>${l}</a>`).join('');
function nav(active){
  NAVK=active;
  if(abonne())return `<header class="mobtop"><a class="brand" href="#bord">${gimic(C.creme,22)}Bòrd Sub</a><button class="quitter" data-quitter>Quitter l'espace</button></header>`;
  return `${filet}<header class="topnav"><div class="wrap"><a class="brand" href="#accueil">${gimic(C.nuit,26)}Bòrd Sub</a>
  <nav class="navlinks" aria-label="Navigation">${liens(MENU_PUB,active)}</nav><a class="btn btn-secondary bespace" href="#compte" ${active==='compte'?'aria-current="page"':''}>Espace abonné</a></div></header>`;
}
// Menu vertical de l'espace abonné
function cote(){
  const [a,b]=SECTIONS_STR.reduce((t,x)=>{const [m,n]=countSec(x);return [t[0]+m,t[1]+n];},[0,0]),al=alertes().length,n={bord:al||'',str:b?Math.round(100*a/b)+' %':'',aides:S.suivies.length?'★ '+S.suivies.length:'',dos:S.dossiers.length||''};
  const dit={bord:'alertes : ',str:'remplie à ',aides:'aides suivies : ',dos:'dossiers : '};
  return `<aside class="side"><a class="brand" href="#bord">${gimic(C.creme,26)}Bòrd Sub</a><nav aria-label="Espace abonné">${MENU_ABO.map(([h,l,k])=>`<a href="#${h}" ${NAVK===k?'class="on" aria-current="page"':''}>${NAVK===k?gimic(C.creme,16):'<span class="sp"></span>'}${l}${n[k]!==''?`<small><span class="lect">${dit[k]}</span>${n[k]}</small>`:''}</a>`).join('')}</nav>
  <div class="foot"><p>${essai()?'Essai : votre premier dossier est offert.':'Formule abonné.'}<br>Aperçu : tout reste sur cet ordinateur.</p><a href="#accueil">Voir le portail public</a><button class="quitter" data-quitter>Quitter l'espace</button></div></aside>`;
}
const cadre=html=>abonne()?`${filet}<div class="app">${cote()}<div class="zone">${html}</div></div>`:html;
const sousMenu=k=>abonne()?`<nav class="tabs" aria-label="Ma recherche"><a href="#resultats" ${k==='toutes'?'class="on" aria-current="page"':''}>Toutes les aides</a><a href="#calendrier" ${k==='suivies'?'class="on" aria-current="page"':''}>Aides suivies et dates${S.suivies.length?` · ${S.suivies.length}`:''}</a></nav>`:'';
document.addEventListener('click',e=>{if(e.target.closest('[data-quitter]')){S.espace=false;save();SUITE='';if(location.hash==='#accueil')render();else location.hash='accueil';}});
function tabbar(active){
  const items=abonne()?MENU_ABO.map(([h,l,k])=>[h,l.replace(/^(Ma|Mes) (.)/,(m,x,c)=>c.toUpperCase()),k]):[['accueil','Accueil','accueil'],['resultats','Aides','aides'],['offres','Offres','offres'],['compte','Espace abonné','compte']];
  document.getElementById('tabbar').innerHTML=items.map(([h,l,k])=>`<a href="#${h}" ${k===active?'class="on" aria-current="page"':''}>${k===active?gimic(C.creme,18):'<span class="ring"></span>'}${l}</a>`).join('');
  document.body.classList.add('has-tabbar');
}
function footer(){return abonne()&&NAVK!=='accueil'?'':`<footer><div class="filet"><i></i><i></i><i></i><i></i><i></i></div><div class="wrap"><span class="brand">${gimic(C.creme,20)}Bòrd Sub</span><span>Un service HopHopHop · se relie à Bòrd Pro · sources officielles relues chaque mois</span></div></footer>`;}

/* ---------- Accueil ---------- */
function vAccueil(){
  NAVK='accueil';const dep=S.dep, list=sortAides(aidesDuDep(dep)).filter(a=>{const st=statusOf(a);return st.k==='bientot'||st.k==='ouverte';}).slice(0,4), d=dep?depObj(dep):null;
  return `<div class="hero"><div class="filet"><i></i><i></i><i></i><i></i><i></i></div>
  <div class="wrap topin"><a class="brand" href="#accueil">${gimic(C.creme,28)}Bòrd Sub</a><nav class="navlinks" aria-label="Navigation">${liens(MENU_PUB,'accueil')}</nav><a class="btn btn-ghost-dark bespace" href="#${abonne()?'bord':'compte'}">${abonne()?'Revenir à mon espace':'Espace abonné'}</a></div>
  <div class="wrap hero-grid"><div><div class="pills"><span class="pill">GRATUIT</span><span class="pill">SANS COMPTE</span><span class="pill">RELU CHAQUE MOIS</span></div>
  <h1>Quelles aides pour votre musique&nbsp;?</h1><p class="lead">Trois questions, et vous voyez toutes les aides auxquelles vous pouvez prétendre : Adami, Spedidam, Sacem, CNM, votre DRAC et votre Région.</p>
  <form class="herosearch" id="hsearch" role="search"><label for="hq">Vous savez déjà ce que vous cherchez ?</label><div><input id="hq" type="search" placeholder="festival, disque, résidence…"><button class="btn btn-ghost-dark" type="submit">Chercher</button></div></form></div>
  ${qStep1()}</div><div class="filigrane">${gimic(C.creme,430).replace('class="gimic"','class="gimic" style="width:100%;height:auto"')}</div></div>
  <section class="band" id="comment"><div class="wrap"><div class="eyebrow">Comment ça marche</div>
  <div class="how"><article><span class="n">01</span><h3>Vous répondez à 3 questions</h3><p class="muted">Votre département, ce que vous faites, votre projet. Rien d'autre.</p></article><article><span class="n">02</span><h3>Vous voyez vos aides</h3><p class="muted">Triées par date limite, avec le montant, les pièces et le lien officiel.</p></article><article><span class="n">03</span><h3>Vous montez vos dossiers</h3><p class="muted">Pour aller plus loin, l'espace abonné : votre structure, vos aides suivies et vos dossiers, étape par étape.</p></article></div></div></section>
  <section class="band creme"><div class="wrap"><div class="sechead"><div><div class="eyebrow">${d?esc(d.nom+' ('+d.code+') · '+d.region):'Aides nationales'}</div><h2>Ça ferme bientôt</h2></div><a class="linkarrow" href="#resultats">Voir toutes les aides →</a></div>
  <div class="dl">${list.map(dlRow).join('')}</div></div></section>
  <section class="band" id="financeurs"><div class="wrap"><div class="eyebrow">Les financeurs suivis</div>
  <div class="stats"><div><b>${DB.aides.length}</b><span class="muted">aides recensées</span></div><div><b>${DB.departements.length}</b><span class="muted">départements</span></div><div><b>6</b><span class="muted">familles de financeurs</span></div></div>
  <div class="orgs"><span>Adami</span><span>Spedidam</span><span>Sacem</span><span>CNM</span><span>DRAC</span><span>Conseils régionaux</span></div></div></section>
  <section class="band creme" id="offres"><div class="wrap"><div class="eyebrow">Trois façons d'utiliser Bòrd Sub</div><h2 style="font-size:clamp(32px,4vw,44px);margin-top:8px">Gratuit pour chercher. Aidé pour déposer.</h2>
  <div class="offers">
   <div class="offer" style="background:var(--blanc)"><h3>Découverte</h3><span class="price">0 €</span><p class="muted" style="margin:0">Pour tout le monde.</p><ul><li>${gimic(C.nuit,14)}Toutes les aides de votre territoire</li><li>${gimic(C.nuit,14)}Fiches claires et liens officiels</li></ul><a class="btn btn-secondary" href="#q1">Trouver mes aides</a></div>
   <div class="offer" style="background:var(--blanc)"><h3>Assistant <span class="tag soon">BIENTÔT</span></h3><span class="price">Prix à définir</span><p class="muted" style="margin:0">Pour monter vos dossiers vous-même, guidé.</p><ul><li>${gimic(C.nuit,14)}Vos aides suivies et leurs dates dans votre agenda</li><li>${gimic(C.nuit,14)}Textes rédigés avec vous, section par section</li><li>${gimic(C.nuit,14)}Budget équilibré au centime</li><li>${gimic(C.nuit,14)}Vérification des pièces avant dépôt</li><li>${gimic(C.nuit,14)}<b>Premier dossier offert à l'inscription</b></li></ul><a class="btn btn-secondary" href="#compte">Voir l'espace abonné</a></div>
   <div class="offer dark"><h3>Accompagnement <span class="tag">AU MOIS</span></h3><span class="price">Prix à définir</span><p class="muted" style="margin:0">Sans engagement, avec l'équipe HopHopHop.</p><ul><li>${gimic(C.creme,14)}Un point mensuel sur vos prochaines aides</li><li>${gimic(C.creme,14)}Relecture de vos dossiers avant dépôt</li><li>${gimic(C.creme,14)}L'assistant inclus</li></ul><a class="btn btn-ghost-dark" href="#compte">Voir l'espace abonné</a></div>
  </div></div></section>${footer()}`;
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
  return `${abonne()?nav('aides'):`${filet}<header class="topnav"><div class="wrap"><a class="brand" href="#accueil">${gimic(C.nuit,26)}Bòrd Sub</a><a href="#q1" class="muted" style="margin-left:auto;font-weight:500">${d?`${esc(d.nom)} (${d.code}) · modifier`:'Choisir mon département'}</a></div></header>`}
  <div class="wrap"><div class="quiz"><div class="qhead"><span class="eyebrow">Étape ${step} sur 3</span><span class="demo">${step===2?'ENCORE 1 QUESTION APRÈS':'DERNIÈRE QUESTION'}</span></div><div class="progress"><i class="on"></i><i class="on"></i><i class="${step===3?'on':''}"></i></div>
  <h1>${step===2?'Vous êtes…':'Votre projet'}</h1><p class="muted" style="margin:0;font-size:18px">${step===2?'Choisissez ce qui vous décrit le mieux. Vous pourrez changer plus tard.':'Plusieurs choix possibles. Sans choix, vous voyez toutes vos aides.'}</p>
  <div class="choices" role="group" aria-label="${step===2?'Profil':'Projet'}">${opts.map(o=>{const on=sel.includes(o[0]);return `<button type="button" class="choice" data-v="${o[0]}" aria-pressed="${on}"><span class="ch-top">${gimic(on?C.creme:C.nuit,22)}<span class="ck"></span></span><b>${esc(o[1])}</b><span class="d">${esc(o[2])}</span></button>`;}).join('')}</div>
  <div class="quiznav"><a class="linkbtn" href="#${RETOUR?'resultats':step===2?'q1':'q2'}" style="text-decoration:none">← Retour</a><a class="btn btn-primary" href="#${step===2&&!RETOUR?'q3':'resultats'}">${RETOUR?'Revenir à mes aides':step===2?'Continuer →':'Voir mes aides →'}</a></div></div></div>`;
}
// Dans l'espace abonné, changer de département ne ramène pas à l'accueil public
function vDep(){return nav('aides')+`<div class="wrap"><div class="quiz qseul">${qStep1()}</div></div>`;}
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
  return nav('aides')+`<div class="summary"><div class="wrap">${sousMenu('toutes')}<div class="ans"><span class="demo" style="font-weight:600">VOS RÉPONSES</span><a class="chip" data-edit href="#q1">${d?`${esc(d.nom)} (${d.code})`:'Choisir mon département'} ✎</a><a class="chip" data-edit href="#q2">${esc(prof?prof[1]:'Tous les profils')} ✎</a><a class="chip" data-edit href="#q3">${esc(proj.length?proj.map(p=>p[1]).join(', '):'Tous les projets')} ✎</a></div>
  <h1 role="status">${list.length} aide${list.length>1?'s':''} ${proj.length===1?'pour '+esc(proj[0][1].charAt(0).toLowerCase()+proj[0][1].slice(1)):'pour vous'}</h1><p class="muted" style="margin:0">${d?`Aides nationales, de la DRAC et de la Région ${esc(d.region)}.`:'Aides nationales seulement. Choisissez votre département pour voir aussi celles de votre région.'} Base vérifiée le ${verifLe()}.</p></div></div>
  <div class="wrap results"><aside class="facets ${FOPEN?'open':''}" id="facets" aria-label="Filtres">
   <div class="facet" role="radiogroup" aria-label="Vous êtes"><h3>Vous êtes</h3>${case_('data-prof','',!S.profil,'Tous les profils',bPf.length,'radio')}${PROFILS.map(p=>case_('data-prof',p[0],S.profil===p[0],p[1],bPf.filter(a=>okProfil(a,p[0])).length,'radio')).join('')}</div>
   <div class="facet"><h3>Type de projet</h3>${PROJETS.map(p=>case_('data-proj',p[0],S.projets.includes(p[0]),p[1],bPj.filter(a=>okProjets(a,[p[0]])).length)).join('')}</div>
   <div class="facet"><h3>Statut</h3>${[['bientot','Ferment dans 14 jours'],['ouverte','Ferment plus tard'],['perm','Permanentes ou à vérifier'],['fermee','Fermées pour l\'instant']].map(([k,l])=>case_('data-st',k,F.statut.has(k),l,bSt.filter(a=>kSt(a)===k).length)).join('')}</div>
   <div class="facet"><h3>Financeur</h3>${Object.entries(orgs).sort((a,b)=>b[1]-a[1]).map(([o,n])=>case_('data-org',o,F.org.has(o),o,n)).join('')}</div>
   ${nf?'<button class="btn btn-secondary" data-raz>Effacer les filtres</button>':''}
   <button class="btn btn-primary fbtn" id="fvoir">Voir ${list.length>1?'les '+list.length+' aides':list.length+' aide'}</button>
  </aside><div class="list"><div class="listhead"><button class="btn btn-secondary fbtn" id="fbtn" aria-expanded="${FOPEN}" aria-controls="facets">${FOPEN?'Fermer les filtres':'Filtres'}${nf?` · ${nf}`:''}</button><div class="search"><input id="q" type="search" placeholder="Rechercher : festival, disque, résidence…" value="${esc(F.q)}" aria-label="Rechercher une aide"></div><span class="muted" style="font-size:14px">${list.length} aide${list.length>1?'s':''} · les plus urgentes d'abord</span></div>
  ${list.length?list.slice(0,F.shown).map((a,i)=>cardHTML(a,i===0&&statusOf(a).k==='bientot')).join(''):'<div class="empty"><p style="margin:0 0 16px">Aucune aide ne correspond à tous ces critères.</p><button class="btn btn-secondary" data-raz>Effacer la recherche et les filtres</button></div>'}
  ${list.length>F.shown?`<button class="btn btn-secondary more" id="more">Voir ${Math.min(12,list.length-F.shown)} aides de plus</button>`:''}
  ${list.length<=F.shown&&(nFerm||nAutres)?`<div class="aussi"><b>Non affichées</b>${nFerm?`<button class="lien" id="voirferm">${nFerm} aide${nFerm>1?'s':''} fermée${nFerm>1?'s':''} pour l'instant : les afficher</button>`:''}${nAutres?`<button class="lien" id="voirprof">${nAutres} aide${nAutres>1?'s':''} pour d'autres profils : les afficher</button>`:''}</div>`:''}</div></div>${footer()}`;
}
function cardHTML(a,hl){const st=statusOf(a),on=S.suivies.includes(a.id);
  return `<a class="card ${hl?'hl':''}" href="#aide-${a.id}"><div class="head"><span style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="org">${esc(orgName(a))}</span>${hl?'<span class="flag">À NE PAS MANQUER</span>':''}</span>${abonne()?`<button class="follow" data-follow="${a.id}" aria-pressed="${on}">${on?'★ Suivie':'☆ Suivre'}</button>`:''}</div>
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
document.addEventListener('click',e=>{const b=e.target.closest('[data-follow]');if(!b)return;e.preventDefault();e.stopPropagation();const id=b.dataset.follow;S.suivies=S.suivies.includes(id)?S.suivies.filter(x=>x!==id):[...S.suivies,id];save();render(true);toast(S.suivies.includes(id)?'Aide ajoutée à votre calendrier.':'Aide retirée de votre calendrier.');});
document.addEventListener('click',e=>{if(e.target.closest('[data-edit]'))RETOUR=true;},true);

/* ---------- Fiche ---------- */
function vFiche(id){
  const a=DB.aides.find(x=>x.id===id);if(!a)return nav('aides')+'<div class="wrap"><p class="empty" style="margin-top:40px">Aide introuvable.</p></div>';
  const st=statusOf(a),on=S.suivies.includes(a.id);
  const pieces=(a.pieces_a_fournir||'').replace(/^.*?:\s*/,'').replace(/\)\.?$/,'').split(/[,;]\s*/).map(s=>s.trim()).filter(s=>s.length>2&&s.length<90);
  const sec=(t,v)=>v?`<section><h2>${t}</h2><p>${esc(v)}</p></section>`:'';
  return nav('aides')+`<div class="wrap"><div class="crumb"><a href="#resultats">← Retour aux aides</a></div>
  <div class="fiche-h"><span class="eyebrow">${esc(orgName(a))} · ${esc(a.type_projet)}</span><h1>${esc(a.programme)}</h1>
  <div class="keys"><div><span class="demo">MONTANT</span><b>${esc((a.montant_resume||'Selon le projet').replace(/^Indicatif\s*:\s*/i,''))}</b></div><div><span class="demo">${a.prochaine_date_limite&&days(a.prochaine_date_limite)<0?'DERNIÈRE DATE CONNUE':'DATE LIMITE'}</span><b class="mono">${a.prochaine_date_limite?fmtDate(a.prochaine_date_limite):'Pas de date fixe'}</b>${stHTML(st)}</div><div><span class="demo">DÉPÔT</span><b style="font-family:var(--f-text);font-size:17px">${esc((a.mode_depot||'Voir la fiche officielle').replace(/\s*\(.*$/,''))}</b></div></div></div>
  <div class="fiche-cols"><article>${sec('Pour qui ?',a.beneficiaires)}${sec('Ce qui est financé',a.description)}${sec('Calendrier',a.calendrier)}${sec('Conditions',a.conditions_cles)}
  ${pieces.length?`<section><h2>Pièces à fournir</h2><ul class="pieces">${pieces.map(p=>!abonne()?`<li class="puce">${esc(p.charAt(0).toUpperCase()+p.slice(1))}</li>`:`<li><label><input type="checkbox" data-coche="${esc(a.id+'|'+p)}" ${(S.coches||{})[a.id+'|'+p]?'checked':''}>${esc(p.charAt(0).toUpperCase()+p.slice(1))}</label></li>`).join('')}</ul><p class="muted" style="font-size:14px;margin-top:10px">Liste à confirmer sur la fiche officielle.${abonne()?' Cochez ce que vous avez déjà : c\'est gardé en mémoire.':''}</p></section>`:''}</article>
  <aside class="aside"><b>${dlLab(a)}</b>${stHTML(st)}${barHTML(st)}
  ${abonne()?`<a class="btn btn-primary" href="#nouveau-${a.id}">${S.dossiers.some(d=>d.aide===a.id&&!['déposé','accepté','refusé'].includes(d.statut))?'Reprendre mon dossier →':'Monter mon dossier →'}</a>
  <span class="muted" style="font-size:14px">Textes, budget et pièces, étape par étape.</span>
  <button class="btn btn-secondary" data-follow="${a.id}" aria-pressed="${on}">${on?'★ Dans mon calendrier':'☆ Suivre dans mon calendrier'}</button>
  ${a.url_officielle?`<a class="btn btn-secondary" href="${esc(a.url_officielle)}" target="_blank" rel="noopener">Site officiel ↗</a>`:''}`
  :`${a.url_officielle?`<a class="btn btn-primary" href="${esc(a.url_officielle)}" target="_blank" rel="noopener">Voir le site officiel ↗</a>`:''}
  <div class="soonbox"><b>Aller plus loin</b><span>Suivez cette aide et montez votre dossier : textes, budget et pièces, étape par étape. Le premier est offert.</span><a class="btn btn-secondary" href="#nouveau-${a.id}">Monter ce dossier →</a></div>`}
  <hr><div><b style="font-size:15px">Besoin d'un coup de main ?</b><br><a href="#offres" style="color:var(--prune);font-weight:600;font-size:14px;text-decoration:none">Accompagnement HopHopHop au mois →</a></div>
  <hr><span class="muted" style="font-size:13px">Vérifiée le ${esc((a.date_derniere_verification||'').split('-').reverse().join('/'))} sur la page officielle.</span></aside></div></div>${footer()}`;
}

/* ---------- Calendrier (espace connecté) ---------- */
function vCalendrier(){
  const list=S.suivies.map(id=>DB.aides.find(a=>a.id===id)).filter(Boolean);
  const dated=list.filter(a=>a.prochaine_date_limite&&days(a.prochaine_date_limite)>=0).sort((a,b)=>a.prochaine_date_limite.localeCompare(b.prochaine_date_limite)), other=list.filter(a=>!dated.includes(a));
  let html='',cur='';
  for(const a of dated){const d=parse(a.prochaine_date_limite),m=MOISL[d.getMonth()]+' '+d.getFullYear();if(m!==cur){html+=`<div class="month">${m.toUpperCase()}</div>`;cur=m;}const st=statusOf(a);
    html+=`<a class="calrow ${st.k==='bientot'?'urgent':''}" href="#aide-${a.id}"><div class="date"><b>${String(d.getDate()).padStart(2,'0')}</b><small>${MOIS[d.getMonth()]}</small></div><div style="min-width:0"><div class="org">${esc(orgName(a))}</div><div class="t">${esc(a.programme)}</div></div><div class="cd">${stHTML(st)}${barHTML(st)}</div></a>`;}
  if(other.length){html+=`<div class="month">SANS DATE FIXE</div>`+other.map(a=>{const st=statusOf(a);return `<a class="calrow" href="#aide-${a.id}"><div class="date"><b>—</b></div><div style="min-width:0"><div class="org">${esc(orgName(a))}</div><div class="t">${esc(a.programme)}</div></div><div class="cd">${stHTML(st)}</div></a>`;}).join('');}
  return `${nav('aides')}<div class="page"><main class="main wrap">${sousMenu('suivies')}
  <div class="sechead" style="margin:0"><div><span class="demo">${list.length} AIDE${list.length>1?'S':''} SUIVIE${list.length>1?'S':''}</span><h1>Mes dates limites</h1></div>${dated.length?'<button class="btn btn-primary" id="ics">Ajouter à mon agenda</button>':''}</div>
  ${dated.length?'<p class="muted" style="margin:0">Le fichier s\'ouvre dans Calendrier (Apple), Google Agenda ou Outlook, avec un rappel 7 jours avant chaque date.</p>':''}
  ${html||'<div class="empty"><p style="margin:0 0 16px">Suivez une aide avec ☆ Suivre : sa date limite apparaîtra ici.</p><a class="btn btn-primary" href="#resultats">Trouver des aides →</a></div>'}</main></div>`;
}
function bindCal(){const i=document.getElementById('ics');if(i)i.addEventListener('click',()=>{telecharger('bord-sub-dates-limites.ics',icsDates(),'text/calendar;charset=utf-8');toast('Fichier téléchargé : ouvrez-le pour ajouter les dates.');});}
function icsDates(){const t=x=>String(x||'').replace(/\\/g,'\\\\').replace(/([,;])/g,'\\$1').replace(/\r?\n/g,'\\n'),jour=d=>`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
 const plie=l=>{const o=[];while(l.length>36){o.push(l.slice(0,36));l=' '+l.slice(36);}o.push(l);return o.join('\r\n');};
 const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bord Sub//FR','CALSCALE:GREGORIAN'];
 for(const a of S.suivies.map(id=>DB.aides.find(x=>x.id===id)).filter(a=>a&&a.prochaine_date_limite&&days(a.prochaine_date_limite)>=0)){const d=parse(a.prochaine_date_limite),f=new Date(d);f.setDate(f.getDate()+1);
  L.push('BEGIN:VEVENT',`UID:${a.id}-${a.prochaine_date_limite}@bord-sub`,`DTSTAMP:${now}`,`DTSTART;VALUE=DATE:${jour(d)}`,`DTEND;VALUE=DATE:${jour(f)}`,`SUMMARY:${t('Date limite · '+orgName(a)+' · '+a.programme)}`);
  if(a.url_officielle)L.push(`URL:${a.url_officielle}`);
  L.push('BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${t('Dans 7 jours : '+a.programme)}`,'TRIGGER:-P7D','END:VALARM','END:VEVENT');}
 L.push('END:VCALENDAR');return L.map(plie).join('\r\n')+'\r\n';}

/* ---------- Compte ---------- */
function vCompte(){
  const plus=[['Accueil','Vos chiffres, vos prochaines dates et ce qui demande une action.'],['Ma structure','Vos informations et vos documents, saisis une seule fois.'],['Ma recherche','Les aides de votre territoire, celles que vous suivez et leurs dates limites.'],['Mes dossiers','Textes, budget, pièces et vérification, étape par étape.']];
  return nav('compte')+`<div class="wrap acct"><div><h1>${SUITE?'Pour continuer, inscrivez-vous.':'Votre premier dossier est offert.'}</h1><p class="muted" style="font-size:18px;margin:16px 0 0">Chercher une aide reste gratuit et sans compte. L'inscription ouvre l'espace complet pour un premier dossier, sans payer. L'abonnement sert à en monter d'autres.</p><ul>${plus.map(([t,d])=>`<li>${gimic(C.nuit,18)}<span><b>${t}</b><br><span class="muted" style="font-size:16px">${d}</span></span></li>`).join('')}</ul></div>
  <div class="acard"><h2 style="font-size:26px">Les inscriptions ouvrent bientôt</h2><p style="margin:0">Il n'est pas encore possible de créer un compte. En attendant, toutes les aides et leurs fiches sont en accès libre.</p>
  <a class="btn ${APERCU?'btn-secondary':'btn-primary'}" href="#resultats">Trouver une aide</a>
  ${APERCU?'<div class="soonbox"><b>Aperçu sur cet ordinateur</b><span>Ces boutons n\'apparaissent pas sur le site en ligne. Choisissez la vue à essayer.</span></div><button class="btn btn-primary" data-apercu="essai">Ouvrir comme inscrit</button><button class="btn btn-secondary" data-apercu="abonne">Ouvrir comme abonné</button>':''}</div></div>${footer()}`;
}
function bindCompte(){document.querySelectorAll('[data-apercu]').forEach(b=>b.addEventListener('click',()=>{S.espace=true;S.formule=b.dataset.apercu;save();const v=SUITE||'bord';SUITE='';location.hash=v;}));}
// Essai déjà utilisé : on propose l'abonnement, sans toucher au dossier commencé
function vLimite(){const d=mesDossiers()[0];
  return nav('dos')+`<div class="page"><main class="main wrap"><h1>Votre premier dossier offert est déjà utilisé.</h1><p class="muted" style="margin:0;font-size:18px;max-width:40em">« ${esc(d.titre)} » reste à vous : vous pouvez le finir, l'exporter et le déposer. Pour monter d'autres dossiers, il faut un abonnement.</p>
  <div class="acts2" style="justify-content:flex-start"><a class="btn btn-primary" href="#dossier-${d.id}-${d.cadre?'redaction':'demarrage'}">Reprendre mon dossier</a><a class="btn btn-secondary" href="#offres">Voir les offres</a></div>
  <div class="soonbox" style="max-width:520px"><b>Les abonnements ouvrent bientôt</b><span>Pour l'aperçu, vous pouvez passer en vue abonné.</span><button class="btn btn-secondary" id="passer">Voir comme abonné</button></div></main></div>`;}
function bindLimite(){document.getElementById('passer').addEventListener('click',()=>{S.formule='abonne';save();render();});}

/* ---------- Ma structure ---------- */
// Tout reste dans le navigateur : les champs dans le stockage local (S.structure), les fichiers dans IndexedDB.
S.structure=Object.assign({f:{},docs:{},res:[]},S.structure||{});
const STR=()=>S.structure, SF=()=>S.structure.f;
const FORMES=['Association loi 1901','SARL','SAS','SCOP','SCIC','EI / micro-entreprise','Autre'];
const LICS=[['1','Catégorie 1','exploitant de lieu'],['2','Catégorie 2','producteur, entrepreneur de tournées'],['3','Catégorie 3','diffuseur']];
const SECTIONS_STR=[
 {id:'identite',t:'Identité',f:[['nom','Nom de la structure'],['sigle','Sigle'],['forme','Forme juridique','select',FORMES],['creation','Date de création','date'],['objet','Objet (tel qu\'écrit dans les statuts)','textarea']]},
 {id:'numeros',t:'Numéros',f:[['siret','SIRET','text','14 chiffres'],['ape','Code APE / NAF','text','Ex. 9001Z'],['rna','N° RNA','text','W + 9 chiffres',f=>f.forme==='Association loi 1901'],['tva','N° de TVA intracommunautaire','text','FR…'],['tva_non','Non assujettie à la TVA','check']]},
 {id:'licences',t:'Licences d\'entrepreneur de spectacles',lic:true,f:LICS.flatMap(([n,l])=>[['lic'+n+'_num',l+' · numéro','text','PLATESV-…'],['lic'+n+'_date',l+' · valable jusqu\'au','date']])},
 {id:'engagements',t:'Engagements',f:[['cer','Contrat d\'engagement républicain souscrit (associations)','check',null,f=>f.forme==='Association loi 1901'],['vhss','Prévention des VHSS : formation suivie, référent·e, procédure de signalement','textarea'],['vhss_decl','N° de déclaration ou attestation VHSS (si le financeur le demande)']]},
 {id:'coord',t:'Coordonnées',f:[['adresse','Adresse'],['cp','Code postal'],['ville','Ville'],['dep','Département','dep'],['tel','Téléphone','tel'],['email','E-mail','email'],['site','Site internet','url']]},
 {id:'repr',t:'Représentant légal et contact dossier',f:[['rep_nom','Représentant légal · nom'],['rep_fonction','Représentant légal · fonction','text','Ex. président·e, gérant·e'],['contact_nom','Contact dossier · nom'],['contact_email','Contact dossier · e-mail','email'],['contact_tel','Contact dossier · téléphone','tel']]},
 {id:'activite',t:'Activité',f:[['esthetiques','Esthétiques, disciplines','text','Ex. jazz, chanson, théâtre musical'],['salaries','Salariés permanents','number'],['intermittents','Intermittents employés par an','number'],['budget','Budget annuel (€)','number'],['convention','Convention collective','text','Ex. CCNEAC, CCNSVP'],['assurance','Assurance responsabilité civile','text','Assureur et n° de contrat']]},
 {id:'projet_art',t:'Projet artistique',f:[['presentation','Présentation de la structure','textarea'],['projet','Projet artistique','textarea'],['territoire','Territoire','textarea']]}
];
const DOCS=[
 ['statuts','Statuts',/statut/i],
 ['sirene','Avis de situation SIRENE ou Kbis',/sirene|kbis|insee|avis de situation/i],
 ['rib','RIB',/\brib\b|identité bancaire/i],
 ['urssaf','Attestation URSSAF',/urssaf|vigilance/i],
 ['fiscale','Attestation de régularité fiscale',/fiscal/i],
 ['licences','Licences d\'entrepreneur de spectacles',/licence/i],
 ['rapport','Rapport d\'activité',/rapport d.activit|bilan d.activit/i],
 ['comptes','Derniers comptes approuvés',/comptes|bilan (comptable|financier)|compte de résultat/i],
 ['budget','Budget prévisionnel',/budget/i],
 ['bureau','Liste des membres du bureau',/bureau|conseil d.administration/i],
 ['dossier_art','Dossier artistique',/dossier artistique|press ?book|epk/i],
 ['presse','Revue de presse',/presse/i]
];
const ACCEPT_DOC='.pdf,.png,.jpg,.jpeg,.webp,.heic,.doc,.docx,.odt';
const fieldsOf=sec=>sec.f.filter(x=>!x[4]||x[4](SF()));
const filled=(k)=>{const f=SF();if(k==='tva'||k==='tva_non')return !!(f.tva||f.tva_non);if(k==='dep')return !!(f.dep||S.dep);return f[k]!=null&&String(f[k]).trim()!=='';};
const countSec=sec=>{const fs=fieldsOf(sec).filter(x=>x[0]!=='tva_non');return [fs.filter(x=>filled(x[0])).length,fs.length];};
function licAlerts(){const f=SF(),out=[];for(const [n,l] of LICS){const dt=f['lic'+n+'_date'];if(!dt)continue;const j=days(dt);if(j<0)out.push({n,l,j,txt:`${l} : licence expirée depuis le ${fmtDate(dt).toLowerCase()}.`,niv:'ko'});else if(j<=90)out.push({n,l,j,txt:`${l} : licence à renouveler, elle expire dans ${j} jour${j>1?'s':''}.`,niv:'warn'});}return out;}
const docFor=label=>{const m=DOCS.find(([,,re])=>re.test(label));return m&&STR().docs[m[0]]?{key:m[0],...STR().docs[m[0]]}:null;};
const kb=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' Mo':Math.max(1,Math.round(n/1024))+' Ko';
const frDate=iso=>iso?iso.slice(0,10).split('-').reverse().join('/'):'';

/* Fichiers : IndexedDB */
const IDB={p:null,open(){return this.p||(this.p=new Promise((res,rej)=>{const r=indexedDB.open('bordsub',1);r.onupgradeneeded=()=>r.result.createObjectStore('fichiers',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}));},
 async run(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('fichiers',mode),q=fn(t.objectStore('fichiers'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);});},
 put(o){return this.run('readwrite',s=>s.put(o));},del(id){return this.run('readwrite',s=>s.delete(id));},get(id){return this.run('readonly',s=>s.get(id));},all(){return this.run('readonly',s=>s.getAll());}};
const RES_TXT={};// texte extrait des ressources, chargé en mémoire au démarrage
async function chargerTextes(){try{(await IDB.all()).forEach(o=>{if(o.kind==='ia'&&o.texte)RES_TXT[o.id]=o.texte;});}catch(e){console.warn('IndexedDB indisponible',e);}}
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* Lecture du texte des documents (dans le navigateur) */
const LIBS={pdf:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',pdfw:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',mammoth:'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js'};
const loadLib=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Bibliothèque non chargée : '+src));document.head.appendChild(s);});
const MAXT=50000;
async function extraireTexte(file){const n=file.name.toLowerCase();let t=null;
 try{
  if(/\.(txt|md|csv|rtf|html?|json)$/.test(n)||(file.type||'').startsWith('text/'))t=await file.text();
  else if(n.endsWith('.pdf')){if(!window.pdfjsLib)await loadLib(LIBS.pdf);pdfjsLib.GlobalWorkerOptions.workerSrc=LIBS.pdfw;const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;t='';for(let i=1;i<=pdf.numPages&&t.length<MAXT;i++){const c=await (await pdf.getPage(i)).getTextContent();t+=c.items.map(x=>x.str).join(' ')+'\n';}}
  else if(n.endsWith('.docx')){if(!window.mammoth)await loadLib(LIBS.mammoth);t=(await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value;}
 }catch(e){console.warn('Texte non lu',file.name,e);t=null;}
 if(t==null)return null;t=t.replace(/[ \t ]+/g,' ').replace(/\n\s*\n+/g,'\n\n').trim();return t?t.slice(0,MAXT):null;}

/* Contexte pour Paratge et Radar */
function contexteStructure(max=12000){const f=SF(),lines=[];const dep=depObj(f.dep||S.dep||'34');
 for(const sec of SECTIONS_STR){const vals=fieldsOf(sec).filter(x=>x[0]!=='tva_non'&&filled(x[0])&&x[0]!=='dep').map(([k,l])=>`${l} : ${String(f[k]).trim()}`);if(sec.id==='numeros'&&f.tva_non)vals.push('TVA : non assujettie');if(sec.id==='coord'&&dep)vals.push(`Département : ${dep.nom} (${dep.code}), région ${dep.region}`);if(vals.length)lines.push(`## ${sec.t}\n`+vals.join('\n'));}
 const docs=DOCS.filter(([k])=>STR().docs[k]).map(([,l])=>l);if(docs.length)lines.push('## Pièces administratives disponibles\n'+docs.join(', '));
 let out=lines.join('\n\n');const res=STR().res;
 if(res.length){out+='\n\n## Documents de référence déposés';const per=Math.max(800,Math.floor((max-out.length)/res.length));
  for(const r of res){const t=RES_TXT[r.id];out+=`\n\n### « ${r.name} »${r.usage?' · sert à : '+r.usage:''}\n`+(t?(t.length>per?t.slice(0,per)+' […]':t):'(texte non lu, seulement le nom du fichier)');}}
 return out.length>max?out.slice(0,max)+' […]':out;}
function paratgePrompt(d,s){const a=DB.aides.find(x=>x.id===d.aide)||{},r=d.rep[s.id]||{};
 return `Tu es Paratge, assistant de rédaction de dossiers de subvention pour le spectacle vivant et la musique.
Règles : tu n'inventes rien. Chaque information manquante reste marquée [À COMPLÉTER : …]. Phrases simples, faits vérifiables.

# La structure
${contexteStructure()}

# L'aide
${orgName(a)} · ${a.programme||''}
${a.description||''}

# Section à rédiger : ${s.titre}
${s.aide}
Réponses du porteur :
${s.qs.map(([k,q])=>`- ${q} : ${r[k]||'[pas de réponse]'}`).join('\n')}`;}
function relecturePrompt(d){const a=DB.aides.find(x=>x.id===d.aide)||{},bt=budgetTotals(d);
 return `Tu es Radar, relecteur de dossiers de subvention. Tu signales, tu ne modifies rien.

# La structure
${contexteStructure(8000)}

# L'aide
${orgName(a)} · ${a.programme||''} · plafond : ${a.montant_max_eur||'non précisé'}

# Le dossier
${grille(d).map(s=>`## ${s.titre}\n${(d.txt[s.id]||{}).t||'[vide]'}`).join('\n\n')}

# Budget (calculé par l'appli)
Charges ${eur(bt.ch)} · Produits ${eur(bt.pr)} · Aide demandée ${eur(bt.aide)}`;}
window.paratgePrompt=paratgePrompt;window.relecturePrompt=relecturePrompt;window.contexteStructure=contexteStructure;
const nbInfos=()=>SECTIONS_STR.reduce((n,s)=>n+countSec(s)[0],0);
const savoirHTML=()=>{const n=nbInfos(),d=Object.keys(STR().docs).length,r=STR().res.length;return `<p class="muted" style="margin:0;font-size:14px">${n||d||r?`Je connais votre structure : ${n} information${n>1?'s':''}, ${d} pièce${d>1?'s':''}, ${r} document${r>1?'s':''} de référence.`:'Je ne connais pas encore votre structure.'} <a href="#structure" style="color:var(--prune);font-weight:600">Ma structure →</a></p>`;};

/* Vue */
let OPEN=new Set(['identite']);
function fieldHTML([k,l,type,ph]){const v=SF()[k]??'';const id='sf-'+k,wide=type==='textarea'?' wide':'';
 if(type==='select')return `<label class="sfield" for="${id}">${esc(l)}<select id="${id}" data-sf="${k}"><option value="">Choisir…</option>${ph.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
 if(type==='dep'){const cur=v||S.dep||'';return `<label class="sfield" for="${id}">${esc(l)}<select id="${id}" data-sf="${k}"><option value="">Choisir…</option>${DB.departements.map(x=>`<option value="${x.code}" ${x.code===cur?'selected':''}>${x.code} · ${esc(x.nom)}</option>`).join('')}</select><small class="muted">Sert aussi à trouver vos aides.</small></label>`;}
 if(type==='check')return `<label class="sfield check"><input type="checkbox" data-sf="${k}" ${v?'checked':''}>${esc(l)}</label>`;
 if(type==='textarea')return `<label class="sfield${wide}" for="${id}">${esc(l)}<textarea id="${id}" data-sf="${k}" rows="4">${esc(v)}</textarea></label>`;
 return `<label class="sfield" for="${id}">${esc(l)}<input id="${id}" data-sf="${k}" type="${type||'text'}" ${type==='number'?'min="0" inputmode="numeric"':''} value="${esc(v)}" ${ph?`placeholder="${esc(ph)}"`:''}></label>`;}
function secHTML(sec){const [a,b]=countSec(sec),al=sec.lic?licAlerts():[];
 const body=sec.lic?LICS.map(([n,l,desc])=>{const x=al.find(z=>z.n===n);return `<div class="licrow"><b>${l} <span class="muted" style="font-weight:400">· ${desc}</span></b>${x?`<span class="licalert ${x.niv}">${x.niv==='ko'?'Expirée':'Expire dans '+x.j+' j'}</span>`:''}<div class="sgrid">${fieldHTML(['lic'+n+'_num','Numéro','text','PLATESV-…'])}${fieldHTML(['lic'+n+'_date','Valable jusqu\'au','date'])}</div></div>`;}).join('')+'<p class="muted" style="margin:0;font-size:14px">Remplissez seulement les catégories que vous détenez.</p>':`<div class="sgrid">${fieldsOf(sec).map(fieldHTML).join('')}</div>`;
 return `<details class="sbloc" data-sec="${sec.id}" ${OPEN.has(sec.id)?'open':''}><summary><span class="t">${esc(sec.t)}</span>${al.length?`<span class="licalert ${al.some(x=>x.niv==='ko')?'ko':'warn'}">${al.length} alerte${al.length>1?'s':''}</span>`:''}<span class="cpt" data-cpt="${sec.id}">${a} champ${a>1?'s':''} sur ${b}</span><span class="bar"><i style="width:${b?Math.round(100*a/b):0}%"></i></span></summary><div class="sbody">${body}</div></details>`;}
function vStructure(){const f=SF(),tot=SECTIONS_STR.reduce((s,x)=>{const [a,b]=countSec(x);return [s[0]+a,s[1]+b];},[0,0]),al=licAlerts(),docs=STR().docs,res=STR().res;
 return `${nav('str')}<div class="page"><main class="main wrap">
 <div class="sechead" style="margin:0"><div><span class="demo" id="sttot">MA STRUCTURE · ${tot[0]} CHAMPS SUR ${tot[1]}</span><h1>${esc(f.nom||'Ma structure')}</h1></div></div>
 <div class="localnote"><b>Vos informations et fichiers restent sur cet ordinateur pour l'instant.</b> Aucune donnée n'est envoyée ailleurs, sauf à l'IA que vous connectez vous-même (rubrique « Mon IA »), au moment où vous lui demandez une rédaction, une analyse ou une relecture.</div>
 <div class="sblocs">${iaHTML()}</div>
 ${al.map(x=>`<div class="verdict ${x.niv==='ko'?'ko':'warn'}">${esc(x.txt)}</div>`).join('')}
 <h2 class="sth">Informations légales et administratives</h2>
 <div class="sblocs">${SECTIONS_STR.map(secHTML).join('')}</div>
 <h2 class="sth">Documents administratifs</h2><p class="muted" style="margin:0">Déposez-les une fois : ils se cochent tout seuls dans l'onglet Pièces de vos dossiers. PDF, image ou Word.</p>
 <div class="plist">${DOCS.map(([k,l])=>{const d=docs[k];return `<div class="prow"><div style="min-width:0"><b>${esc(l)}</b><div class="muted" style="font-size:14px;overflow-wrap:anywhere">${d?`<a href="#" data-open="${d.id}">${esc(d.name)}</a> · déposé le ${frDate(d.date)}`:'Pas encore déposé.'}</div></div><span class="st ${d?'ouverte':'fermee'}">${d?ICON.ouverte+'Déposé':ICON.fermee+'Manquant'}</span><span class="pacts"><label class="btn btn-secondary">${d?'Remplacer':'Déposer'}<input type="file" hidden accept="${ACCEPT_DOC}" data-doc="${k}"></label>${d?`<button class="btn btn-secondary" data-deldoc="${k}">Supprimer</button>`:''}</span></div>`;}).join('')}</div>
 <h2 class="sth">Ressources pour l'IA</h2><p class="muted" style="margin:0">Anciens dossiers, bilans, dossier de presse, notes… Paratge et Radar lisent leur texte pour mieux vous connaître. Le texte est lu pour les PDF, les fichiers Word (.docx) et les fichiers texte.</p>
 <label class="drop" id="drop"><input type="file" multiple hidden id="resin"><b>Ajouter des documents</b><span class="muted">Cliquez ou glissez vos fichiers ici.</span></label>
 <div id="resmsg" class="muted" hidden></div>
 <div class="plist">${res.map(r=>`<div class="resrow"><div style="min-width:0;display:flex;flex-direction:column;gap:8px"><div><b style="overflow-wrap:anywhere"><a href="#" data-open="${r.id}">${esc(r.name)}</a></b><div class="muted" style="font-size:14px">${kb(r.size)} · ajouté le ${frDate(r.date)} · ${r.nbcar?`texte lu : ${r.nbcar.toLocaleString('fr-FR')} caractères`:'texte non lu, seul le nom est utilisé'}</div></div><label class="sfield">À quoi sert ce document ?<input data-usage="${r.id}" value="${esc(r.usage||'')}" placeholder="Ex. dossier DRAC 2025 accepté, à reprendre"></label></div><button class="btn btn-secondary" data-delres="${r.id}">Supprimer</button></div>`).join('')}</div>
 </main></div>`;}
async function deposer(file,kind,key){const id=newId(),date=new Date().toISOString();const texte=kind==='ia'?await extraireTexte(file):null;
 await IDB.put({id,kind,key:key||null,name:file.name,type:file.type,size:file.size,date,blob:file,texte});
 if(kind==='doc'){const old=STR().docs[key];if(old)await IDB.del(old.id).catch(()=>{});STR().docs[key]={id,name:file.name,date,size:file.size};}
 else{if(texte)RES_TXT[id]=texte;STR().res.push({id,name:file.name,date,size:file.size,usage:'',nbcar:texte?texte.length:0});}
 save();}
function bindStructure(){
 bindIA();
 document.querySelectorAll('details.sbloc').forEach(d=>d.addEventListener('toggle',()=>{d.open?OPEN.add(d.dataset.sec):OPEN.delete(d.dataset.sec);}));
 const maj=()=>{let A=0,B=0;for(const sec of SECTIONS_STR){const [a,b]=countSec(sec);A+=a;B+=b;const c=document.querySelector(`[data-cpt="${sec.id}"]`);if(c){c.textContent=`${a} champ${a>1?'s':''} sur ${b}`;c.nextElementSibling.firstElementChild.style.width=(b?Math.round(100*a/b):0)+'%';}}const t=document.getElementById('sttot');if(t)t.textContent=`MA STRUCTURE · ${A} CHAMPS SUR ${B}`;};
 document.querySelectorAll('[data-sf]').forEach(i=>{const k=i.dataset.sf;
  i.addEventListener('input',()=>{SF()[k]=i.type==='checkbox'?i.checked:i.value;save();maj();});
  i.addEventListener('change',()=>{SF()[k]=i.type==='checkbox'?i.checked:i.value;if(k==='dep'&&i.value)S.dep=i.value;save();if(['forme','dep','nom','tva_non'].includes(k)||k.endsWith('_date'))render(true);});});
 document.querySelectorAll('[data-doc]').forEach(i=>i.addEventListener('change',async()=>{const f=i.files[0];if(!f)return;try{await deposer(f,'doc',i.dataset.doc);}catch(e){alert('Le fichier n\'a pas pu être enregistré sur cet ordinateur.');console.error(e);}render(true);}));
 document.querySelectorAll('[data-deldoc]').forEach(b=>b.addEventListener('click',async()=>{const k=b.dataset.deldoc,d=STR().docs[k];if(!d||!confirm(`Supprimer « ${d.name} » ?`))return;await IDB.del(d.id).catch(()=>{});delete STR().docs[k];save();render(true);}));
 document.querySelectorAll('[data-open]').forEach(a=>a.addEventListener('click',async e=>{e.preventDefault();const o=await IDB.get(a.dataset.open).catch(()=>null);if(!o||!o.blob){alert('Fichier introuvable sur cet ordinateur.');return;}const u=URL.createObjectURL(o.blob);window.open(u,'_blank');setTimeout(()=>URL.revokeObjectURL(u),60000);}));
 const ajouter=async files=>{if(!files.length)return;const m=document.getElementById('resmsg');m.hidden=false;m.textContent=`Lecture de ${files.length} fichier${files.length>1?'s':''}…`;for(const f of files){try{await deposer(f,'ia');}catch(e){console.error(e);alert(`« ${f.name} » n'a pas pu être enregistré.`);}}render(true);};
 const ri=document.getElementById('resin');if(ri)ri.addEventListener('change',()=>ajouter([...ri.files]));
 const dz=document.getElementById('drop');if(dz){dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over');});dz.addEventListener('dragleave',()=>dz.classList.remove('over'));dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');ajouter([...e.dataTransfer.files]);});}
 document.querySelectorAll('[data-usage]').forEach(i=>i.addEventListener('input',()=>{const r=STR().res.find(x=>x.id===i.dataset.usage);if(r){r.usage=i.value;save();}}));
 document.querySelectorAll('[data-delres]').forEach(b=>b.addEventListener('click',async()=>{const id=b.dataset.delres,r=STR().res.find(x=>x.id===id);if(!r||!confirm(`Supprimer « ${r.name} » ?`))return;await IDB.del(id).catch(()=>{});delete RES_TXT[id];STR().res=STR().res.filter(x=>x.id!==id);save();render(true);}));
}

const pieceOk=(d,p)=>d.pieces[p.l]==="ok"||!!docFor(p.l)||(/vhss/i.test(p.l)&&!!(SF().vhss_decl||"").trim())||(/engagement républicain/i.test(p.l)&&!!SF().cer);
// Réponses de Paratge préremplies depuis Ma structure (vos propres réponses restent prioritaires)
function prefill(){const f=SF(),o={};if(f.nom)o.nom=f.nom;if(f.creation)o.annee=f.creation.slice(0,4);if(f.objet||f.presentation)o.activite=f.presentation||f.objet;return o;}

/* ---------- Dossiers : modèle (méthode dossiers-culture) ---------- */
// Garde-fous : rien d'inventé ([À COMPLÉTER : …]), budget quantité × prix équilibré au centime, Radar en règles fixes.
const eur=n=>new Intl.NumberFormat('fr-FR',{minimumFractionDigits:Number.isInteger(Math.round(n*100)/100)?0:2,maximumFractionDigits:2}).format(n).replace(/ /g,' ')+' €';
const cents=n=>Math.round((Number(String(n??'').replace(/\s/g,'').replace(',','.'))||0)*100);
const MK=l=>`[À COMPLÉTER : ${l}]`;
const pct=(a,b)=>b?Math.round(100*a/b):0;

/* Cadrage */
const TYPES_D=[['aide','Demande d\'aide pour un projet'],['activite','Projet d\'activité ou fonctionnement'],['bilan','Bilan ou compte rendu']];
const PROJ_D=[['creation','Création'],['tournee','Tournée'],['festival','Festival'],['residence','Résidence'],['enregistrement','Enregistrement'],['action','Action culturelle'],['outil','Outil ou service']];
const lab=(L,k)=>(L.find(x=>x[0]===k)||[,''])[1];
function devinerProjet(a){const t=`${a.type_projet||''} ${a.programme||''}`;return /phonograph|enregistr|disque|album/i.test(t)?'enregistrement':/festival/i.test(t)?'festival':/résidence/i.test(t)?'residence':/tournée|diffusion|export/i.test(t)?'tournee':/éducation|action culturelle|médiation/i.test(t)?'action':'creation';}

/* Les 8 questions qui comptent le plus (leurs réponses alimentent toutes les sections) */
const Q8=[['dates','Quelles dates et quels lieux sont confirmés, lesquels sont en option ?'],['equipe','Qui compose l\'équipe, avec quel statut et quelle rémunération (cachet, service, forfait) ?'],['partenaires','Quels partenaires sont acquis par écrit, lesquels sont seulement sollicités ?'],['chiffres','D\'où viennent les chiffres du budget (devis, réalisé de l\'an dernier, estimation) ?'],['nature','Qu\'est-ce qui est fourni sans être payé (bénévoles, prêts, mises à disposition), et combien ça vaudrait ?'],['publics','Quelles actions vers les publics, avec qui, pour combien de personnes ?'],['transversaux','Qu\'est-ce qui est déjà fait sur l\'écologie, l\'égalité, la prévention des VHSS, l\'accessibilité ?'],['sans','Qu\'est-ce que l\'aide permet que le projet ne pourrait pas faire sans elle ?']];

/* Familles de financeurs */
const TRANSV={ecologie:['Écologie',/écolog|carbone|déchet|mobilit|transition|\btri\b|réemploi|circuits? courts?/i],egalite:['Égalité femmes-hommes',/égalit|parit|femmes/i],vhss:['Prévention des VHSS',/vhss|harcèlement|violences? sexis|violences et harc/i],droits:['Droits culturels',/droits culturels|habitants|particip/i],accessibilite:['Accessibilité',/accessib|pmr|handicap|\blsf\b|falc|tarif réduit|gratuit/i],eac:['Éducation artistique et culturelle',/\beac\b|éducation artistique|scolaire|élèves|collège|école|lycée/i]};
const FAM={
 drac:{nom:'DRAC',pub:1,ordre:['resume','porteur','projet','intention','programmation','equipe','moyens','publics','ancrage','transversaux','calendrier','indicateurs','demande'],transv:['ecologie','egalite','vhss','droits','eac'],accent:{porteur:'Le parcours de l\'équipe et sa professionnalisation.',intention:'L\'exigence et la singularité artistique, lisibles par un conseiller qui n\'a pas vu le travail.',equipe:'L\'emploi artistique : nombre de contrats, rémunération aux minima.',programmation:'La diffusion et le rayonnement régional.'}},
 region:{nom:'Région',pub:1,ordre:['resume','porteur','projet','ancrage','publics','equipe','moyens','programmation','intention','transversaux','calendrier','indicateurs','demande'],transv:['ecologie','accessibilite','egalite','vhss'],accent:{ancrage:'Le maillage du territoire (rural, quartiers), l\'emploi local et les retombées économiques chiffrées, avec la méthode de calcul.',equipe:'Les artistes et l\'équipe implantés en région.',moyens:'Les prestataires locaux et les dépenses engagées sur le territoire.'}},
 cnm:{nom:'CNM',pub:1,ordre:['resume','porteur','projet','programmation','equipe','moyens','ancrage','transversaux','calendrier','indicateurs','demande'],transv:['vhss','egalite','ecologie'],accent:{programmation:'Des faits : dates, lieux, jauges, contrats, recettes, plan de diffusion.',equipe:'Les cachets et contrats des artistes, leur développement de carrière.',moyens:'L\'économie du projet : recettes attendues, dépenses éligibles au règlement général des aides.',transversaux:'La prévention des VHSS est une condition des aides du CNM.'}},
 sc:{nom:'Société civile',pub:0,ordre:['resume','porteur','projet','intention','programmation','equipe','moyens','calendrier','demande'],transv:[],accent:{equipe:'L\'emploi et la rémunération des artistes qu\'elle représente, leur statut.',programmation:'Le nombre de dates ou de représentations (souvent un minimum exigé).',demande:'La partie du budget ciblée par l\'aide (cachets, création, promotion), pas la production générale.'}},
 collectivite:{nom:'Département ou commune',pub:1,ordre:['resume','porteur','projet','publics','ancrage','programmation','equipe','moyens','transversaux','calendrier','demande'],transv:['accessibilite','eac','droits'],accent:{publics:'Le bénéfice direct pour les habitants : publics locaux, scolaires, jeunes.',ancrage:'Les partenariats avec les acteurs du territoire.'}},
 mecenat:{nom:'Mécénat ou fondation',pub:0,court:1,ordre:['resume','projet','publics','ancrage','porteur','equipe','calendrier','demande'],transv:[],accent:{projet:'Le sens du projet et son adéquation avec les valeurs du mécène.',demande:'Les contreparties et la visibilité proposées (sans promettre de reçu fiscal non vérifié).'}},
 defaut:{nom:'Générique',pub:0,ordre:['resume','porteur','projet','intention','programmation','equipe','moyens','publics','ancrage','transversaux','calendrier','indicateurs','demande'],transv:[],accent:{}}
};
function famille(a){const o=(a.organisme||'')+' '+(a.programme||'');if(/^DRAC/.test(a.organisme||''))return 'drac';if(/^Région/.test(a.organisme||''))return 'region';if(/^CNM/.test(a.organisme||''))return 'cnm';if(/adami|spedidam|sacem|sacd|scpp|sppf/i.test(o))return 'sc';if(/départ|commune|ville|métropole|agglo|intercommun/i.test(o))return 'collectivite';if(/fondation|mécénat|mecenat/i.test(o))return 'mecenat';return 'defaut';}
const famOf=d=>FAM[famille(DB.aides.find(x=>x.id===d.aide)||{})];

/* Base commune des sections (structure du dossier maître) */
const SECS={
 resume:{titre:'Résumé',min:400,oblig:1,aide:'5 à 8 lignes : quoi, qui, où, quand, pour qui, combien, ce que l\'aide permet. C\'est souvent la seule partie lue en entier.',crit:'Comprendre le projet en trente secondes.',qs:[['quoi','Le projet en une phrase : que verra ou entendra le public ?'],['dates','Où et quand ?'],['publics','Pour qui, et pour combien de personnes ?'],['sans','Ce que l\'aide permet']],
  tpl:(r,d,b)=>`${r.quoi||MK('le projet en une phrase')} Il se déroule ${r.dates||MK('lieux et dates')} et s'adresse à ${r.publics||MK('publics et nombre de personnes')}.\n\nNous sollicitons ${b.aide?eur(b.aide):MK('montant demandé')} sur un budget total de ${b.ch?eur(b.ch):MK('budget total')}. Ce soutien permettra ${r.sans||MK('ce que l\'aide permet')}.`},
 porteur:{titre:'Le porteur',min:500,aide:'Statut, date de création, licence, parcours en quelques chiffres. Deux ou trois paragraphes, pas un historique.',crit:'Une structure solide et légitime pour porter ce projet.',qs:[['nom','Nom de la structure'],['statut','Statut, année de création, licence'],['parcours','Parcours en chiffres : dates jouées, éditions, publics, budget de l\'an dernier']],
  tpl:r=>`${r.nom||MK('nom de la structure')} est ${r.statut||MK('statut, année de création, licence')}.\n\nSon parcours se mesure en quelques chiffres : ${r.parcours||MK('dates jouées, éditions, publics, budget de l\'an dernier')}.`},
 projet:{titre:'Le projet',min:800,oblig:1,aide:'Contexte et genèse, besoin auquel il répond, objectifs.',crit:'Pourquoi ce projet, pourquoi maintenant, pourquoi vous.',qs:[['genese','Pourquoi ce projet, pourquoi maintenant, pourquoi vous ?'],['besoin','À quel besoin répond-il ? Un constat chiffré si possible.'],['objectifs','Objectifs mesurables et datés']],
  tpl:r=>`${r.genese||MK('genèse : pourquoi ce projet, pourquoi maintenant')}\n\nCe projet répond à un besoin identifié : ${r.besoin||MK('constat chiffré et sourcé')}. Pour y répondre, nous nous fixons les objectifs suivants : ${r.objectifs||MK('objectifs mesurables et datés')}.`},
 intention:{titre:'Note d\'intention artistique',min:600,aide:'Le propos, la forme, l\'esthétique. Seul endroit où une écriture plus sensible est bienvenue, et compréhensible par un non-spécialiste.',crit:'Une démarche artistique lisible.',qs:[['propos','Le propos : de quoi parle le projet ?'],['forme','La forme : durée, nombre d\'interprètes, dispositif'],['esthetique','L\'esthétique, les références, les choix concrets']],
  tpl:r=>`${r.propos||MK('le propos')}\n\nLa forme : ${r.forme||MK('durée, nombre d\'interprètes, dispositif')}. ${r.esthetique||MK('esthétique et choix concrets')}`},
 programmation:{titre:'Programmation ou déroulé',min:300,aide:'Les dates, les lieux, le contenu, le format. Ce qui est confirmé et ce qui est en option.',crit:'Un projet daté et situé.',qs:[['dates','Dates et lieux, confirmés ou en option'],['contenu','Contenu et format de chaque date']],
  tpl:r=>`Calendrier des dates : ${r.dates||MK('dates et lieux, confirmés ou en option')}.\n\n${r.contenu||MK('contenu et format de chaque date')}`},
 equipe:{titre:'Équipe',min:400,oblig:1,aide:'Qui fait quoi, avec quel statut (salarié, intermittent, prestataire, bénévole).',crit:'Les bonnes personnes, rémunérées correctement.',qs:[['equipe','Qui fait quoi, avec quel statut et quelle rémunération ?']],
  tpl:r=>`Le projet réunit ${r.equipe||MK('qui fait quoi, statut et rémunération')}.`},
 moyens:{titre:'Moyens humains, techniques et financiers',min:500,oblig:1,aide:'De quoi permettre à l\'instructeur de répondre « oui, ils ont de quoi le faire ».',crit:'La faisabilité.',qs:[['humains','Moyens humains : personnes, temps consacré, bénévoles'],['techniques','Moyens techniques : lieux, jauge, matériel, prestataires'],['chiffres','D\'où viennent les chiffres du budget ?'],['nature','Ce qui est fourni sans être payé, et sa valeur']],
  tpl:r=>`Moyens humains : ${r.humains||MK('personnes, temps consacré, bénévoles')}.\n\nMoyens techniques : ${r.techniques||MK('lieux, jauge, matériel, prestataires')}.\n\nLe budget s'appuie sur ${r.chiffres||MK('devis, réalisé de l\'an dernier ou estimation')}. Au-delà du numéraire, le projet mobilise ${r.nature||MK('contributions en nature et leur valeur')}.`},
 publics:{titre:'Publics et actions culturelles',min:400,aide:'À qui s\'adresse le projet, tarifs, médiation, accessibilité.',crit:'Des publics nommés et des actions concrètes.',qs:[['publics','Actions vers les publics : avec qui, pour combien de personnes ?'],['tarifs','Tarifs et accessibilité']],
  tpl:r=>`${r.publics||MK('actions vers les publics, partenaires, nombre de personnes')}\n\nTarifs et accessibilité : ${r.tarifs||MK('tarifs et dispositifs d\'accessibilité')}.`},
 ancrage:{titre:'Ancrage territorial et partenaires',min:400,oblig:1,aide:'Chaque partenaire avec son statut (confirmé, sollicité, en discussion) et son apport précis.',crit:'Un projet soutenu et inscrit dans son territoire.',qs:[['partenaires','Partenaires : acquis par écrit, sollicités, en discussion'],['territoire','Communes, lieux, acteurs locaux']],
  tpl:r=>`Partenaires : ${r.partenaires||MK('partenaires, statut et apport')}.\n\nSur le territoire, le projet s'appuie sur ${r.territoire||MK('communes, lieux, acteurs locaux')}.`},
 transversaux:{titre:'Critères transversaux',min:400,aide:'Pour chaque critère : ce qui est fait, ce qui est mesuré, ce qui est prévu, avec une date.',crit:'Écologie, égalité, prévention des VHSS, droits culturels, accessibilité, éducation artistique.',qs:[['transversaux','Ce qui est déjà fait (écologie, égalité, VHSS, accessibilité…)'],['prevu','Ce qui est prévu, avec une date']],
  tpl:r=>`Ce qui est déjà fait : ${r.transversaux||MK('actions déjà menées, avec chiffres')}.\n\nCe qui est prévu : ${r.prevu||MK('engagements datés')}.`},
 calendrier:{titre:'Calendrier jusqu\'au bilan',min:300,oblig:1,aide:'De la préparation au bilan et à la remise des justificatifs.',crit:'Un calendrier réaliste et complet.',qs:[['etapes','Étapes datées, de la préparation au bilan']],
  tpl:r=>`Calendrier : ${r.etapes||MK('étapes datées jusqu\'au bilan')}.`},
 indicateurs:{titre:'Indicateurs et suivi',min:300,aide:'Ce qui sera mesuré : valeur de départ, cible, mode de collecte.',crit:'Une structure qui sait où elle en est.',qs:[['indic','Indicateurs : départ, cible, mode de collecte']],
  tpl:r=>`Nous suivrons les indicateurs suivants : ${r.indic||MK('indicateur, valeur de départ, cible, mode de collecte')}.`},
 demande:{titre:'Ce que nous demandons',min:300,oblig:1,aide:'Relier l\'aide aux actions qu\'elle finance. « Sans ce soutien… »',crit:'Un montant justifié et relié aux actions.',qs:[['usage','Ce que l\'aide finance précisément'],['sans','Ce qui ne se ferait pas sans elle']],
  tpl:(r,d,b)=>`Nous sollicitons ${b.aide?eur(b.aide):MK('montant demandé')}, soit ${b.ch?pct(b.aide,b.ch)+' %':MK('part')} du budget. Cette aide financera ${r.usage||MK('ce que l\'aide finance')}. Sans ce soutien, ${r.sans||MK('ce qui ne se ferait pas')}.`}
};
// Phrases : une réponse déjà rédigée (phrase complète) est reprise telle quelle ; sinon elle est insérée dans la phrase type.
const phr=v=>v&&/^[A-ZÀ-ÝÉÈ«"]/.test(v.trim())&&/[.!?»"]$/.test(v.trim());
const P=(intro,v,mk,fin='.')=>v?(phr(v)?v.trim():intro+v.trim().replace(/[.\s]+$/,'')+fin):intro+MK(mk)+fin;
SECS.resume.tpl=(r,d,b)=>[P('',r.quoi,'le projet en une phrase'),P('Il se déroule ',r.dates,'lieux et dates'),P('Il s\'adresse à ',r.publics,'publics et nombre de personnes')].join(' ')+`\n\nNous sollicitons ${b.aide?eur(b.aide):MK('montant demandé')} sur un budget total de ${b.ch?eur(b.ch):MK('budget total')}. `+P('Ce soutien permettra ',r.sans,'ce que l\'aide permet');
SECS.porteur.tpl=r=>`${r.nom||MK('nom de la structure')} est ${r.statut?r.statut.replace(/[.\s]+$/,''):MK('statut, année de création, licence')}.\n\n`+P('Son parcours se mesure en quelques chiffres : ',r.parcours,'dates jouées, éditions, publics, budget de l\'an dernier');
SECS.projet.tpl=r=>P('',r.genese,'genèse : pourquoi ce projet, pourquoi maintenant, pourquoi vous')+'\n\n'+P('Ce projet répond à un besoin identifié : ',r.besoin,'constat chiffré et sourcé')+' '+P('Pour y répondre, nous nous fixons les objectifs suivants : ',r.objectifs,'objectifs mesurables et datés');
SECS.intention.tpl=r=>P('',r.propos,'le propos')+'\n\n'+P('La forme : ',r.forme,'durée, nombre d\'interprètes, dispositif')+' '+P('',r.esthetique,'esthétique et choix concrets');
SECS.programmation.tpl=r=>P('Calendrier des dates : ',r.dates,'dates et lieux, confirmés ou en option')+'\n\n'+P('',r.contenu,'contenu et format de chaque date');
SECS.equipe.tpl=r=>P('Le projet réunit ',r.equipe,'qui fait quoi, statut et rémunération');
SECS.moyens.tpl=r=>P('Moyens humains : ',r.humains,'personnes, temps consacré, bénévoles')+'\n\n'+P('Moyens techniques : ',r.techniques,'lieux, jauge, matériel, prestataires')+'\n\n'+P('Le budget s\'appuie sur ',r.chiffres,'devis, réalisé de l\'an dernier ou estimation')+' '+P('Au-delà du numéraire, le projet mobilise ',r.nature,'contributions en nature et leur valeur');
SECS.publics.tpl=r=>P('',r.publics,'actions vers les publics, partenaires, nombre de personnes')+'\n\n'+P('Tarifs et accessibilité : ',r.tarifs,'tarifs et dispositifs d\'accessibilité');
SECS.ancrage.tpl=r=>P('Partenaires : ',r.partenaires,'partenaires, statut et apport')+'\n\n'+P('Sur le territoire, le projet s\'appuie sur ',r.territoire,'communes, lieux, acteurs locaux');
SECS.transversaux.tpl=r=>P('Ce qui est déjà fait : ',r.transversaux,'actions déjà menées, avec chiffres')+'\n\n'+P('Ce qui est prévu : ',r.prevu,'engagements datés');
SECS.calendrier.tpl=r=>P('Calendrier : ',r.etapes,'étapes datées jusqu\'au bilan');
SECS.indicateurs.tpl=r=>P('Nous suivrons les indicateurs suivants : ',r.indic,'indicateur, valeur de départ, cible, mode de collecte');
SECS.demande.tpl=(r,d,b)=>`Nous sollicitons ${b.aide?eur(b.aide):MK('montant demandé')}, soit ${b.ch?pct(b.aide,b.ch)+' %':MK('part')} du budget. `+P('Cette aide financera ',r.usage,'ce que l\'aide finance')+' '+P('Sans ce soutien, ',r.sans,'ce qui ne se ferait pas');
function makeGrille(fk){const F=FAM[fk];return F.ordre.map(id=>{const s=SECS[id];return {...s,id,crit:F.accent[id]||s.crit,min:F.court?Math.round(s.min*0.7):s.min};});}
const G_REGION=[
 {id:'equipe',titre:'L\'équipe artistique',min:600,oblig:1,aide:'Qui porte le projet, depuis quand, avec quelles réalisations.',crit:'Les artistes et l\'équipe implantés en région.',qs:[['nom','Nom de la compagnie ou de l\'ensemble'],['annee','Année de création'],['membres','Les artistes et leur rôle'],['parcours','Deux ou trois réalisations marquantes']],
  tpl:r=>`${r.nom||MK('nom de la compagnie')}, créée en ${r.annee||MK('année')}, réunit ${r.membres||MK('les artistes et leur rôle')}. L'équipe s'est fait connaître avec ${r.parcours||MK('deux ou trois réalisations')}.`},
 {id:'projet',titre:'Le projet de création',min:800,oblig:1,aide:'Le propos, la forme, à qui il s\'adresse.',crit:'L\'exigence artistique et le public visé.',qs:[['titre','Titre du spectacle'],['propos','De quoi parle-t-il, en une ou deux phrases ?'],['forme','Forme : durée, nombre d\'interprètes, jauge'],['public','Pour quel public ?']],
  tpl:r=>`« ${r.titre||MK('titre')} » ${r.propos||MK('le propos du spectacle')}. Le spectacle dure ${r.forme||MK('durée, interprètes, jauge')}. Il s'adresse ${r.public||MK('au public visé')}.`},
 {id:'calendrier',titre:'Calendrier de création et de diffusion',min:400,oblig:1,aide:'Résidences, première, dates déjà confirmées.',crit:'La diffusion en région.',qs:[['residences','Résidences prévues : lieux et dates'],['premiere','Date et lieu de la première'],['dates','Dates de diffusion déjà confirmées']],
  tpl:r=>`La création se déroule en résidence ${r.residences||MK('lieux et dates des résidences')}. La première aura lieu ${r.premiere||MK('date et lieu de la première')}. Dates de diffusion confirmées : ${r.dates||MK('dates confirmées')}.`},
 {id:'partenaires',titre:'Partenaires de production',min:400,oblig:1,aide:'La Région demande des partenaires de production.',crit:'Au moins un partenaire de production.',qs:[['coprod','Coproducteurs et apports'],['accueil','Lieux qui accueillent en résidence'],['autres','Autres financements sollicités']],
  tpl:r=>`Le projet est coproduit par ${r.coprod||MK('coproducteurs et apports')}. Il est accueilli en résidence par ${r.accueil||MK('lieux d\'accueil')}. D'autres financements sont sollicités auprès de ${r.autres||MK('autres financeurs')}.`},
 {id:'territoire',titre:'Ancrage en Occitanie',min:400,oblig:1,aide:'Les actions menées avec les habitants et les lieux du territoire.',crit:'Le maillage du territoire régional.',qs:[['actions','Actions avec les publics ou les habitants'],['lieux','Communes ou lieux concernés']],
  tpl:r=>`Autour de la création, l'équipe mène ${r.actions||MK('les actions avec les publics')}, à ${r.lieux||MK('communes ou lieux')}.`}
];
const grille=d=>d.aide==='REG-054'?G_REGION:makeGrille(famille(DB.aides.find(x=>x.id===d.aide)||{}));
const groupes=G=>{const o=[];for(let i=0;i<G.length;i+=1)o.push(G.slice(i,i+1));return o;};

/* Réponses : Ma structure < 8 questions < réponses de la section */
function prefillD(d){const f=SF(),o={...prefill()};const lic=LICS.filter(([n])=>f['lic'+n+'_num']).map(([n,l])=>`${l.toLowerCase()} (n° ${f['lic'+n+'_num']})`);
 if(f.forme||f.creation||lic.length)o.statut=[f.forme?f.forme.toLowerCase():'',f.creation?'créée en '+f.creation.slice(0,4):'',lic.length?'titulaire de la licence d\'entrepreneur de spectacles '+lic.join(', '):''].filter(Boolean).join(', ');
 if(f.presentation)o.parcours=undefined;if(f.territoire)o.territoire=f.territoire;Object.keys(o).forEach(k=>o[k]==null&&delete o[k]);return o;}
const reponses=(d,s)=>({...prefillD(d),...(d.q8||{}),...(d.rep[s.id]||{})});

/* Budget */
const TRAMES={creation:['Cachets de répétition (artistes)','Cachets de représentation','Charges sociales employeur','Mise en scène, direction artistique','Régie et création lumière, son','Décor, costumes, accessoires','Location de salle ou de matériel','Déplacements et hébergement','Communication','Administration de production'],
 tournee:['Cachets de représentation (artistes)','Salaires des techniciens','Charges sociales employeur','Transport (véhicule, carburant, péages)','Hébergement et repas','Location de matériel, fret','Communication et diffusion','Administration de tournée'],
 festival:['Cachets et contrats de cession (artistes)','Salaires techniciens et accueil','Charges sociales employeur','Location scène, son, lumière','Sécurité et secours','Hébergement et repas des artistes','Droits d\'auteur (Sacem)','Communication','Logistique (sanitaires, signalétique, tri)','Assurances'],
 residence:['Cachets de résidence (artistes)','Charges sociales employeur','Hébergement et repas','Déplacements','Matériel et fournitures','Restitution publique'],
 enregistrement:['Cachets des musiciens (séances)','Charges sociales employeur','Location du studio (jours)','Ingénieur du son (jours)','Mixage','Mastering','Fabrication (vinyles, CD)','Promotion, attaché·e de presse','Clip ou contenus vidéo'],
 action:['Interventions artistiques (heures)','Charges sociales employeur','Coordination','Matériel pédagogique','Déplacements','Restitution'],
 outil:['Développement (jours)','Design (jours)','Hébergement et maintenance','Coordination du projet','Tests avec les utilisateurs','Communication']};
const NAT_T=['Bénévolat','Mise à disposition','Don en nature','Mécénat de compétences'];
const RE_PUBLIC=/région|drac|cnm|départ|commune|ville|métropole|agglo|état\b|ministère|subvention|collectivit/i, RE_PROPRES=/propre|billet|vente|cession|buvette|adhésion|recette/i;
const lineTot=x=>Math.round(cents(x.q)*cents(x.u)/100);
function budgetTotals(d){const B=d.budget,ch=B.charges.reduce((s,x)=>s+lineTot(x),0),pr=B.produits.reduce((s,x)=>s+cents(x.m),0),aide=B.produits.filter(x=>x.aide).reduce((s,x)=>s+cents(x.m),0),
 propres=B.produits.filter(x=>!x.aide&&RE_PROPRES.test(x.l)).reduce((s,x)=>s+cents(x.m),0),publics=B.produits.filter(x=>x.aide?famOf(d).pub:RE_PUBLIC.test(x.l)).reduce((s,x)=>s+cents(x.m),0),
 conf=B.produits.filter(x=>x.s==='confirmé').reduce((s,x)=>s+cents(x.m),0),nat=(B.nature||[]).reduce((s,x)=>s+lineTot(x),0);
 return {ch:ch/100,pr:pr/100,ecart:(pr-ch)/100,aide:aide/100,propres:propres/100,publics:publics/100,conf:conf/100,nat:nat/100};}

/* Dossier exemple et nouveaux dossiers */
function seedDossier(){return {id:'d1',aide:'REG-054',titre:'Création 2027 · « Les Veilleurs »',statut:'en cours',maj:'2026-11-22',cadre:{type:'aide',projet:'creation',echeance:'2026-11-30'},q8:{dates:'résidence au Théâtre partenaire du 3 au 14 mars 2027, première le 20 mars 2027 (confirmée)'},analyse:{},src:{},
 rep:{equipe:{nom:'La Compagnie Exemple',annee:'2016',membres:'quatre musiciennes et musiciens et une metteuse en scène'},projet:{titre:'Les Veilleurs',propos:'raconte une nuit de garde dans un phare, en musique et en chansons',forme:'1 h 10, avec quatre interprètes au plateau, pour une jauge de 300 places',public:'à tous, dès 10 ans'}},
 txt:{equipe:{t:'La Compagnie Exemple, créée en 2016, réunit quatre musiciennes et musiciens et une metteuse en scène. L\'équipe s\'est fait connaître avec [À COMPLÉTER : deux ou trois réalisations].',by:'Paratge, accepté par vous'},
      projet:{t:'« Les Veilleurs » raconte une nuit de garde dans un phare, en musique et en chansons. Le spectacle dure 1 h 10, avec quatre interprètes au plateau, pour une jauge de 300 places. Il s\'adresse à tous, dès 10 ans.\n\nPour mener cette création, nous sollicitons 8 000 € auprès de la Région Occitanie.',by:'vous'}},
 budget:{tva:'',nature:[],charges:[{l:'Cachets de répétition (4 artistes)',q:48,u:180},{l:'Charges sociales employeur',q:1,u:5200},{l:'Régisseur, création lumière',q:10,u:220},{l:'Création lumière (forfait)',q:1,u:2500},{l:'Décor et accessoires',q:1,u:1800},{l:'Déplacements en résidence',q:4,u:350},{l:'Communication',q:1,u:900},{l:'Administration de production',q:1,u:1500}],
   produits:[{l:'Région Occitanie · aide demandée',m:9000,s:'sollicité',aide:true},{l:'Coproduction · Théâtre partenaire',m:6000,s:'confirmé'},{l:'Adami · aide au spectacle',m:5000,s:'sollicité'},{l:'Fonds propres de la compagnie',m:3000,s:'confirmé'}]},
 pieces:{'Statuts':'ok','RIB':'ok','Licence d\'entrepreneur de spectacles':'ok'}};}
function norm(d){d.rep=d.rep||{};d.txt=d.txt||{};d.q8=d.q8||{};d.src=d.src||{};d.analyse=d.analyse||{};d.pieces=d.pieces||{};d.budget.nature=d.budget.nature||[];if(d.budget.tva==null)d.budget.tva='';if(d.id==='d1'&&!d.cadre)d.cadre={type:'aide',projet:'creation',echeance:'2026-11-30'};return d;}
if(!S.dossiers||!S.dossiers.length){S.dossiers=[seedDossier()];}
S.dossiers.forEach(norm);
const getD=id=>S.dossiers.find(d=>d.id===id);
function newDossier(aideId){const a=DB.aides.find(x=>x.id===aideId);if(!a)return 'd1';const ex=S.dossiers.find(d=>d.aide===aideId&&!['déposé','accepté','refusé'].includes(d.statut));if(ex)return ex.id;
 const id='d'+(Math.max(0,...S.dossiers.map(d=>+d.id.slice(1)||0))+1);
 S.dossiers.push(norm({id,aide:aideId,titre:'Nouveau dossier · '+a.programme.slice(0,40),statut:'brouillon',maj:new Date().toISOString().slice(0,10),rep:{},txt:{},budget:{tva:'',nature:[],charges:[{l:'',q:'',u:''}],produits:[{l:orgName(a)+' · aide demandée',m:0,s:'sollicité',aide:true}]},pieces:{}}));
 if(!S.suivies.includes(aideId))S.suivies.push(aideId);save();return id;}
// Pièces : on ne garde que ce qui ressemble à un document. Si la base renvoie à la fiche officielle, une ligne « à vérifier » + les pièces courantes.
const RE_DOC=/budget|présentation|statut|\brib\b|licence|déclaration|attestation|lettres?|courriels?|contrat|feuille|comptes|bilan|rapport|devis|\bcv\b|kbis|sirene|document|fiche technique|dossier artistique|revue de presse/i;
const RE_PAS_DOC=/listées|pièces demandées|pièces du pdf|dossier incomplet|pas plus de|solde du dossier|formulaire en ligne|^dossier complet sur/i;
const RE_REF=/listées|pièces demandées|pièces du pdf|sur la fiche|rubrique|règlement/i;
const COURANTES=[['Statuts',/statut/i],['RIB',/\brib\b/i],['Avis de situation SIRENE',/sirene|kbis/i],['Licence d\'entrepreneur de spectacles',/licence/i],['Budget prévisionnel',/budget/i],['Présentation du projet',/présentation/i]];
const majus=s=>s.charAt(0).toUpperCase()+s.slice(1);
function piecesOf(d){const a=DB.aides.find(x=>x.id===d.aide)||{},t=(a.pieces_a_fournir||'').trim(),items=[];
 const ajoute=s=>{s=s.replace(/\s+/g,' ').replace(/^[\s:+-]+|[\s.;,]+$/g,'').trim();if(s.length<3||RE_PAS_DOC.test(s)||!RE_DOC.test(s))return;if(/^budget$/i.test(s))s='Budget prévisionnel';if(!items.some(x=>x.toLowerCase()===s.toLowerCase()))items.push(majus(s));};
 // 1. listes entre parenthèses : « (en général : a, b, c) » ou « (budget, présentation du projet…) »
 const hors=t.replace(/\(([^)]*)\)/g,(m,inner,pos)=>{const gen=/^\s*en général\s*:/i.test(inner),parts=inner.replace(/^\s*en général\s*:\s*/i,'').split(/\s*[,;]\s*/).filter(Boolean);
  const avant=t.slice(0,pos).split(/\.\s+/).pop();// une parenthèse est une liste si elle a plusieurs éléments, « en général : », ou si elle suit un renvoi à la fiche
  if((gen||parts.length>1||RE_REF.test(avant))&&parts.every(p=>RE_DOC.test(p))){parts.forEach(ajoute);return '';}return m;});// sinon la parenthèse précise le document qui précède
 // 2. le reste : phrases et éléments reliés par « + »
 hors.split(/\.\s+|\s\+\s/).forEach(ajoute);
 const out=items.map(l=>{const low=l.toLowerCase();return {l,auto:low.includes('budget')?'budget':low.includes('présentation')?'redaction':null};});
 if(!out.length||RE_REF.test(t)){out.unshift({l:'Liste officielle des pièces : à vérifier sur la fiche du financeur',auto:'ref',url:a.url_conditions_pdf||a.url_officielle||''});
  for(const [l,re] of COURANTES)if(!out.some(p=>re.test(p.l))){const low=l.toLowerCase();out.push({l,auto:low.includes('budget')?'budget':low.includes('présentation')?'redaction':null});}}
 return out;}

/* Radar : la checklist du lecteur, en règles fixes */
const SUPERL=/\b(exceptionnel(le)?s?|unique?s?|incontournables?|excellence|majeure?s?|extraordinaires?|remarquables?|inoubliables?|magique?s?)\b/gi;
const allText=d=>Object.values(d.txt).map(x=>x.t||'').join('\n');
function radarOf(d){const a=DB.aides.find(x=>x.id===d.aide)||{},out=[],G=grille(d),bt=budgetTotals(d),F=famOf(d),f=SF();
 for(const s of G){const t=(d.txt[s.id]||{}).t||'',go=`redaction-${s.id}`;const n=(t.match(/\[À COMPLÉTER[^\]]*\]/g)||[]).length;
  if(!t.trim())out.push({niv:s.oblig?'bloquant':'couteux',txt:`La section « ${s.titre} » est vide.`,why:s.oblig?'Cette section ne doit jamais manquer : une section vide rend souvent le dossier irrecevable.':`Le critère « ${s.crit} » reste sans réponse.`,go});
  else if(n)out.push({niv:'bloquant',txt:`« ${s.titre} » : ${n} élément${n>1?'s':''} à compléter.`,why:'Paratge a laissé une marque là où il lui manquait une information.',go});
  else if(t.length<s.min)out.push({niv:'finition',txt:`« ${s.titre} » est un peu courte (${t.length} caractères).`,why:`Visez au moins ${s.min} caractères pour être convaincant.`,go});
  const sup=[...new Set((t.match(SUPERL)||[]).map(x=>x.toLowerCase()))];if(sup.length)out.push({niv:'finition',txt:`« ${s.titre} » emploie ${sup.map(x=>'« '+x+' »').join(', ')}.`,why:'Un lecteur lit les superlatifs comme une absence de preuve. Remplacez l\'adjectif par le fait qui le justifie.',go});}
 if(Math.abs(bt.ecart)>=0.005)out.push({niv:'bloquant',txt:`Le budget n'est pas équilibré : écart de ${eur(Math.abs(bt.ecart))}.`,why:`Charges ${eur(bt.ch)}, produits ${eur(bt.pr)}. Les deux totaux doivent être identiques au centime.`,go:'budget'});
 const plafond=Number(a.montant_max_eur)||0;if(plafond&&bt.aide>plafond)out.push({niv:'bloquant',txt:`L'aide demandée (${eur(bt.aide)}) dépasse le plafond de ${eur(plafond)}.`,why:'Le financeur ne peut pas accorder plus que son plafond.',go:'budget'});
 if(d.budget.produits.some(x=>x.aide&&x.s==='confirmé'))out.push({niv:'bloquant',txt:'L\'aide demandée est présentée comme confirmée.',why:'Elle n\'est pas encore accordée : indiquez « sollicité ». Ne présentez jamais comme acquise une aide non accordée.',go:'budget'});
 const autresConf=d.budget.produits.filter(x=>!x.aide&&x.s==='confirmé'&&RE_PUBLIC.test(x.l));if(autresConf.length)out.push({niv:'couteux',txt:`${autresConf.length} subvention${autresConf.length>1?'s':''} marquée${autresConf.length>1?'s':''} « confirmé ».`,why:'Vérifiez que vous avez bien la notification écrite ; sinon, indiquez « sollicité ».',go:'budget'});
 if(bt.ch>0&&bt.aide/bt.ch>0.5)out.push({niv:'couteux',txt:`L'aide demandée pèse ${pct(bt.aide,bt.ch)} % du budget.`,why:'Les financeurs regardent la diversité des financements. Au-delà de 50 %, le projet paraît fragile.',go:'budget'});
 if(bt.pr>0&&bt.conf===0)out.push({niv:'couteux',txt:'Aucune recette n\'est confirmée.',why:'Au moins un apport confirmé (coproduction, fonds propres) rassure le financeur.',go:'budget'});
 if(bt.ch>0&&!d.budget.tva)out.push({niv:'couteux',txt:'Le budget ne dit pas s\'il est HT ou TTC.',why:'HT si la structure récupère la TVA, TTC sinon. Choisissez dans l\'onglet Budget.',go:'budget'});
 const pay=d.budget.charges.filter(x=>lineTot(x)>0&&/cachet|salaire|rémunération|intermittent|musicien|technicien|artiste|régisseu|interprète/i.test(x.l));
 if(pay.length&&!d.budget.charges.some(x=>lineTot(x)>0&&/charges sociales|cotisations|charges patronales|charges employeur/i.test(x.l)))out.push({niv:'couteux',txt:'Des salaires ou cachets, mais pas de ligne de charges sociales.',why:'Les charges patronales s\'inscrivent sur une ligne distincte. Sans elles, le coût réel de l\'emploi est sous-estimé.',go:'budget'});
 if(bt.ch>0&&!d.budget.charges.some(x=>/imprévu/i.test(x.l)))out.push({niv:'finition',txt:'Pas de ligne « Imprévus ».',why:'Une marge de 3 à 5 % est une pratique attendue.',go:'budget'});
 if((d.budget.nature||[]).some(x=>!x.l||!lineTot(x)))out.push({niv:'finition',txt:'Une contribution en nature n\'a pas de libellé ou de montant.',why:'Chaque contribution s\'écrit quantité × valeur, à montant égal en charges (86) et en produits (87).',go:'budget'});
 const amounts=new Set([...d.budget.charges.map(lineTot),...d.budget.produits.map(x=>cents(x.m)),Math.round(bt.ch*100),Math.round(bt.pr*100),Math.round(bt.nat*100)]);
 for(const s of G){const t=(d.txt[s.id]||{}).t||'';for(const m of t.matchAll(/(\d[\d\s  .]*\d|\d)\s?€/g)){const v=cents(m[1].replace(/[\s  .]/g,''));if(!amounts.has(v))out.push({niv:'couteux',txt:`« ${s.titre} » cite ${m[0].trim()}, un montant absent du budget.`,why:`Le budget demande ${eur(bt.aide)} au financeur. Quand deux chiffres se contredisent, dites-moi lequel est juste.`,go:`redaction-${s.id}`});}}
 const tx=allText(d)+'\n'+(d.q8.transversaux||'')+'\n'+(f.vhss||'');
 for(const k of F.transv){const [l,re]=TRANSV[k];if(!re.test(tx)&&!(k==='vhss'&&f.vhss))out.push({niv:'couteux',txt:`Critère attendu par ${({'DRAC':'la DRAC','Région':'la Région','CNM':'le CNM','Département ou commune':'la collectivité'})[F.nom]||'le financeur'} sans réponse : ${l}.`,why:'Dites ce qui est fait, ce qui est mesuré et ce qui est prévu, avec une date. Une action réelle vaut mieux qu\'une intention.',go:G.some(s=>s.id==='transversaux')?'redaction-transversaux':'questions'});}
 if(F.pub&&!f.vhss&&!TRANSV.vhss[1].test(tx))out.push({niv:'bloquant',txt:'Aucun engagement de prévention des VHSS renseigné.',why:'Les aides publiques (ministère, CNM, de plus en plus de collectivités) sont conditionnées à ces engagements. Renseignez-les dans Ma structure.',go:'structure'});
 if(F.pub&&f.forme==='Association loi 1901'&&!f.cer)out.push({niv:'bloquant',txt:'Contrat d\'engagement républicain non coché.',why:'Obligatoire pour toute association qui demande une subvention publique (loi du 24 août 2021). À cocher dans Ma structure.',go:'structure'});
 for(const p of piecesOf(d)){if(p.auto)continue;if(!pieceOk(d,p))out.push({niv:'bloquant',txt:`Pièce manquante : ${p.l}.`,why:'Ajoutez-la dans l\'onglet Pièces ou dans Ma structure.',go:'pieces'});}
 for(const x of licAlerts())out.push({niv:x.niv==='ko'?'bloquant':'couteux',txt:x.txt,why:x.niv==='ko'?'Une licence expirée peut rendre la demande irrecevable. Renouvelez-la sur la plateforme PLATESV.':'Pensez à la renouveler avant le dépôt ou avant les dates du projet.',go:'structure'});
 const n=days(a.prochaine_date_limite);if(n!=null&&n>=0&&n<=10)out.push({niv:'couteux',txt:`Il reste ${n} jour${n>1?'s':''} avant la date limite.`,why:'Gardez une journée pour le dépôt en ligne : les portails ralentissent souvent la veille.',go:'export'});
 return out;}
function pctOf(d){const G=grille(d),bt=budgetTotals(d),a=DB.aides.find(x=>x.id===d.aide)||{},P=piecesOf(d).filter(p=>!p.auto);let tot=G.length+2+P.length,ok=0;
 for(const s of G){const t=(d.txt[s.id]||{}).t||'';if(t.trim()&&!/\[À COMPLÉTER/.test(t))ok++;}
 if(Math.abs(bt.ecart)<0.005&&bt.ch>0)ok++;const pl=Number(a.montant_max_eur)||0;if(!pl||bt.aide<=pl)ok++;for(const p of P)if(pieceOk(d,p))ok++;return Math.round(100*ok/tot);}
const radarIcon=`<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="none" stroke="#10243F" stroke-width="1.6"/><circle cx="11" cy="11" r="5.5" fill="none" stroke="#10243F" stroke-width="1.6"/><circle cx="11" cy="11" r="1.8" fill="#FF695B"/><path d="M11 11L18 4" stroke="#10243F" stroke-width="1.6"/></svg>`;
const paratgeIcon=h=>gimic(C.nuit,h).replace('class="gimic"','class="gimic" style="transform:scaleY(-1)"');

/* Statut d'un dossier */
const ST_D=[['brouillon','Brouillon'],['en cours','En cours'],['pret','Prêt à déposer'],['déposé','Déposé'],['accepté','Accepté'],['refusé','Refusé']];
function statutEff(d){if(['déposé','accepté','refusé'].includes(d.statut))return d.statut;if(!radarOf(d).some(x=>x.niv==='bloquant'))return 'pret';return Object.values(d.txt).some(x=>(x.t||'').trim())||Object.values(d.q8||{}).some(Boolean)?'en cours':'brouillon';}
function stPill(d){const s=statutEff(d),b=radarOf(d).filter(x=>x.niv==='bloquant').length;
 if(s==='déposé')return '<span class="pillst sent">DÉPOSÉ</span>';if(s==='accepté')return '<span class="pillst ready">ACCEPTÉ</span>';if(s==='refusé')return '<span class="pillst block">REFUSÉ</span>';
 return b?`<span class="pillst block">${b} POINT${b>1?'S':''} À RÉGLER</span>`:'<span class="pillst ready">PRÊT À DÉPOSER</span>';}
const echeance=d=>(d.cadre&&d.cadre.echeance)||(DB.aides.find(x=>x.id===d.aide)||{}).prochaine_date_limite||'';

/* Prompts préparés pour la future IA */
const STYLE=`Règles de style (méthode dossiers-culture) :
- Texte rédigé en paragraphes de 3 à 5 phrases, reliés par des liens logiques (c'est pourquoi, ainsi, en effet, dès lors, pour y répondre). Les listes sont réservées aux données.
- Un chapô de deux phrases en tête de la section, qui en donne l'essentiel.
- Verbes d'action (créer, produire, accueillir, diffuser, accompagner, rémunérer, mesurer…), pas de phrases nominales ni de « s'inscrit dans ».
- Aucune envolée lyrique, sauf dans la note d'intention artistique, et même là compréhensible par un non-spécialiste.
- Remplace chaque adjectif ou superlatif par le fait qui le justifie (qui, quoi, où, quand, combien).
- Relie l'aide à l'action : « Le soutien de … permettra de … Sans ce soutien, … ».
- Honnêteté sur les fragilités : nomme la limite et la réponse prévue.
- Suis l'ordre et le vocabulaire de la grille du financeur.
- Tu n'inventes jamais un chiffre, une date, un nom, un partenaire ni une citation : chaque manque reste marqué [À COMPLÉTER : …].`;
function paratgePrompt(d,s){const a=DB.aides.find(x=>x.id===d.aide)||{},r=reponses(d,s),F=famOf(d),c=d.cadre||{};
 return `Tu es Paratge, assistant de rédaction de dossiers de subvention pour le spectacle vivant et la musique.
${STYLE}

# Cadrage
Type : ${lab(TYPES_D,c.type)||'?'} · Projet : ${lab(PROJ_D,c.projet)||'?'} · Échéance : ${c.echeance||'?'}
Famille du financeur : ${F.nom}. Ce qu'il regarde dans cette section : ${s.crit}

# La structure
${contexteStructure(9000)}

# Les 8 questions qui comptent
${Q8.map(([k,q])=>`- ${q} ${d.q8[k]||'[pas de réponse]'}`).join('\n')}

# L'aide
${orgName(a)} · ${a.programme||''}
${a.description||''}
Conditions : ${a.conditions_cles||''}

# Section à rédiger : ${s.titre}
${s.aide}
Réponses du porteur :
${s.qs.map(([k,q])=>`- ${q} : ${r[k]||'[pas de réponse]'}`).join('\n')}`;}
function relecturePrompt(d){const a=DB.aides.find(x=>x.id===d.aide)||{},bt=budgetTotals(d),G=grille(d),F=famOf(d);
 return `Tu es Radar, relecteur de dossiers de subvention. Tu signales, tu ne modifies rien.
Classe chaque problème en BLOQUANT (rend le dossier irrecevable ou entraîne un rejet probable), COÛTEUX (fait perdre des points) ou FINITION (style, coquilles).
Pour chaque problème : où il se trouve, ce qui ne va pas, la correction proposée.
Vérifie que chaque critère de la grille a une réponse identifiable. Signale les contradictions de chiffres (montants, dates, nombres) : quand deux chiffres se contredisent, demande lequel est juste plutôt que de choisir. Signale chaque affirmation sans preuve (adjectif, superlatif, intention sans action ni date).

# La structure
${contexteStructure(6000)}

# L'aide (${F.nom})
${orgName(a)} · ${a.programme||''} · plafond : ${a.montant_max_eur||'non précisé'}
Critères transversaux attendus : ${F.transv.map(k=>TRANSV[k][0]).join(', ')||'aucun en particulier'}

# Grille et texte du dossier
${G.map(s=>`## ${s.titre} (le financeur regarde : ${s.crit})\n${(d.txt[s.id]||{}).t||'[vide]'}`).join('\n\n')}

# Budget (calculé par l'appli, ${d.budget.tva||'HT/TTC non précisé'})
Charges ${eur(bt.ch)} · Produits ${eur(bt.pr)} · Aide demandée ${eur(bt.aide)} · Contributions en nature ${eur(bt.nat)}
${d.budget.produits.map(x=>`- ${x.l} : ${eur(cents(x.m)/100)} (${x.s})`).join('\n')}`;}
function analysePrompt(d,textes){const G=grille(d);
 return `Tu analyses des documents fournis par un porteur de projet pour préremplir son dossier.
Règle absolue : tu n'inventes rien. Tu ne réponds à une question que si un passage des documents y répond, et tu cites ce passage entre guillemets avec le nom du document. Sinon, laisse la réponse vide : elle deviendra [À COMPLÉTER].
Réponds en JSON : { "q8": { clé: { "reponse": "...", "source": "document", "citation": "..." } }, "sections": { idSection: { clé: {…} } } }.

# Questions
${Q8.map(([k,q])=>`q8.${k} : ${q}`).join('\n')}
${G.map(s=>s.qs.map(([k,q])=>`${s.id}.${k} : ${q}`).join('\n')).join('\n')}

# Documents
${textes.map(t=>`## ${t.nom}\n${t.texte.slice(0,8000)}`).join('\n\n')}`;}
function ameliorerPrompt(d,s,t){return `Réécris ce texte de la section « ${s.titre} » d'un dossier de subvention.\n${STYLE}\nGarde tous les faits et toutes les marques [À COMPLÉTER : …] ; n'ajoute aucun fait.\n\nTexte :\n${t}`;}
Object.assign(window,{paratgePrompt,relecturePrompt,analysePrompt,ameliorerPrompt});

/* Analyse simple (sans IA) : repérage de phrases par mots-clés, rien d'inventé */
const KW={quoi:/projet|spectacle|création|album|festival|concert|tournée/i,dates:/\b20\d\d\b|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|\b\d{1,2}\/\d{1,2}\b/i,publics:/public|spectateur|élève|habitant|jeunes?\b|familles?|scolaire/i,equipe:/musicien|artiste|comédien|metteu|régisseu|équipe|intermittent|salarié|interprète/i,partenaires:/partenaire|coproduct|soutien|accueilli|convention|mécène/i,chiffres:/devis|budget|réalisé|estimation/i,nature:/bénévol|mise à disposition|prêt|don en nature|en nature/i,transversaux:/écolog|égalit|parit|vhss|harcèlement|accessib|handicap|carbone|déchet/i,sans:/permettr|grâce à|sans (ce|votre) soutien/i,
 genese:/origine|genèse|depuis \d|né d|constat/i,besoin:/besoin|manque|constat|carence/i,objectifs:/objectif|vise à|ambition/i,propos:/propos|raconte|thème|explore/i,forme:/durée|minutes|\d+ ?h\b|interprètes|jauge|plateau|dispositif/i,parcours:/dates jouées|éditions?|depuis|représentations|spectateurs/i,territoire:/commune|territoire|quartier|rural|départ/i,techniques:/salle|scène|matériel|jauge|lumière|son\b|technique/i,humains:/bénévol|salarié|personnes|équipe/i,tarifs:/tarif|gratuit|€ la place|billet/i,etapes:/étape|calendrier|résidence|première|bilan/i,indic:/indicateur|mesur|objectif chiffré|fréquentation/i,usage:/financer|permettra|servira/i,contenu:/programme|concert|atelier|représentation/i,esthetique:/esthétique|univers|esthétique|référence|inspir/i,membres:/musicien|artiste|interprète|metteu/i,residences:/résidence/i,premiere:/première/i,coprod:/coprodu/i,accueil:/accueil|résidence/i,autres:/sollicit|demandé/i,actions:/atelier|action|habitants|médiation/i,lieux:/commune|lieu|salle|théâtre/i,public:/public|dès \d+ ans|jeune/i};
const phrases=t=>t.replace(/\s+/g,' ').split(/(?<=[.!?])\s+(?=[A-ZÀÂÉÈÊÎÔÛ«"])/).map(s=>s.trim()).filter(s=>s.length>=30&&s.length<=400);
async function textesAnalyse(d){const A=d.analyse||{},out=[];if(A.intention&&A.intention.trim())out.push({nom:'votre texte d\'intention',texte:A.intention});
 for(const k of ['fiche','presentation'])if(A[k]){const o=await IDB.get(A[k].id).catch(()=>null);if(o&&o.texte)out.push({nom:A[k].name,texte:o.texte});}
 for(const id of A.res||[]){const r=STR().res.find(x=>x.id===id);if(r&&RES_TXT[id])out.push({nom:r.name,texte:RES_TXT[id]});}return out;}
async function analyser(d){const T=await textesAnalyse(d),P=T.flatMap(t=>phrases(t.texte).map(p=>({p,nom:t.nom}))),used=new Set();let n=0;
 const trouver=k=>{const re=KW[k];if(!re)return null;const hits=P.filter(x=>re.test(x.p)&&!used.has(x.p)).slice(0,2);if(!hits.length)return null;hits.forEach(h=>used.add(h.p));return {v:hits.map(h=>h.p).join(' '),src:hits[0].nom};};
 for(const k of ['sans','partenaires','chiffres','nature','transversaux','publics','dates','equipe']){if(d.q8[k])continue;const r=trouver(k);if(r){d.q8[k]=r.v;d.src['q8.'+k]=r.src;n++;}}
 for(const s of grille(d)){for(const [k] of s.qs){if(Q8.some(q=>q[0]===k))continue;const cur=(d.rep[s.id]||{})[k];if(cur||prefillD(d)[k])continue;const r=trouver(k);if(r){d.rep[s.id]=d.rep[s.id]||{};d.rep[s.id][k]=r.v;d.src[s.id+'.'+k]=r.src;n++;}}}
 d.analyse.fait=new Date().toISOString();d.analyse.n=n;d.analyse.prompt=analysePrompt(d,T).length;save();return n;}

/* Améliorer la rédaction (règles, sans IA) */
function ameliorer(t){const notes=[];let v=t;
 const sup=[...new Set((t.match(SUPERL)||[]).map(x=>x.toLowerCase()))];if(sup.length){notes.push(`Superlatifs remplacés par une marque : ${sup.join(', ')}. Dites le fait qui le justifie.`);v=v.replace(SUPERL,m=>MK(`le fait qui justifie « ${m} »`));}
 if(/s'inscri(t|vent) dans|il y a|est un projet|consiste en/i.test(t))notes.push('Verbes d\'état (« s\'inscrit dans », « il y a », « consiste en ») : préférez un verbe d\'action (créer, accueillir, diffuser, rémunérer…).');
 const P=t.split(/\n\s*\n/);const ph=P[0].split(/(?<=[.!?])\s+/).filter(Boolean);if(P.length>1&&ph.length>2)notes.push('Commencez par un chapô de deux phrases qui donne l\'essentiel de la section.');
 const longues=t.split(/(?<=[.!?])\s+/).filter(x=>x.split(/\s+/).length>35);if(longues.length)notes.push(`${longues.length} phrase${longues.length>1?'s':''} de plus de 35 mots : coupez-les.`);
 const trop=P.filter(p=>p.split(/(?<=[.!?])\s+/).filter(Boolean).length>6);if(trop.length)notes.push('Paragraphes de plus de 5 phrases : une idée par paragraphe.');
 const nominales=t.split(/(?<=[.!?\n])\s+/).filter(x=>x.length>12&&!/\b(est|sont|a|ont|sera|seront|fait|font|\w+(e|ent|ons|ez|ait|aient|era|eront|ra|ront))\b/i.test(x));if(nominales.length)notes.push(`${nominales.length} phrase${nominales.length>1?'s':''} sans verbe conjugué (style fiche) : rédigez-les.`);
 if(/\n\s*[-•*]/.test(t))notes.push('Des listes à puces : réservez-les aux données (dates, pièces, chiffres), rédigez le propos.');
 return {v,notes};}

/* ---------- Mon IA : chaque utilisateur connecte sa propre clé Claude (Anthropic) ---------- */
// Appel direct du navigateur vers api.anthropic.com (fetch en flux, sans SDK : ce script n'est pas compilé).
// La clé reste dans ce navigateur (localStorage si « se souvenir », sinon sessionStorage) et ne sert qu'à joindre Anthropic.
const IA_MODELES=[['claude-opus-5-5','Claude Opus 5.5 (recommandé)'],['claude-sonnet-5-5','Claude Sonnet 5.5 (plus rapide, moins cher)'],['claude-haiku-5-5','Claude Haiku 5.5 (le moins cher)']];
const IA={get(){try{const v=sessionStorage.getItem('bordsub:ia');if(v)return JSON.parse(v);}catch(e){}return store.get('ia',{cle:'',modele:'claude-opus-5-5',ok:false,garder:true});},
 set(v){const garder=v.garder!==false;try{if(garder){localStorage.setItem('bordsub:ia',JSON.stringify(v));sessionStorage.removeItem('bordsub:ia');}else{sessionStorage.setItem('bordsub:ia',JSON.stringify(v));localStorage.removeItem('bordsub:ia');}}catch(e){}},
 effacer(){try{localStorage.removeItem('bordsub:ia');sessionStorage.removeItem('bordsub:ia');}catch(e){}}};
const iaOn=()=>{const c=IA.get();return !!(c.cle&&c.ok);};
const iaNom=()=>(IA_MODELES.find(m=>m[0]===IA.get().modele)||IA_MODELES[0])[1].replace(/ \(.*\)$/,'');
class ErreurIA extends Error{}
const SYS_IA='Tu es un assistant de rédaction de dossiers de subvention pour le spectacle vivant et la musique, en France. Tu écris en français. Tu n\'inventes jamais un chiffre, une date, un nom, un partenaire ni une citation.';

/* Panneau d'affichage en direct, avec bouton Arrêter */
function panneauIA(titre){let p=document.getElementById('iaLive');if(!p){p=document.createElement('div');p.id='iaLive';p.setAttribute('role','status');document.body.appendChild(p);}
 p.innerHTML=`<div class="ialive"><div class="ialh"><b>${esc(titre)}</b><span class="demo">${esc(iaNom())}</span><button class="btn btn-secondary sm" id="iaStop">Arrêter</button></div><div class="ialt" id="iaTxt"><span class="muted">L'IA réfléchit…</span></div></div>`;p.hidden=false;
 const ctrl=new AbortController();document.getElementById('iaStop').addEventListener('click',()=>ctrl.abort());
 let buf='';return {signal:ctrl.signal,ajoute(t){buf+=t;const el=document.getElementById('iaTxt');if(el){el.textContent=buf;el.scrollTop=el.scrollHeight;}},fermer(){p.hidden=true;p.innerHTML='';}};}

async function appelIA(prompt,{system=SYS_IA,effort='medium',titre='L\'IA travaille',sansRepli=false,maxTokens=64000,silencieux=false}={}){
 const c=IA.get();if(!c.cle)throw new ErreurIA('Aucune IA connectée. Ajoutez votre clé dans Ma structure, rubrique « Mon IA ».');
 const repli=!sansRepli&&c.modele!=='claude-haiku-5-5';// repli automatique (serveur) si un filtre de sécurité refuse la demande
 const body={model:c.modele,max_tokens:maxTokens,stream:true,thinking:{type:'adaptive'},output_config:{effort},system,messages:[{role:'user',content:prompt}]};if(repli)body.fallbacks='default';
 const headers={'content-type':'application/json','x-api-key':c.cle,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'};if(repli)headers['anthropic-beta']='server-side-fallback-2026-07-01';
 const P=silencieux?{signal:undefined,ajoute(){},fermer(){}}:panneauIA(titre);
 let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers,body:JSON.stringify(body),signal:P.signal});}
 catch(e){P.fermer();if(e.name==='AbortError')throw new ErreurIA('Arrêté.');throw new ErreurIA('Impossible de joindre l\'IA : vérifiez votre connexion internet.');}
 if(!r.ok){P.fermer();const j=await r.json().catch(()=>({})),msg=(j.error&&j.error.message)||'';
  if(r.status===400&&repli&&/fallback|beta/i.test(msg)){console.warn('Repli automatique refusé par l\'API, nouvel essai sans lui :',msg);return appelIA(prompt,{system,effort,titre,sansRepli:true,maxTokens,silencieux});}
  if(r.status===401)throw new ErreurIA('Clé refusée, vérifiez-la dans Mon IA.');
  if(r.status===403)throw new ErreurIA('Cette clé n\'a pas accès à ce modèle. Choisissez-en un autre dans Mon IA.');
  if(r.status===429)throw new ErreurIA('Trop de demandes, réessayez dans une minute.');
  if(/credit|billing|balance/i.test(msg))throw new ErreurIA('Crédit insuffisant sur votre compte Anthropic.');
  if(r.status>=500)throw new ErreurIA(`Le service de l'IA est surchargé (${r.status}). Réessayez dans quelques instants.`);
  throw new ErreurIA(`Erreur de l'IA (${r.status})${msg?' : '+msg:'.'}`);}
 // Lecture du flux (Server-Sent Events) : on affiche chaque morceau de texte au fil de l'eau
 const rd=r.body.getReader(),dec=new TextDecoder();let reste='',texte='',stop=null,err=null;
 try{for(;;){const {value,done}=await rd.read();if(done)break;reste+=dec.decode(value,{stream:true});const lignes=reste.split('\n');reste=lignes.pop();
  for(const l of lignes){if(!l.startsWith('data:'))continue;let ev;try{ev=JSON.parse(l.slice(5));}catch(e){continue;}
   if(ev.type==='content_block_delta'&&ev.delta&&ev.delta.type==='text_delta'){texte+=ev.delta.text;P.ajoute(ev.delta.text);}
   else if(ev.type==='message_delta'&&ev.delta&&ev.delta.stop_reason)stop=ev.delta.stop_reason;
   else if(ev.type==='error')err=(ev.error&&ev.error.message)||'erreur';}}}
 catch(e){P.fermer();if(e.name==='AbortError'){if(texte.trim())return {texte:texte.trim(),arrete:true};throw new ErreurIA('Arrêté.');}throw new ErreurIA('La connexion avec l\'IA a été coupée. Réessayez.');}
 P.fermer();
 if(err)throw new ErreurIA('L\'IA a renvoyé une erreur : '+err);
 if(stop==='refusal')throw new ErreurIA('L\'IA a refusé de répondre à cette demande.');
 texte=texte.trim();if(!texte)throw new ErreurIA('L\'IA n\'a rien renvoyé. Réessayez.');
 if(stop==='max_tokens')texte+='\n\n[Réponse coupée, relancez]';
 return {texte};}
async function testerIA(){const r=await appelIA('Réponds seulement : OK',{effort:'low',maxTokens:2000,silencieux:true});return r.texte;}

/* Utilisations */
async function paratgeIA(d,s){const r=await appelIA(paratgePrompt(d,s)+`\n\nRédige maintenant le texte de la section « ${s.titre} », prêt à coller dans le dossier. Réponds uniquement par le texte, sans titre ni commentaire. Chaque information manquante reste marquée [À COMPLÉTER : …]. Ne cite aucun montant qui ne figure pas dans les réponses ou le budget.`,{titre:`Paratge rédige « ${s.titre} »`});return r.texte;}
async function ameliorerIA(d,s,t){const r=await appelIA(ameliorerPrompt(d,s,t)+'\n\nRéponds uniquement par le texte réécrit, sans commentaire.',{titre:`Réécriture de « ${s.titre} »`});return r.texte;}
async function relectureIA(d){const r=await appelIA(relecturePrompt(d)+'\n\nPour le budget : signale les postes manquants ou les incohérences, sans jamais proposer de montant.\nRends ta relecture en trois parties titrées BLOQUANT, COÛTEUX, FINITION. Pour chaque point : où, quoi, la correction proposée. Sois bref et concret.',{effort:'high',titre:'Radar relit le dossier'});return r.texte;}
// Analyse : on n'accepte une réponse que si sa citation se retrouve mot pour mot dans un des documents (rien d'inventé).
const normTxt=s=>String(s||'').toLowerCase().replace(/[’']/g,"'").replace(/\s+/g,' ').trim();
async function analyserIA(d){const T=await textesAnalyse(d);if(!T.length)return 0;
 const r=await appelIA(analysePrompt(d,T)+'\n\nRéponds uniquement par l\'objet JSON, sans texte autour.',{titre:'Analyse de vos documents'});
 const m=r.texte.match(/\{[\s\S]*\}/);let J;try{J=JSON.parse(m?m[0]:r.texte);}catch(e){throw new ErreurIA('La réponse de l\'IA n\'était pas lisible.');}
 const sources=T.map(t=>({nom:t.nom,n:normTxt(t.texte)}));let n=0;
 const valide=x=>{if(!x||!x.reponse||!x.citation)return null;const c=normTxt(x.citation);if(c.length<8)return null;const s=sources.find(s=>s.n.includes(c));return s?s.nom:null;};
 for(const [k] of Q8){if(d.q8[k])continue;const x=(J.q8||{})[k],src=valide(x);if(src){d.q8[k]=String(x.reponse).trim();d.src['q8.'+k]=src;n++;}}
 for(const s of grille(d)){const S_=(J.sections||{})[s.id]||{};for(const [k] of s.qs){if(Q8.some(q=>q[0]===k))continue;if((d.rep[s.id]||{})[k]||prefillD(d)[k])continue;const x=S_[k],src=valide(x);if(src){d.rep[s.id]=d.rep[s.id]||{};d.rep[s.id][k]=String(x.reponse).trim();d.src[s.id+'.'+k]=src;n++;}}}
 d.analyse.fait=new Date().toISOString();d.analyse.n=n;d.analyse.ia=true;save();return n;}

/* Bloc « Mon IA » (dans Ma structure) */
function iaHTML(){const c=IA.get(),fin=c.cle?c.cle.slice(-4):'';
 return `<details class="sbloc" data-sec="ia" ${OPEN.has('ia')?'open':''}><summary><span class="t">Mon IA</span>${c.cle&&c.ok?'<span class="licalert okia">IA CONNECTÉE</span>':c.cle?'<span class="licalert warn">À TESTER</span>':'<span class="cpt">mode sans IA</span>'}</summary><div class="sbody">
 <p class="muted" style="margin:0">Paratge, l'analyse des documents, « Améliorer la rédaction » et la relecture Radar peuvent utiliser <b>votre propre compte Claude</b>. La clé se crée sur <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a> (rubrique API Keys). La facturation de l'API est séparée de l'abonnement claude.ai : elle se paie à l'usage, sur votre compte Anthropic.</p>
 <div class="sgrid"><label class="sfield">Clé API Anthropic<input id="ia-cle" type="password" autocomplete="off" spellcheck="false" placeholder="${fin?'•••• '+esc(fin)+' (collez une nouvelle clé pour la remplacer)':'sk-ant-…'}"></label>
 <label class="sfield">Modèle<select id="ia-mod">${IA_MODELES.map(([k,l])=>`<option value="${k}" ${k===c.modele?'selected':''}>${l}</option>`).join('')}</select></label>
 <label class="sfield check"><input type="checkbox" id="ia-garder" ${c.garder!==false?'checked':''}>Se souvenir sur cet ordinateur</label></div>
 <div class="acts2" style="justify-content:flex-start"><button class="btn btn-secondary sm" id="ia-save">Enregistrer</button><button class="btn btn-secondary sm" id="ia-test">Tester la connexion</button>${c.cle?'<button class="btn btn-secondary sm" id="ia-off">Effacer</button>':''}</div>
 <div id="ia-msg" class="${c.cle&&c.ok?'ok':'muted'}" ${c.cle?'':'hidden'}>${c.cle?(c.ok?`Connectée : ${esc(iaNom())} · clé •••• ${esc(fin)}.`:`Clé •••• ${esc(fin)} enregistrée, pas encore testée.`):''}</div>
 <p class="muted" style="margin:0;font-size:14px">Votre clé reste sur cet ordinateur et ne sert qu'à joindre Anthropic (api.anthropic.com), avec le texte nécessaire, au moment où vous demandez une rédaction, une analyse ou une relecture. Ne la partagez jamais. Sans « Se souvenir », elle est oubliée à la fermeture du navigateur.</p></div></details>`;}
function bindIA(){const sv=document.getElementById('ia-save');if(!sv)return;const m=document.getElementById('ia-msg');
 const lire=()=>{const c=IA.get(),nv=document.getElementById('ia-cle').value.trim();return {cle:nv||c.cle,modele:document.getElementById('ia-mod').value,garder:document.getElementById('ia-garder').checked,ok:nv?false:c.ok&&c.modele===document.getElementById('ia-mod').value};};
 const dire=(t,cl)=>{m.hidden=false;m.className=cl;m.textContent=t;};
 const verifier=v=>{if(!v.cle){dire('Collez d\'abord votre clé (elle commence par sk-ant-).','verdict ko');return false;}if(!/^sk-ant-/.test(v.cle)){dire('Cette clé ne ressemble pas à une clé Anthropic : elle doit commencer par sk-ant-.','verdict ko');return false;}return true;};
 sv.addEventListener('click',()=>{const v=lire();if(!verifier(v))return;IA.set(v);OPEN.add('ia');render(true);});
 document.getElementById('ia-test').addEventListener('click',async e=>{const v=lire();if(!verifier(v))return;IA.set(v);const b=e.target;b.disabled=true;b.textContent='Test en cours…';dire('Je contacte l\'IA…','muted');
  try{await testerIA();IA.set({...v,ok:true});OPEN.add('ia');render(true);}catch(er){IA.set({...v,ok:false});dire(er.message,'verdict ko');b.disabled=false;b.textContent='Tester la connexion';}});
 const o=document.getElementById('ia-off');if(o)o.addEventListener('click',()=>{if(!confirm('Effacer la clé de cet ordinateur ?'))return;IA.effacer();render(true);});}
const iaBadge=()=>iaOn()?`<p class="iabadge on">IA connectée : ${esc(iaNom())}</p>`:'<p class="iabadge">Mode sans IA : je compose le texte à partir de vos réponses. <a href="#structure">Connecter mon IA →</a></p>';
async function copier(t){try{await navigator.clipboard.writeText(t);return true;}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy');}catch(_){}a.remove();return ok;}}
// Bouton occupé pendant un appel ; l'erreur s'affiche en clair
async function occupe(btn,txt,fn){const old=btn.textContent;btn.disabled=true;btn.textContent=txt;try{return await fn();}catch(e){if(e.message!=='Arrêté.')alert(e instanceof ErreurIA?e.message:'Erreur : '+e.message);console.error(e);return null;}finally{btn.disabled=false;btn.textContent=old;}}

/* ---------- Accueil de l'espace abonné : alertes, dates limites, reporting ---------- */
const CLOS=['déposé','accepté','refusé'],plur=(n,m)=>`${n} ${m}${n>1?'s':''}`;
const mesDossiers=()=>S.dossiers.filter(d=>d.id!=='d1');// l'exemple fourni ne compte pas
const suiviesSeules=()=>{const pris=new Set(mesDossiers().map(d=>d.aide));return S.suivies.filter(id=>!pris.has(id)).map(id=>DB.aides.find(a=>a.id===id)).filter(Boolean);};
const dansJ=n=>n===0?'aujourd\'hui':n===1?'demain':`dans ${n} jours`;
function alertes(){const out=[];
 for(const d of mesDossiers()){if(CLOS.includes(d.statut))continue;const e=echeance(d),n=e?days(e):null,nb=radarOf(d).filter(x=>x.niv==='bloquant').length;
  if(n!=null&&n<0)out.push({niv:'ko',n,t:`Date limite dépassée : ${d.titre}`,d:`Elle était fixée au ${fmtDate(e).toLowerCase()}. Marquez le dossier comme déposé ou changez la date.`,go:`dossier-${d.id}-export`,act:'Ouvrir'});
  else if(n!=null&&n<=14)out.push({niv:n<=7?'ko':'warn',n,t:`${d.titre} : à déposer ${dansJ(n)}`,d:nb?`Il reste ${plur(nb,'point')} bloquant${nb>1?'s':''} à régler.`:'Plus rien de bloquant : il est prêt à partir.',go:`dossier-${d.id}-${nb?'radar':'export'}`,act:nb?'Régler':'Déposer'});}
 for(const x of licAlerts())out.push({niv:x.niv,n:x.j,t:x.txt,d:'Une licence expirée peut rendre une demande irrecevable.',go:'structure',act:'Mettre à jour'});
 for(const a of suiviesSeules()){const n=days(a.prochaine_date_limite),f=statusOf(a).k==='fermee',nom=`${orgName(a)} · ${a.programme}`;
  if(f)out.push({niv:'info',n:999,t:`Aide suivie fermée pour l'instant : ${nom}`,d:'Vérifiez la prochaine session sur la fiche.',go:'aide-'+a.id,act:'Voir la fiche'});
  else if(n!=null&&n<0)out.push({niv:'info',n:999,t:`Date passée : ${nom}`,d:'La prochaine date n\'est pas encore connue.',go:'aide-'+a.id,act:'Voir la fiche'});
  else if(n!=null&&n<=14)out.push({niv:'warn',n,t:`${nom} ferme ${dansJ(n)}`,d:'Vous suivez cette aide sans avoir commencé de dossier.',go:'aide-'+a.id,act:'Voir la fiche'});}
 const o={ko:0,warn:1,info:2};return out.sort((x,y)=>o[x.niv]-o[y.niv]||x.n-y.n);}
function vBord(){
 const D=mesDossiers(),L=D.map(d=>({d,s:statutEff(d)})),cnt=(...k)=>L.filter(x=>k.includes(x.s)).length,som=(...k)=>L.filter(x=>k.includes(x.s)).reduce((t,x)=>t+budgetTotals(x.d).aide,0),A=alertes(),rep=cnt('accepté','refusé');
 const actifs=L.filter(x=>!CLOS.includes(x.s));
 const E=[...actifs.map(({d})=>({e:echeance(d),t:d.titre,s:'Mon dossier',go:`dossier-${d.id}-${d.cadre?'redaction':'demarrage'}`})),...suiviesSeules().filter(a=>statusOf(a).k!=='fermee').map(a=>({e:a.prochaine_date_limite,t:a.programme,s:'Aide suivie · '+orgName(a),go:'aide-'+a.id}))].filter(x=>x.e&&days(x.e)>=0).sort((a,b)=>a.e.localeCompare(b.e));
 const NIV={ko:['ko','URGENT'],warn:['warn','À SURVEILLER'],info:['info','À VÉRIFIER']},vide=!nbInfos();
 return `${nav('bord')}<div class="page"><main class="main wrap">
 <div class="sechead" style="margin:0"><div>${SF().nom?`<span class="demo">${esc(SF().nom)}</span>`:''}<h1>Accueil</h1></div></div>
 ${vide||!D.length?`<div class="newd"><span style="flex:1 1 260px"><b>${vide?'Commencez par votre structure':'Montez votre premier dossier'}</b><br><span class="muted">${vide?'Ses informations préremplissent tous vos dossiers.':'Choisissez une aide, puis « Monter mon dossier ».'}</span></span><a class="btn btn-primary" href="#${vide?'structure':'resultats'}">${vide?'Remplir ma structure':'Choisir une aide'} →</a></div>`:''}
 <section class="bbloc"><h2 class="sth">Alertes${A.length?` <span class="demo">${A.length}</span>`:''}</h2>
 ${A.length?`<div class="alist">${A.map(x=>`<a class="arow ${x.niv}" href="#${x.go}"><span class="licalert ${NIV[x.niv][0]}">${NIV[x.niv][1]}</span><span class="atxt"><b>${esc(x.t)}</b><span class="muted">${esc(x.d)}</span></span><span class="aact">${x.act} →</span></a>`).join('')}</div>`:'<p class="ok" style="margin:0">Rien à signaler.</p>'}</section>
 <section class="bbloc"><div class="btit"><h2 class="sth">Prochaines dates limites</h2>${E.length?'<a class="linkarrow" href="#calendrier">Aides suivies et dates →</a>':''}</div>
 ${E.length?`<div class="echs">${E.slice(0,6).map(x=>{const n=days(x.e);return `<a class="echrow" href="#${x.go}"><b class="mono">${fmtDate(x.e)}</b><span style="min-width:0"><b>${esc(x.t)}</b><br><span class="muted" style="font-size:14px">${esc(x.s)}</span></span>${stHTML({k:n<=14?'bientot':'ouverte',w:dansJ(n)})}</a>`;}).join('')}</div>${E.length>6?`<p class="muted" style="margin:0">Et ${plur(E.length-6,'autre')} date${E.length>7?'s':''} ensuite.</p>`:''}`:'<p class="muted" style="margin:0">Aucune date à venir. Suivez une aide avec ☆ Suivre : sa date limite s\'affichera ici.</p>'}</section>
 <section class="bbloc"><h2 class="sth">Reporting</h2>
 <div class="kpis"><div><small>EN PRÉPARATION</small><b>${actifs.length}</b><span class="muted">${cnt('pret')} prêt${cnt('pret')>1?'s':''} à déposer</span></div><div><small>DÉPOSÉS</small><b>${cnt(...CLOS)}</b><span class="muted">${cnt('déposé')} en attente de réponse</span></div><div><small>ACCEPTÉS</small><b>${cnt('accepté')}</b><span class="muted">sur ${plur(rep,'réponse')} reçue${rep>1?'s':''}</span></div><div><small>MONTANT DEMANDÉ</small><b>${eur(som(...CLOS))}</b><span class="muted">dossiers déposés</span></div></div>
 ${actifs.length?`<div class="plist">${actifs.map(({d})=>{const p=pctOf(d);return `<a class="avrow" href="#dossier-${d.id}-${d.cadre?'redaction':'demarrage'}"><b>${esc(d.titre)}</b><div class="jauge"><div class="bar"><i style="width:${p}%"></i></div></div><span class="mono">${p} %</span></a>`;}).join('')}</div>`:''}
 ${!D.length&&S.dossiers.length?'<p class="muted" style="margin:0;font-size:14px">Le dossier d\'exemple n\'est pas compté dans ces chiffres.</p>':''}</section>
 </main></div>`;}

/* ---------- Dossiers : vues ---------- */
let FST='tous';
function vDossiers(){
 const sv=S.suivies.map(id=>DB.aides.find(a=>a.id===id)).filter(a=>a&&statusOf(a).k!=='fermee');
 const L=S.dossiers.map(d=>({d,s:statutEff(d)})),cnt=k=>L.filter(x=>x.s===k).length,mont=S.dossiers.reduce((t,d)=>t+budgetTotals(d).aide,0);
 const ech=L.filter(x=>!['déposé','accepté','refusé'].includes(x.s)&&echeance(x.d)).sort((a,b)=>echeance(a.d).localeCompare(echeance(b.d)));
 const shown=L.filter(x=>FST==='tous'||x.s===FST);
 return `${nav('dos')}<div class="page"><main class="main wrap">
 <div class="sechead" style="margin:0"><div><h1>Mes dossiers</h1></div></div>
 ${S.dossiers.length>2?`<div class="kpis"><div><small>DOSSIERS</small><b>${S.dossiers.length}</b></div><div><small>EN COURS</small><b>${cnt('en cours')+cnt('brouillon')}</b></div><div><small>PRÊTS À DÉPOSER</small><b>${cnt('pret')}</b></div><div><small>MONTANT DEMANDÉ</small><b>${eur(mont)}</b></div></div>`:''}
 ${ech.length>1?`<div class="echs"><h2 class="sth" style="margin:0">Prochaines échéances</h2>${ech.slice(0,5).map(({d})=>{const e=echeance(d),n=days(e);return `<a class="echrow" href="#dossier-${d.id}-demarrage"><b class="mono">${fmtDate(e)}</b><span>${esc(d.titre)}</span>${n!=null&&n<0?'<span class="licalert ko">DÉPASSÉE</span>':n!=null&&n<=7?`<span class="licalert ko">URGENTE · ${n} J</span>`:`<span class="muted mono" style="font-size:13px">dans ${n} jours</span>`}</a>`;}).join('')}</div>`:''}
 ${S.dossiers.length>2?`<div class="choices filt" role="group" aria-label="Filtrer par statut">${[['tous','Tous'],...ST_D].map(([k,l])=>`<button type="button" class="chip" data-fst="${k}" aria-pressed="${FST===k}">${l}${k==='tous'?'':` · ${cnt(k)}`}</button>`).join('')}</div>`:''}
 <div class="dgrid">${shown.length?shown.map(({d})=>{const a=DB.aides.find(x=>x.id===d.aide)||{},st=statusOf(a),p=pctOf(d),e=echeance(d);return `<a class="dcard" href="#dossier-${d.id}-${d.cadre?'redaction':'demarrage'}"><div style="min-width:0;display:flex;flex-direction:column;gap:6px"><span class="org">${esc(orgName(a))}</span><b style="font-size:19px">${esc(d.titre)}</b><span class="muted" style="font-size:14px">${esc(a.programme||'')}</span><span style="display:flex;gap:8px;flex-wrap:wrap">${stPill(d)}${d.id==='d1'?'<span class="pillst">EXEMPLE</span>':''}</span></div>
 <div class="jauge"><span class="demo">COMPLÉTUDE</span><b>${p} %</b><div class="bar"><i style="width:${p}%"></i></div></div><div class="cd" style="align-items:flex-start"><span class="demo">ÉCHÉANCE</span><b class="mono" style="font-size:15px">${e?fmtDate(e):'Sans date fixe'}</b>${e&&days(e)<0?'<span class="st fermee">Dépassée</span>':e?stHTML({k:days(e)<=14?'bientot':'ouverte',w:days(e)===0?"Aujourd'hui":'dans '+days(e)+' jour'+(days(e)>1?'s':'')}):''}</div></a>`;}).join(''):'<div class="empty">Aucun dossier avec ce statut.</div>'}</div>
 ${sv.length?`<form class="newd" id="newd"><b>Monter un nouveau dossier pour</b><select id="newsel" aria-label="Aide">${sv.map(a=>`<option value="${a.id}">${esc(orgName(a))} · ${esc(a.programme.slice(0,60))}</option>`).join('')}</select><button class="btn btn-primary" type="submit">Commencer →</button></form>`:`<div class="newd"><span style="flex:1 1 260px"><b>Monter un nouveau dossier</b><br><span class="muted">Choisissez d'abord une aide, puis « Monter mon dossier ».</span></span><a class="btn btn-primary" href="#resultats">Choisir une aide →</a></div>`}
 ${getD('d1')?'':'<!--'}<button class="linkbtn" id="reset" style="align-self:flex-start;color:var(--sec);font-weight:500;font-size:14px">Remettre l'exemple à zéro</button>${getD('d1')?'':'-->'}</main></div>`;}
function bindDossiers(){const f=document.getElementById('newd');if(f)f.addEventListener('submit',e=>{e.preventDefault();const v=f.querySelector('#newsel').value;if(v)location.hash='nouveau-'+v;});
 document.querySelectorAll('[data-fst]').forEach(b=>b.addEventListener('click',()=>{FST=b.dataset.fst;render(true);}));
 const r=document.getElementById('reset');if(r)r.addEventListener('click',()=>{S.dossiers=[seedDossier(),...S.dossiers.filter(d=>d.id!=='d1')];save();render();});}

/* Parcours pas à pas */
function etapes(d){return [['demarrage','Démarrage'],['questions','Les 8 questions'],...groupes(grille(d)).map(g=>['redaction-'+g[0].id,g.map(s=>s.titre).join(' · ')]),['budget','Budget'],['pieces','Pièces'],['radar','Vérification'],['export','Export']];}
function vDossier(id,tab,sec){
 const d=getD(id);if(!d)return nav('dos')+`<div class="wrap"><p class="empty" style="margin-top:40px">Dossier introuvable. <a href="#dossiers">Mes dossiers</a></p></div>`;
 if(!d.cadre)tab='demarrage';
 const a=DB.aides.find(x=>x.id===d.aide)||{},st=statusOf(a),p=pctOf(d),R=radarOf(d),nb=R.filter(x=>x.niv==='bloquant').length,bt=budgetTotals(d),G=grille(d),GR=groupes(G),F=famOf(d);
 const grp=tab==='redaction'?(GR.find(g=>g.some(s=>s.id===sec))||GR[0]):null,cur=tab==='redaction'?'redaction-'+grp[0].id:tab,E=etapes(d),i=E.findIndex(x=>x[0]===cur);
 const secOk=x=>{const t=(d.txt[x.id]||{}).t||'';return !t.trim()?'':/\[À COMPLÉTER/.test(t)?'part':'ok';},nq=Q8.filter(([k])=>d.q8[k]).length,ns=G.filter(x=>secOk(x)==='ok').length,PM=piecesOf(d).filter(x=>!x.auto),np=PM.filter(x=>pieceOk(d,x)).length,bOk=Math.abs(bt.ecart)<0.005&&bt.ch>0,depo=['déposé','accepté','refusé'].includes(d.statut);
 const T=[['demarrage','Démarrage',!!d.cadre,d.cadre?'Fait':'À faire'],['questions','Questions',nq===Q8.length,`${nq} sur ${Q8.length}`],['redaction','Rédaction',ns===G.length,`${ns} sur ${G.length}`],['budget','Budget',bOk,bOk?'Équilibré':bt.ch?'À équilibrer':'À faire'],['pieces','Pièces',np===PM.length,`${np} sur ${PM.length}`],['radar','Vérification',!nb,nb?`${nb} à régler`:'Rien à régler'],['export','Export',depo,depo?'Déposé':'']];
 let body='';
 if(tab==='demarrage')body=tDemarrage(d);else if(tab==='questions')body=tQuestions(d);else if(tab==='budget')body=tBudget(d);else if(tab==='pieces')body=tPieces(d);else if(tab==='radar')body=tRadar(d,R);else if(tab==='export')body=tExport(d,R);else body=tRedac(d,grp);
 const e=echeance(d),ne=e?days(e):null;
 return `${nav('dos')}<div class="page"><main class="main wrap">
 <div class="dhead"><div class="dtit"><a href="#dossiers" class="back">← Mes dossiers</a><h1>${esc(d.titre)}</h1><a class="dprog" href="#aide-${d.aide}">${esc(orgName(a))} · ${esc(a.programme||'')}</a></div>
 <div class="dmeta"><div class="jauge"><span>Rempli à <b>${p} %</b></span><div class="bar"><i style="width:${p}%"></i></div></div><div class="ech">${e?`<span>Échéance</span><b class="${ne<0?'late':''}">${fmtDate(e).toLowerCase()}${ne<0?' · dépassée':ne<=30?` · ${ne} j`:''}</b>`:'<span>Échéance</span><b>non fixée</b>'}</div></div></div>
 <nav class="etapes" aria-label="Étapes du dossier"><ol>${T.map(([k,l,ok,info],j)=>`<li class="${tab===k?'on':''} ${ok?'fait':''}"><a href="#dossier-${d.id}-${k}" ${tab===k?'aria-current="step"':''}><span class="num">${ok?'✓':j+1}</span><span><b>${l}</b><small>${info}</small></span></a></li>`).join('')}</ol></nav>
 ${tab==='redaction'?`<nav class="secpills" aria-label="Sections à rédiger">${G.map(x=>`<a href="#dossier-${d.id}-redaction-${x.id}" ${x.id===grp[0].id?'class="on" aria-current="true"':''}><span class="dotst ${secOk(x)}"></span>${esc(x.titre)}</a>`).join('')}</nav>`:''}
 ${body}
 ${tab==='demarrage'?'':`<div class="stepnav">${i>0?`<a class="btn btn-secondary" href="#dossier-${d.id}-${E[i-1][0]}">← Retour</a>`:'<span></span>'}<span class="muted saved">Enregistré automatiquement</span>${i<E.length-1?`<a class="btn ${tab==='redaction'&&PROPOSAL&&PROPOSAL.d===d.id&&PROPOSAL.s===grp[0].id?'btn-secondary':'btn-primary'}" href="#dossier-${d.id}-${E[i+1][0]}">Suivant : ${esc(E[i+1][1])} →</a>`:''}</div>`}
 </main></div>`;}

function tDemarrage(d){const a=DB.aides.find(x=>x.id===d.aide)||{},c=d.cadre||{type:'aide',projet:devinerProjet(a),echeance:a.prochaine_date_limite||''},A=d.analyse||{},res=STR().res;
 const fic=(k,l,desc)=>{const x=A[k];return `<div class="prow"><div style="min-width:0"><b>${l}</b><div class="muted" style="font-size:14px;overflow-wrap:anywhere">${x?`${esc(x.name)} · ${x.nbcar?'texte lu : '+x.nbcar.toLocaleString('fr-FR')+' caractères':'texte non lu'}`:desc}</div></div><span class="st ${x?'ouverte':'perm'}">${x?ICON.ouverte+'Ajouté':'Facultatif'}</span><span class="pacts"><label class="btn btn-secondary">${x?'Remplacer':'Choisir un fichier'}<input type="file" hidden accept=".pdf,.docx,.txt,.md" data-afile="${k}"></label></span></div>`;};
 return `<div class="demar"><section class="card2"><h2>Cadrage</h2><p class="muted" style="margin:0">Trois questions pour choisir la bonne méthode et la bonne grille.</p>
 <div class="sgrid"><label class="sfield wide">Nom du dossier<input id="c-titre" value="${esc(d.titre)}" placeholder="Ex. Création 2027 · Les Veilleurs"></label><label class="sfield">Type de dossier<select id="c-type">${TYPES_D.map(([k,l])=>`<option value="${k}" ${k===c.type?'selected':''}>${l}</option>`).join('')}</select></label>
 <label class="sfield">Projet concerné<select id="c-projet">${PROJ_D.map(([k,l])=>`<option value="${k}" ${k===c.projet?'selected':''}>${l}</option>`).join('')}</select></label>
 <label class="sfield">Échéance<input type="date" id="c-ech" value="${esc(c.echeance||'')}"></label>
 <div class="sfield"><span>Grille utilisée</span><span class="muted" style="font-weight:400;min-height:46px;display:flex;align-items:center">${d.aide==='REG-054'?'Grille détaillée de la Région':esc(famOf(d).nom)+' · '+grille(d).length+' sections'}</span></div></div></section>
 <section class="card2"><h2>Analyse <span class="muted" style="font-size:15px;font-weight:500">(facultatif)</span></h2><p class="muted" style="margin:0">Je lis vos textes et je préremplis les réponses que j'y trouve, en citant le document. Ce que je ne trouve pas reste vide et sera marqué [À COMPLÉTER]. Je n'invente rien.</p>
 <label class="sfield wide">Votre texte d'intention<textarea id="a-int" rows="5" placeholder="En quelques lignes : ce que vous voulez faire, pour qui, où, quand, avec qui.">${esc(A.intention||'')}</textarea></label>
 <div class="plist">${fic('fiche','Fiche ou règlement du financeur','Formulaire, critères, règlement : PDF, Word ou texte.')}${fic('presentation','Dossier de présentation existant','Un ancien dossier, une plaquette, un bilan.')}</div>
 ${res.length?`<div class="sfield"><span>Documents de Ma structure à utiliser aussi</span>${res.map(r=>`<label class="sfield check"><input type="checkbox" data-ares="${r.id}" ${(A.res||[]).includes(r.id)?'checked':''}>${esc(r.name)}${r.usage?` <span class="muted" style="font-weight:400">· ${esc(r.usage)}</span>`:''}</label>`).join('')}</div>`:''}
 ${A.fait?`<div class="ok">Dernière analyse : ${A.n} réponse${A.n>1?'s':''} préremplie${A.n>1?'s':''}, à vérifier (chaque réponse reprise indique son document).</div>`:''}
 <div id="amsg" class="muted" hidden></div>
 <div class="acts2"><button class="btn btn-secondary" id="a-skip">Passer l'analyse</button><button class="btn btn-primary" id="a-go">Analyser et continuer →</button></div></section><button class="linkbtn" id="d-suppr" style="align-self:flex-start;color:var(--bord);font-size:14px">Supprimer ce dossier</button></div>`;}

function srcHTML(d,key){return d.src[key]?`<small class="srcnote">Repris de « ${esc(d.src[key])} » : vérifiez.</small>`:'';}
function tQuestions(d){const f=Q8.filter(([k])=>d.q8[k]).length;
 return `<section class="card2"><h2>Les 8 questions qui comptent le plus</h2><p class="muted" style="margin:0">Répondez avec des faits : qui, quoi, où, quand, combien. Vos réponses alimentent toutes les sections du dossier. ${f} sur 8 répondues.</p>
 <div class="q8">${Q8.map(([k,q],j)=>`<label class="sfield" for="q8-${k}"><span><span class="qn">${j+1}</span>${esc(q)}</span><textarea id="q8-${k}" data-q8="${k}" rows="3">${esc(d.q8[k]||'')}</textarea>${srcHTML(d,'q8.'+k)}</label>`).join('')}</div></section>`;}

function hl(t){return esc(t).replace(/\[À COMPLÉTER[^\]]*\]/g,m=>`<span class="hlmark">${m}</span>`).replace(/\n/g,'<br>');}
let PROPOSAL=null;
function tRedac(d,grp){
 return grp.map(s=>{const tx=d.txt[s.id]||{t:'',by:''},r=reponses(d,s),marks=(tx.t.match(/\[À COMPLÉTER[^\]]*\]/g)||[]),P=PROPOSAL&&PROPOSAL.d===d.id&&PROPOSAL.s===s.id?PROPOSAL:null;
 return `<div class="rhead"><h2>${esc(s.titre)}${s.oblig?' <span class="pillst block">OBLIGATOIRE</span>':''}</h2><p class="muted">${esc(s.aide)} <b>Ce que le financeur regarde :</b> ${esc(s.crit||'')}</p></div>
 <div class="redac2" id="sec-${s.id}"><section class="paratge"><div class="ph">${paratgeIcon(24)}<div><h3>1. Répondez</h3><span class="muted">Des faits, même en vrac. Paratge s'en sert pour rédiger.</span></div></div>
 ${s.qs.map(([k,q])=>{const q8=Q8.some(x=>x[0]===k);return `<label>${esc(q)}<textarea data-q="${k}" data-s="${s.id}" rows="2" ${q8?'data-isq8="1"':''}>${esc(r[k]||'')}</textarea>${q8?'<small class="muted">Reprise de l\'étape Questions.</small>':''}${srcHTML(d,(q8?'q8':s.id)+'.'+k)}</label>`;}).join('')}
 <button class="btn btn-secondary" data-gen="${s.id}">${iaOn()?'Rédiger avec mon IA':'Proposer un texte'} →</button>
 ${iaOn()?iaBadge():`<details class="plus"><summary>Rédiger avec une IA</summary><p>Sans IA, Paratge assemble vos réponses. Pour un texte rédigé, <a href="#structure">connectez votre IA</a>, ou <button class="lien" data-copy="${s.id}">copiez la consigne</button> pour la coller ailleurs.</p></details>`}</section>
 <section class="editor"><div class="ph"><h3>2. Votre texte</h3></div>
 ${P&&P.kind==='paratge'?`<div class="proposal" id="prop"><b>Proposition de Paratge</b><span class="muted" style="font-size:14px">${P.ia?'Rédigée par votre IA.':'Assemblée à partir de vos réponses.'}${tx.t.trim()?' Elle remplacera le texte ci-dessous.':''}</span><div>${hl(P.t)}</div><div class="acts"><button class="btn btn-primary" data-acc="${s.id}">Utiliser ce texte</button><button class="btn btn-secondary" data-mod="${s.id}">Utiliser et modifier</button><button class="btn btn-secondary" data-ref="${s.id}">Ignorer</button></div></div>`:''}
 <textarea data-ed="${s.id}" placeholder="Écrivez ici, ou répondez aux questions et cliquez sur « ${iaOn()?'Rédiger avec mon IA':'Proposer un texte'} »." aria-label="Texte de la section ${esc(s.titre)}">${esc(tx.t)}</textarea>
 <div class="edfoot"><span><span data-cnt="${s.id}" class="mono">${tx.t.length}</span> caractères, visez au moins ${s.min}</span><span>${tx.by?'Écrit par '+esc(tx.by):''}</span></div>
 ${marks.length?`<div class="amarks"><b>${marks.length} information${marks.length>1?'s':''} à compléter</b><div class="marks">${marks.map((m,j)=>`<button class="mark" data-mark="${j}" title="Aller à cet endroit du texte">${esc(m.replace('[À COMPLÉTER : ','').replace(']',''))}</button>`).join('')}</div></div>`:''}
 ${tx.t.trim().length>=20?`<button class="btn btn-secondary sm" data-amel="${s.id}" style="align-self:flex-start">Améliorer la rédaction</button>`:''}
 ${P&&P.kind==='style'?`<div class="proposal" id="prop"><b>Améliorer la rédaction</b>${P.notes.length?`<ul class="notes">${P.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:'<p style="margin:0">Rien à signaler selon les règles de style.</p>'}${P.t!==tx.t?`<div>${hl(P.t)}</div>`:''}<div class="acts">${P.t!==tx.t?`<button class="btn btn-secondary" data-acc="${s.id}">Appliquer</button>`:''}<button class="btn btn-secondary" data-ref="${s.id}">Ignorer</button></div><span class="muted" style="font-size:14px">${P.ia?'Réécrit par votre IA : vérifiez que rien n\'a été ajouté.':'Corrections par règles, sans IA.'}</span></div>`:''}
 </section></div>`;}).join('');}

function tBudget(d){const bt=budgetTotals(d),a=DB.aides.find(x=>x.id===d.aide)||{},pl=Number(a.montant_max_eur)||0,ok=Math.abs(bt.ecart)<0.005&&bt.ch>0,B=d.budget,vide=!B.charges.some(x=>x.l||lineTot(x)),pj=(d.cadre||{}).projet||'creation',hasImp=B.charges.some(x=>/imprévu/i.test(x.l));
 const tv=B.tva?` ${B.tva}`:'';
 return `<div class="budget"><div style="display:flex;flex-direction:column;gap:14px;min-width:0">
 ${vide?`<div class="trame"><b>Partir d'une trame de postes · ${esc(lab(PROJ_D,pj))}</b><span class="muted" style="font-size:14px">Je pose les postes habituels de ce type de projet, vides : vous remplissez quantité et prix. Aucun montant n'est inventé.</span><button class="btn btn-secondary sm" id="trame">Poser la trame</button></div>`:''}
 <h2 style="font-size:22px">Charges${tv}</h2><div class="btable"><table><thead><tr><th style="width:44%">POSTE</th><th>QUANTITÉ</th><th>COÛT UNITAIRE</th><th style="text-align:right">TOTAL</th><th></th></tr></thead><tbody>
 ${B.charges.map((x,i)=>`<tr><td class="lib"><input data-c="${i}" data-f="l" value="${esc(x.l)}" placeholder="Ex. cachets de répétition" aria-label="Poste"></td><td data-l="Quantité"><input class="num" data-c="${i}" data-f="q" inputmode="decimal" value="${esc(x.q)}" aria-label="Quantité"></td><td data-l="Coût unitaire"><input class="num" data-c="${i}" data-f="u" inputmode="decimal" value="${esc(x.u)}" aria-label="Coût unitaire"></td><td class="tot" data-l="Total">${eur(lineTot(x)/100)}</td><td><button class="del" data-delc="${i}" aria-label="Supprimer la ligne">×</button></td></tr>`).join('')}
 </tbody><tfoot><tr><td colspan="3">TOTAL DES CHARGES</td><td style="text-align:right">${eur(bt.ch)}</td><td></td></tr>${bt.nat?`<tr class="nat"><td colspan="3">Contributions volontaires en nature (86)</td><td style="text-align:right">${eur(bt.nat)}</td><td></td></tr>`:''}</tfoot></table></div>
 <div class="addrow"><button class="addl" id="addc">+ Ajouter une charge</button>${!hasImp&&bt.ch>0?`<button class="addl" id="addimp">+ Ligne « Imprévus » (4 % = ${eur(Math.round(bt.ch*4)/100)})</button>`:''}</div>
 <h2 style="font-size:22px;margin-top:10px">Produits${tv}</h2><div class="btable"><table><thead><tr><th style="width:50%">FINANCEUR OU RECETTE</th><th>STATUT</th><th style="text-align:right">MONTANT</th><th></th></tr></thead><tbody>
 ${B.produits.map((x,i)=>`<tr class="${x.aide?'aide':''}"><td class="lib"><input data-p="${i}" data-f="l" value="${esc(x.l)}" aria-label="Financeur"></td><td data-l="Statut"><select data-p="${i}" data-f="s" aria-label="Statut">${['confirmé','sollicité','escompté'].map(o=>`<option ${o===x.s?'selected':''}>${o}</option>`).join('')}</select></td><td data-l="Montant"><input class="num" data-p="${i}" data-f="m" inputmode="decimal" value="${esc(x.m)}" aria-label="Montant"></td><td>${x.aide?'':`<button class="del" data-delp="${i}" aria-label="Supprimer la ligne">×</button>`}</td></tr>`).join('')}
 </tbody><tfoot><tr><td colspan="2">TOTAL DES PRODUITS</td><td style="text-align:right">${eur(bt.pr)}</td><td></td></tr>${bt.nat?`<tr class="nat"><td colspan="2">Contributions volontaires en nature (87)</td><td style="text-align:right">${eur(bt.nat)}</td><td></td></tr>`:''}</tfoot></table></div><button class="addl" id="addp">+ Ajouter un produit</button>
 <h2 style="font-size:22px;margin-top:10px">Contributions volontaires en nature</h2><p class="muted" style="margin:0;font-size:14px">Bénévolat (heures × taux horaire retenu), mises à disposition, dons, mécénat de compétences. Inscrites pour le même montant en charges (86) et en produits (87), sous le total en numéraire.</p>
 <div class="btable"><table><thead><tr><th style="width:36%">CONTRIBUTION</th><th>TYPE</th><th>QUANTITÉ</th><th>VALEUR UNITAIRE</th><th style="text-align:right">TOTAL</th><th></th></tr></thead><tbody>
 ${B.nature.map((x,i)=>`<tr><td class="lib"><input data-n="${i}" data-f="l" value="${esc(x.l)}" placeholder="Ex. bénévoles à l'accueil (heures)" aria-label="Contribution"></td><td data-l="Type"><select data-n="${i}" data-f="t" aria-label="Type">${NAT_T.map(o=>`<option ${o===x.t?'selected':''}>${o}</option>`).join('')}</select></td><td data-l="Quantité"><input class="num" data-n="${i}" data-f="q" inputmode="decimal" value="${esc(x.q)}" aria-label="Quantité"></td><td data-l="Valeur unitaire"><input class="num" data-n="${i}" data-f="u" inputmode="decimal" value="${esc(x.u)}" aria-label="Valeur unitaire"></td><td class="tot" data-l="Total">${eur(lineTot(x)/100)}</td><td><button class="del" data-deln="${i}" aria-label="Supprimer la ligne">×</button></td></tr>`).join('')||'<tr><td colspan="6" class="muted">Aucune contribution en nature pour l\'instant.</td></tr>'}
 </tbody></table></div><button class="addl" id="addn">+ Ajouter une contribution en nature</button></div>
 <aside class="bsum"><div style="display:flex;gap:10px;align-items:center">${paratgeIcon(22)}<b style="font-family:var(--f-display);font-weight:800;font-stretch:112%;letter-spacing:-.04em;font-size:20px">Équilibre</b></div>
 <label class="sfield">Montants<select id="tva"><option value="" ${!B.tva?'selected':''}>HT ou TTC ? À préciser</option><option value="HT" ${B.tva==='HT'?'selected':''}>HT (la structure récupère la TVA)</option><option value="TTC" ${B.tva==='TTC'?'selected':''}>TTC (la structure ne récupère pas la TVA)</option></select></label>
 <div class="row"><span>Total des charges</span><b>${eur(bt.ch)}</b></div><div class="row"><span>Total des produits</span><b>${eur(bt.pr)}</b></div>
 <div class="verdict ${ok?'ok':'ko'}">${ok?'Budget équilibré au centime.':bt.ch===0?'Saisissez vos charges.':`Écart de ${eur(Math.abs(bt.ecart))} : il manque ${bt.ecart<0?'des produits':'des charges'}.`}</div>
 <hr style="border:0;border-top:1px solid var(--rule);width:100%"><span class="demo">CHIFFRES CLÉS</span>
 <div class="row"><span>Budget total</span><b>${eur(bt.ch)}</b></div>
 <div class="row"><span>Ressources propres</span><b>${pct(bt.propres,bt.pr)} %</b></div>
 <div class="row"><span>Fonds publics</span><b>${pct(bt.publics,bt.pr)} %</b></div>
 <div class="row"><span>Aide demandée</span><b>${eur(bt.aide)} · ${pct(bt.aide,bt.ch)} %</b></div>
 ${pl?`<div class="row"><span>Plafond du dispositif</span><b>${eur(pl)}</b></div>${bt.aide>pl?'<div class="verdict ko">Au-dessus du plafond.</div>':''}`:''}
 <div class="row"><span>Recettes confirmées</span><b>${eur(bt.conf)}</b></div>
 ${bt.nat?`<div class="row"><span>Avec les contributions en nature</span><b>${eur(bt.ch+bt.nat)}</b></div>`:''}
 <p class="muted" style="margin:0;font-size:14px">Tous les totaux sont calculés par l'appli, jamais par l'IA.</p></aside></div>`;}

function tPieces(d){const P=piecesOf(d),bt=budgetTotals(d),G=grille(d),redOk=G.every(s=>{const t=(d.txt[s.id]||{}).t||'';return t.trim()&&!/\[À COMPLÉTER/.test(t);});
 return `<p class="muted" style="margin:0">Les pièces demandées par ce financeur. Celles que Bòrd Sub fabrique, et celles déposées dans Ma structure, se cochent toutes seules.</p><div class="plist">${P.map(p=>{
 if(p.auto==='ref')return `<div class="prow"><div style="min-width:0"><b>${esc(p.l)}</b><div class="muted" style="font-size:14px">La base ne donne pas la liste complète : vérifiez-la sur la fiche ou le règlement du financeur. Ci-dessous, les pièces courantes.</div></div><span class="st perm">${ICON.perm||''}À vérifier</span>${p.url?`<a class="btn btn-secondary" href="${esc(p.url)}" target="_blank" rel="noopener">Ouvrir la fiche ↗</a>`:'<span></span>'}</div>`;
 if(p.auto){const ok=p.auto==='budget'?Math.abs(bt.ecart)<0.005&&bt.ch>0:redOk;return `<div class="prow"><div><b>${esc(p.l)}</b><div class="muted" style="font-size:14px">Fabriquée par Bòrd Sub depuis ${p.auto==='budget'?'l\'onglet Budget':'la rédaction'}.</div></div><span class="st ${ok?'ouverte':'bientot'}">${ok?ICON.ouverte+'Prête':ICON.bientot+'À terminer'}</span><a class="btn btn-secondary" href="#dossier-${d.id}-${p.auto==='budget'?'budget':'redaction'}">Ouvrir</a></div>`;}
 const doc=docFor(p.l);if(doc)return `<div class="prow"><div style="min-width:0"><b>${esc(p.l)}</b><div class="muted" style="font-size:14px;overflow-wrap:anywhere">Dans Ma structure : ${esc(doc.name)}, déposé le ${frDate(doc.date)}.</div></div><span class="st ouverte">${ICON.ouverte}Fournie</span><a class="btn btn-secondary" href="#structure">Voir</a></div>`;
 const ok=d.pieces[p.l]==='ok';return `<div class="prow"><div><b>${esc(p.l)}</b><div class="muted" style="font-size:14px">${ok?'Cochée pour ce dossier.':'À ajouter, de préférence dans Ma structure.'}</div></div><span class="st ${ok?'ouverte':'fermee'}">${ok?ICON.ouverte+'Fournie':ICON.fermee+'Manquante'}</span><button class="btn btn-secondary" data-piece="${esc(p.l)}">${ok?'Décocher':'Cocher comme fournie'}</button></div>`;}).join('')}</div>`;}

function tRadar(d,R){const groups=[['bloquant','Bloquant','À corriger avant le dépôt'],['couteux','Coûteux','Peut faire perdre des points'],['finition','Finition','Pour un dossier plus convaincant']];
 return `<div style="display:flex;gap:12px;align-items:center">${radarIcon}<div><b style="font-family:var(--f-display);font-weight:800;font-stretch:112%;letter-spacing:-.04em;font-size:22px">Radar · ce qui coince</b><div class="muted" style="font-size:14px">Radar relit tout le dossier comme le lecteur, et prévient. Il ne modifie rien.</div></div></div>${savoirHTML()}
 <div class="radar">${groups.map(([k,l,s])=>{const it=R.filter(x=>x.niv===k);return `<div class="rgroup"><h2>${l} <span class="demo">${it.length} · ${s.toUpperCase()}</span></h2>${it.length?it.map(x=>`<div class="ritem ${k}"><div><b>${esc(x.txt)}</b><p>${esc(x.why)}</p></div><a class="btn btn-secondary" href="${x.go==='structure'?'#structure':'#dossier-'+d.id+'-'+x.go}">Corriger →</a></div>`).join(''):'<p class="muted" style="margin:0">Rien à signaler.</p>'}</div>
 <div class="card2"><h2>Relecture approfondie</h2><p class="muted" style="margin:0">Les points ci-dessous viennent de règles fixes. Votre IA peut relire tout le dossier comme un instructeur : critères de la grille sans réponse, chiffres qui se contredisent, affirmations sans preuve.</p>${iaOn()?`<button class="btn btn-secondary sm" id="relire" style="align-self:flex-start">${d.relecture?'Relire à nouveau':'Lancer la relecture par l\'IA'}</button>`:'<div class="acts2" style="justify-content:flex-start"><a href="#structure" class="btn btn-secondary sm">Connecter mon IA</a><button class="btn btn-secondary sm" id="copyrel">Copier la consigne de relecture</button></div>'}${d.relecture?`<div class="relecture"><span class="demo">RELECTURE DU ${esc(new Date(d.relecture.date).toLocaleString('fr-FR'))} · ${esc(d.relecture.modele||'')}</span><div>${esc(d.relecture.texte).replace(/\n/g,'<br>')}</div></div>`:''}</div>`;}).join('')}</div>`;}

/* Export : fiche dispositif, correspondance, manques, actions */
function correspondance(d){const G=grille(d),F=famOf(d),tx=allText(d)+'\n'+(d.q8.transversaux||'')+'\n'+(SF().vhss||'');
 const rows=G.map(s=>{const t=(d.txt[s.id]||{}).t||'';return {crit:s.crit,sec:s.titre,st:!t.trim()?'vide':/\[À COMPLÉTER/.test(t)?'à compléter':'traité'};});
 F.transv.forEach(k=>{const [l,re]=TRANSV[k];rows.push({crit:l,sec:G.some(s=>s.id==='transversaux')?'Critères transversaux':'Dans le texte',st:re.test(tx)||(k==='vhss'&&SF().vhss)?'traité':'à compléter'});});return rows;}
function manques(d){const out=[];for(const s of grille(d)){const t=(d.txt[s.id]||{}).t||'';if(!t.trim())out.push(`« ${s.titre} » : section vide`);for(const m of t.match(/\[À COMPLÉTER[^\]]*\]/g)||[])out.push(`« ${s.titre} » : ${m.replace('[À COMPLÉTER : ','').replace(']','')}`);}
 const pm=piecesOf(d).filter(p=>!p.auto&&!pieceOk(d,p)).map(p=>p.l);return {txt:out,pieces:pm};}
function actionsFortes(d){const a=DB.aides.find(x=>x.id===d.aide)||{},F=famOf(d),bt=budgetTotals(d),out=[],G=grille(d),tx=allText(d)+'\n'+(d.q8.transversaux||'');
 if(F.pub||/conseiller|chargé|échange/i.test((a.mode_depot||'')+(a.notes||'')))out.push(`Appeler le chargé de mission ${esc(orgName(a))} avant le dépôt, pour valider l'éligibilité et connaître les priorités du moment.${a.notes?' '+esc(a.notes):''}`);
 if(!d.budget.produits.some(x=>!x.aide&&x.s==='confirmé'))out.push('Obtenir une lettre ou un courriel d\'engagement d\'un partenaire, pour faire passer une recette de « sollicité » à « confirmé ».');
 const miss=F.transv.filter(k=>!TRANSV[k][1].test(tx)&&!(k==='vhss'&&SF().vhss)).map(k=>TRANSV[k][0].toLowerCase());if(miss.length)out.push(`Écrire ce qui est déjà fait sur ${miss.join(', ')}, avec une date pour la suite : une action réelle vaut mieux qu'une intention.`);
 const besoin=(d.txt.projet||{}).t||'';if(!/\d/.test(besoin))out.push('Appuyer le besoin sur un chiffre sourcé (étude du secteur, enquête auprès de vos publics ou des artistes).');
 const n=manques(d).txt.length;if(n)out.push(`Compléter les ${n} manque${n>1?'s':''} listé${n>1?'s':''} ci-dessus.`);
 return out.slice(0,3);}
function ficheDispositif(a){const F=FAM[famille(a)];return [['Financeur',orgName(a)+' · famille '+F.nom],['Dispositif',a.programme],['Pour qui',a.beneficiaires],['Conditions',a.conditions_cles],['Montant',a.montant_resume],['Plafond',a.montant_max_eur?eur(Number(a.montant_max_eur)):''],['Pièces',a.pieces_a_fournir],['Calendrier',a.calendrier],['Dépôt',a.mode_depot],['Lien officiel',a.url_officielle],['Base vérifiée le',(a.date_derniere_verification||'').split('-').reverse().join('/')]].filter(x=>x[1]);}
function tExport(d,R){const nb=R.filter(x=>x.niv==='bloquant').length,a=DB.aides.find(x=>x.id===d.aide)||{},C=correspondance(d),M=manques(d),A=actionsFortes(d);
 return `${nb?`<div class="verdict ko">Encore ${nb} point${nb>1?'s':''} bloquant${nb>1?'s':''}. <a href="#dossier-${d.id}-radar">Voir la vérification →</a> Vous pouvez exporter un brouillon.</div>`:'<div class="verdict ok">Le dossier est complet. Vous pouvez l\'exporter et le déposer.</div>'}
 <div class="exp"><div class="box"><b>Dossier complet (PDF)</b><span class="muted" style="font-size:14px">Mise en page A4 à la charte : dossier, budget, fiche dispositif, correspondance, manques. Choisissez « Enregistrer en PDF » dans la fenêtre d'impression.</span><button class="btn btn-primary" id="pdf">Exporter en PDF</button></div>
 <div class="box"><b>Texte éditable</b><span class="muted" style="font-size:14px">Le même contenu en texte simple (.md), à coller dans un formulaire en ligne ou un traitement de texte.</span><button class="btn btn-secondary" id="md">Télécharger (.md)</button></div>
 <div class="box"><b>Portail de dépôt</b><span class="muted" style="font-size:14px">${esc(a.mode_depot||'Voir la fiche officielle.')}</span>${a.url_officielle?`<a class="btn btn-secondary" href="${esc(a.url_officielle)}" target="_blank" rel="noopener">Ouvrir le portail du financeur ↗</a>`:''}</div>
 <div class="box"><b>Après le dépôt</b><span class="muted" style="font-size:14px">Notez le dépôt, puis la réponse.</span><div class="acts2"><button class="btn btn-secondary" id="depose">${['déposé','accepté','refusé'].includes(d.statut)?'Déposé le '+esc(d.depose||'')+' · annuler':'Marquer comme déposé'}</button>${['déposé','accepté','refusé'].includes(d.statut)?`<button class="btn btn-secondary" data-rep="accepté" aria-pressed="${d.statut==='accepté'}">Accepté</button><button class="btn btn-secondary" data-rep="refusé" aria-pressed="${d.statut==='refusé'}">Refusé</button>`:''}</div></div></div>
 <section class="card2"><h2>Les actions qui renforceraient le plus le dossier</h2><ol class="actl">${A.map(x=>`<li>${x}</li>`).join('')||'<li>Rien d\'urgent : relisez une dernière fois avec le Radar.</li>'}</ol></section>
 <section class="card2"><h2>Fiche dispositif</h2><dl class="fiche">${ficheDispositif(a).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${/^https?:/.test(v)?`<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>`:esc(v)}</dd>`).join('')}</dl></section>
 <section class="card2"><h2>Correspondance critères → sections</h2><div class="btable"><table><thead><tr><th>CE QUE LE FINANCEUR REGARDE</th><th>SECTION</th><th>STATUT</th></tr></thead><tbody>${C.map(r=>`<tr><td>${esc(r.crit)}</td><td>${esc(r.sec)}</td><td><span class="st ${r.st==='traité'?'ouverte':r.st==='vide'?'fermee':'bientot'}">${r.st==='traité'?ICON.ouverte:r.st==='vide'?ICON.fermee:ICON.bientot}${esc(r.st)}</span></td></tr>`).join('')}</tbody></table></div></section>
 <section class="card2"><h2>À compléter et pièces manquantes</h2>${M.txt.length?`<ul>${M.txt.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="muted" style="margin:0">Aucune marque [À COMPLÉTER].</p>'}${M.pieces.length?`<p style="margin:0"><b>Pièces manquantes :</b> ${M.pieces.map(esc).join(', ')}.</p>`:'<p class="muted" style="margin:0">Toutes les pièces sont fournies.</p>'}</section>`;}

/* Rendu imprimable (PDF) et texte (.md) */
function dossierHTML(d){const a=DB.aides.find(x=>x.id===d.aide)||{},bt=budgetTotals(d),f=SF(),G=grille(d),C=correspondance(d),M=manques(d),A=actionsFortes(d),tv=d.budget.tva?` (${d.budget.tva})`:'';
 const tr=(l,v,c='')=>`<tr class="${c}"><td>${esc(l)}</td><td class="m">${v}</td></tr>`;
 return `<section class="pcover"><div class="pfilet"><i></i><i></i><i></i><i></i><i></i></div><div class="psur">${esc(lab(TYPES_D,(d.cadre||{}).type)||'Dossier')} · ${esc(orgName(a))}</div><h1>${esc(d.titre)}</h1><p class="psous">${esc(a.programme||'')}</p>
 <dl><dt>Porteur</dt><dd>${esc(f.nom||MK('nom de la structure'))}</dd><dt>Montant sollicité</dt><dd>${eur(bt.aide)}</dd><dt>Budget total</dt><dd>${eur(bt.ch)}${tv}</dd><dt>Contact</dt><dd>${esc([f.contact_nom||f.rep_nom,f.contact_email||f.email,f.contact_tel||f.tel].filter(Boolean).join(' · ')||MK('contact'))}</dd></dl></section>
 ${G.map((s,j)=>`<section class="psec"><span class="pnum">${String(j+1).padStart(2,'0')}</span><h2>${esc(s.titre)}</h2>${((d.txt[s.id]||{}).t||'').trim()?hl(d.txt[s.id].t).replace(/(<br>){2,}/g,'</p><p>').replace(/^/,'<p>')+'</p>':`<p>${hl(MK('section à rédiger'))}</p>`}</section>`).join('')}
 <section class="psec"><span class="pnum">${String(G.length+1).padStart(2,'0')}</span><h2>Budget prévisionnel${tv}</h2><div class="pbud"><table class="ptab"><thead><tr><th>Charges</th><th class="m">Montant</th></tr></thead><tbody>${d.budget.charges.filter(x=>x.l||lineTot(x)).map(x=>tr(x.l+(cents(x.q)&&cents(x.u)?` (${String(x.q)} × ${eur(cents(x.u)/100)})`:''),eur(lineTot(x)/100))).join('')}${tr('Total des charges',eur(bt.ch),'tot')}${bt.nat?tr('Contributions en nature (86)',eur(bt.nat)):''}</tbody></table>
 <table class="ptab"><thead><tr><th>Produits</th><th class="m">Montant</th></tr></thead><tbody>${d.budget.produits.map(x=>tr(`${x.l} · ${x.s}`,eur(cents(x.m)/100))).join('')}${tr('Total des produits',eur(bt.pr),'tot')}${bt.nat?tr('Contributions en nature (87)',eur(bt.nat)):''}</tbody></table></div>
 <div class="pkpi"><div><b>${eur(bt.ch)}</b><span>budget total</span></div><div><b>${pct(bt.propres,bt.pr)} %</b><span>ressources propres</span></div><div><b>${pct(bt.aide,bt.ch)} %</b><span>part de l'aide demandée</span></div></div></section>
 <section class="psec"><h2>Fiche dispositif</h2><table class="ptab"><tbody>${ficheDispositif(a).map(([k,v])=>`<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
 <h2>Correspondance critères → sections</h2><table class="ptab"><thead><tr><th>Critère</th><th>Section</th><th>Statut</th></tr></thead><tbody>${C.map(r=>`<tr><td>${esc(r.crit)}</td><td>${esc(r.sec)}</td><td>${esc(r.st)}</td></tr>`).join('')}</tbody></table>
 <h2>À compléter</h2>${M.txt.length?`<ul>${M.txt.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p>Aucune marque [À COMPLÉTER].</p>'}<p><b>Pièces manquantes :</b> ${M.pieces.length?M.pieces.map(esc).join(', '):'aucune'}.</p>
 <h2>Actions qui renforceraient le dossier</h2><ol>${A.map(x=>`<li>${x}</li>`).join('')}</ol></section>`;}
function dossierMD(d){const a=DB.aides.find(x=>x.id===d.aide)||{},bt=budgetTotals(d),G=grille(d),M=manques(d);
 return `# ${d.titre}\n${orgName(a)} · ${a.programme||''}\nMontant sollicité : ${eur(bt.aide)} · Budget total : ${eur(bt.ch)}${d.budget.tva?' '+d.budget.tva:''}\n\n`+G.map(s=>`## ${s.titre}\n\n${((d.txt[s.id]||{}).t||MK('section à rédiger')).trim()}\n`).join('\n')+
 `\n## Budget\n\n| Charges | Montant |\n|---|---:|\n${d.budget.charges.filter(x=>x.l||lineTot(x)).map(x=>`| ${x.l} (${x.q} × ${x.u}) | ${eur(lineTot(x)/100)} |`).join('\n')}\n| **Total** | **${eur(bt.ch)}** |\n\n| Produits | Statut | Montant |\n|---|---|---:|\n${d.budget.produits.map(x=>`| ${x.l} | ${x.s} | ${eur(cents(x.m)/100)} |`).join('\n')}\n| **Total** | | **${eur(bt.pr)}** |\n${bt.nat?`\nContributions volontaires en nature : ${eur(bt.nat)} en charges (86) et en produits (87).\n`:''}`+
 `\n## Fiche dispositif\n\n${ficheDispositif(a).map(([k,v])=>`- ${k} : ${v}`).join('\n')}\n\n## Correspondance\n\n${correspondance(d).map(r=>`- ${r.crit} → ${r.sec} : ${r.st}`).join('\n')}\n\n## À compléter\n\n${M.txt.map(x=>'- '+x).join('\n')||'- rien'}\n- Pièces manquantes : ${M.pieces.join(', ')||'aucune'}\n\n## Actions prioritaires\n\n${actionsFortes(d).map((x,i)=>`${i+1}. ${x.replace(/<[^>]+>/g,'')}`).join('\n')}\n`;}
function imprimer(d){let p=document.getElementById('print');if(!p){p=document.createElement('div');p.id='print';document.body.appendChild(p);}p.innerHTML=dossierHTML(d);const t=document.title;document.title=d.titre;setTimeout(()=>{window.print();document.title=t;},50);}
function telecharger(nom,txt,type='text/markdown;charset=utf-8'){const u=URL.createObjectURL(new Blob([txt],{type}));const l=document.createElement('a');l.href=u;l.download=nom;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);}

function bindDossier(id,tab,sec){const d=getD(id);if(!d)return;if(!d.cadre)tab='demarrage';const touch=()=>{d.maj=new Date().toISOString().slice(0,10);if(d.statut==='brouillon')d.statut='en cours';save();};
 if(tab==='demarrage'){const a=DB.aides.find(x=>x.id===d.aide)||{};const lire=()=>{d.analyse.intention=document.getElementById('a-int').value;d.cadre={type:document.getElementById('c-type').value,projet:document.getElementById('c-projet').value,echeance:document.getElementById('c-ech').value};save();};
  ['c-type','c-projet','c-ech','a-int'].forEach(k=>document.getElementById(k).addEventListener('change',()=>{lire();if(k!=='a-int')render(true);}));document.getElementById('a-int').addEventListener('input',()=>{d.analyse.intention=document.getElementById('a-int').value;save();});
  document.querySelectorAll('[data-afile]').forEach(i=>i.addEventListener('change',async()=>{const f=i.files[0];if(!f)return;const m=document.getElementById('amsg');m.hidden=false;m.textContent='Lecture du fichier…';const texte=await extraireTexte(f),oid=newId();const old=d.analyse[i.dataset.afile];if(old)await IDB.del(old.id).catch(()=>{});await IDB.put({id:oid,kind:'dossier',name:f.name,type:f.type,size:f.size,date:new Date().toISOString(),blob:f,texte});lire();d.analyse[i.dataset.afile]={id:oid,name:f.name,nbcar:texte?texte.length:0};save();render(true);}));
  document.querySelectorAll('[data-ares]').forEach(c=>c.addEventListener('change',()=>{const s=new Set(d.analyse.res||[]);c.checked?s.add(c.dataset.ares):s.delete(c.dataset.ares);d.analyse.res=[...s];save();}));
  document.getElementById('a-skip').addEventListener('click',()=>{lire();location.hash=`dossier-${d.id}-questions`;});
  document.getElementById('a-go').addEventListener('click',async()=>{lire();const m=document.getElementById('amsg');m.hidden=false;m.textContent=iaOn()?'Analyse par l\'IA en cours… (jusqu\'à une minute)':'Analyse en cours…';const b=document.getElementById('a-go');b.disabled=true;let n;if(iaOn()){try{n=await analyserIA(d);}catch(e){alert((e.message||'Erreur')+' Je fais une analyse simple à la place.');n=await analyser(d);}}else n=await analyser(d);toast(n?`${n} réponse${n>1?'s':''} préremplie${n>1?'s':''} depuis vos documents : vérifiez-les.`:'Rien à reprendre dans ces textes : les questions restent à remplir.');location.hash=`dossier-${d.id}-questions`;});}
 if(tab==='demarrage'){const ti=document.getElementById('c-titre');ti.addEventListener('input',()=>{if(ti.value.trim()){d.titre=ti.value.trim();save();document.querySelector('.dtit h1').textContent=d.titre;}});ti.addEventListener('blur',()=>{ti.value=d.titre;});
  document.getElementById('d-suppr').addEventListener('click',()=>{const k=S.dossiers.indexOf(d);S.dossiers.splice(k,1);save();location.hash='dossiers';toast('Dossier supprimé.',()=>{S.dossiers.splice(k,0,d);save();render(true);});});}
 if(tab==='questions')document.querySelectorAll('[data-q8]').forEach(q=>q.addEventListener('input',()=>{d.q8[q.dataset.q8]=q.value.trim();delete d.src['q8.'+q.dataset.q8];touch();}));
 if(tab==='redaction'){
  document.querySelectorAll('[data-ed]').forEach(ed=>{const sid=ed.dataset.ed;ed.addEventListener('input',()=>{d.txt[sid]={t:ed.value,by:'vous'};document.querySelector(`[data-cnt="${sid}"]`).textContent=ed.value.length;touch();});ed.addEventListener('change',renderDoux);});
  document.querySelectorAll('[data-q]').forEach(q=>q.addEventListener('input',()=>{const k=q.dataset.q,sid=q.dataset.s;if(q.dataset.isq8){d.q8[k]=q.value.trim();delete d.src['q8.'+k];}else{d.rep[sid]=d.rep[sid]||{};d.rep[sid][k]=q.value.trim();delete d.src[sid+'.'+k];}touch();}));
  const S_=sid=>grille(d).find(x=>x.id===sid);
  document.querySelectorAll('[data-gen]').forEach(b=>b.addEventListener('click',async()=>{const s=S_(b.dataset.gen);if(iaOn()){const t=await occupe(b,'Paratge rédige…',()=>paratgeIA(d,s));if(t==null)return;PROPOSAL={d:d.id,s:s.id,kind:'paratge',t,ia:true};}else PROPOSAL={d:d.id,s:s.id,kind:'paratge',t:s.tpl(reponses(d,s),d,budgetTotals(d))};render(true);versProp();}));
  document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{const s=S_(b.dataset.copy);const ok=await copier(paratgePrompt(d,s)+`\n\nRédige maintenant le texte de la section « ${s.titre} ». Chaque information manquante reste marquée [À COMPLÉTER : …].`);b.textContent=ok?'Consigne copiée : collez-la dans votre IA':'Copie impossible';}));
  document.querySelectorAll('[data-amel]').forEach(b=>b.addEventListener('click',async()=>{const s=S_(b.dataset.amel),t=(d.txt[s.id]||{}).t||'',r=ameliorer(t);let v=r.v,ia=false;if(iaOn()){const x=await occupe(b,'Réécriture en cours…',()=>ameliorerIA(d,s,t));if(x==null)return;v=x;ia=true;}PROPOSAL={d:d.id,s:s.id,kind:'style',t:v,notes:r.notes,ia};render(true);versProp();}));
  const versProp=()=>{const p=document.getElementById('prop');if(p)p.scrollIntoView({block:'center'});};
  document.querySelectorAll('[data-mark]').forEach(b=>b.addEventListener('click',()=>{const ed=document.querySelector('[data-ed]'),m=[...ed.value.matchAll(/\[À COMPLÉTER[^\]]*\]/g)][+b.dataset.mark];if(!m)return;ed.focus();ed.setSelectionRange(m.index,m.index+m[0].length);}));
  document.querySelectorAll('[data-acc]').forEach(b=>b.addEventListener('click',()=>{const sid=b.dataset.acc,av=d.txt[sid];d.txt[sid]={t:PROPOSAL.t,by:PROPOSAL.kind==='style'?'vous, rédaction améliorée':'Paratge, accepté par vous'};PROPOSAL=null;touch();render(true);if(av&&av.t.trim())toast('Texte remplacé.',()=>{d.txt[sid]=av;touch();render(true);});}));
  document.querySelectorAll('[data-mod]').forEach(b=>b.addEventListener('click',()=>{const sid=b.dataset.mod;d.txt[sid]={t:PROPOSAL.t,by:'Paratge, modifié par vous'};PROPOSAL=null;touch();render(true);setTimeout(()=>{const e=document.querySelector(`[data-ed="${sid}"]`);if(e)e.focus();},30);}));
  document.querySelectorAll('[data-ref]').forEach(b=>b.addEventListener('click',()=>{PROPOSAL=null;render(true);}));}
 if(tab==='budget'){const B=d.budget;document.querySelectorAll('[data-c],[data-p],[data-n]').forEach(inp=>inp.addEventListener('change',()=>{const arr=inp.dataset.c!=null?B.charges:inp.dataset.p!=null?B.produits:B.nature,i=+(inp.dataset.c??inp.dataset.p??inp.dataset.n),f=inp.dataset.f;let v=inp.value;if(['q','u','m'].includes(f))v=v.trim()===''?'':Number(String(v).replace(/\s/g,'').replace(',','.'))||0;arr[i][f]=v;touch();renderDoux();}));
  document.querySelectorAll('[data-delc]').forEach(b=>b.addEventListener('click',()=>{const k=+b.dataset.delc,x=B.charges.splice(k,1)[0];touch();render(true);toast('Ligne supprimée.',()=>{B.charges.splice(k,0,x);touch();render(true);});}));
  document.querySelectorAll('[data-delp]').forEach(b=>b.addEventListener('click',()=>{const k=+b.dataset.delp,x=B.produits.splice(k,1)[0];touch();render(true);toast('Ligne supprimée.',()=>{B.produits.splice(k,0,x);touch();render(true);});}));
  document.querySelectorAll('[data-deln]').forEach(b=>b.addEventListener('click',()=>{const k=+b.dataset.deln,x=B.nature.splice(k,1)[0];touch();render(true);toast('Ligne supprimée.',()=>{B.nature.splice(k,0,x);touch();render(true);});}));
  document.getElementById('addc').addEventListener('click',()=>{B.charges.push({l:'',q:'',u:''});touch();render(true);document.querySelector(`[data-c="${B.charges.length-1}"]`).focus();});
  document.getElementById('addp').addEventListener('click',()=>{B.produits.push({l:'',m:0,s:'sollicité'});touch();render(true);document.querySelector(`[data-p="${B.produits.length-1}"]`).focus();});
  document.getElementById('addn').addEventListener('click',()=>{B.nature.push({l:'',t:'Bénévolat',q:'',u:''});touch();render(true);document.querySelector(`[data-n="${B.nature.length-1}"]`).focus();});
  const im=document.getElementById('addimp');if(im)im.addEventListener('click',()=>{const t=budgetTotals(d).ch;B.charges.push({l:'Imprévus (4 % des charges)',q:1,u:Math.round(t*4)/100});touch();render(true);});
  const tr=document.getElementById('trame');if(tr)tr.addEventListener('click',()=>{B.charges=(TRAMES[(d.cadre||{}).projet]||TRAMES.creation).map(l=>({l,q:'',u:''}));touch();render(true);});
  document.getElementById('tva').addEventListener('change',e=>{B.tva=e.target.value;touch();render(true);});}
 if(tab==='radar'){const cr=document.getElementById('copyrel');if(cr)cr.addEventListener('click',async()=>{const ok=await copier(relecturePrompt(d));cr.textContent=ok?'Consigne copiée':'Copie impossible';});const rl=document.getElementById('relire');if(rl)rl.addEventListener('click',async()=>{const t=await occupe(rl,'Relecture en cours… (jusqu\'à deux minutes)',()=>relectureIA(d));if(t==null)return;d.relecture={texte:t,date:new Date().toISOString(),modele:iaNom()};save();render(true);});}
 if(tab==='pieces')document.querySelectorAll('[data-piece]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.piece;d.pieces[k]=d.pieces[k]==='ok'?'':'ok';touch();render(true);}));
 if(tab==='export'){document.getElementById('pdf').addEventListener('click',()=>imprimer(d));document.getElementById('md').addEventListener('click',()=>telecharger((d.titre.replace(/[^\wÀ-ÿ -]+/g,'').trim()||'dossier')+'.md',dossierMD(d)));
  const dp=document.getElementById('depose');if(dp)dp.addEventListener('click',()=>{if(['déposé','accepté','refusé'].includes(d.statut)){d.statut='en cours';d.depose='';}else{d.statut='déposé';d.depose=new Date().toLocaleDateString('fr-FR');}save();render(true);});
  document.querySelectorAll('[data-rep]').forEach(b=>b.addEventListener('click',()=>{d.statut=d.statut===b.dataset.rep?'déposé':b.dataset.rep;save();render(true);}));}
}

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
document.addEventListener('change',e=>{const i=e.target.closest('[data-coche]');if(!i)return;S.coches=S.coches||{};if(i.checked)S.coches[i.dataset.coche]=1;else delete S.coches[i.dataset.coche];save();});
// Retrouver le champ actif après un nouveau dessin
function reperer(){const e=document.activeElement;if(!e||e===document.body||!document.getElementById('app').contains(e))return null;const at=[...e.attributes].filter(a=>a.name==='id'||a.name.startsWith('data-'));if(!at.length)return null;
 let sel=null;try{sel=[e.selectionStart,e.selectionEnd];}catch(_){}return {q:e.tagName.toLowerCase()+at.map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join(''),sel,st:e.scrollTop};}
function retrouver(m){if(!m)return;const e=document.querySelector('#app '+m.q);if(!e)return;e.focus({preventScroll:true});if(m.sel&&m.sel[0]!=null)try{e.setSelectionRange(m.sel[0],m.sel[1]);}catch(_){}e.scrollTop=m.st;}

/* ---------- Routeur ---------- */
function render(keepScroll){
  let h=(location.hash||'#accueil').slice(1);const app=document.getElementById('app'), y=window.scrollY;
  const actif=keepScroll?reperer():null;
  if(!abonne()&&RESERVE.test(h)){SUITE=h;history.replaceState(null,'','#compte');h='compte';}// le visiteur retrouve sa demande après l'ouverture de l'espace
  else if(h!=='compte')SUITE='';
  if(abonne()&&h==='compte'){location.replace('#bord');return;}
  if(h==='resultats')RETOUR=false;
  document.body.classList.remove('has-tabbar');document.getElementById('tabbar').innerHTML='';
  const mettre=v=>{app.innerHTML=cadre(v);};
  if(h==='q2'||h==='q3'){mettre(vQuiz(h==='q2'?2:3));bindQuiz(h==='q2'?2:3);if(abonne())tabbar('aides');}
  else if(h==='q1'&&abonne()){mettre(vDep());bindQ1();tabbar('aides');}
  else if(h==='resultats'){mettre(vResultats());bindResultats();tabbar('aides');}
  else if(h.startsWith('aide-')){mettre(vFiche(h.slice(5)));tabbar('aides');}
  else if(h==='bord'){mettre(vBord());tabbar('bord');}
  else if(h==='calendrier'){mettre(vCalendrier());bindCal();tabbar('aides');}
  else if(h==='structure'){mettre(vStructure());bindStructure();tabbar('str');}
  else if(h==='compte'){mettre(vCompte());bindCompte();tabbar('compte');}
  else if(h==='dossiers'){mettre(vDossiers());bindDossiers();tabbar('dos');}
  else if(h.startsWith('nouveau-')&&limite(h.slice(8))){mettre(vLimite());bindLimite();tabbar('dos');}
  else if(h.startsWith('nouveau-')){const id=newDossier(h.slice(8));location.replace('#dossier-'+id+'-demarrage');return;}
  else if(h.startsWith('dossier-')){const [,id,tab,sec]=h.split('-');mettre(vDossier(id,tab||'redaction',sec));bindDossier(id,tab||'redaction',sec);tabbar('dos');}
  else {app.innerHTML=vAccueil();bindQ1();tabbar(abonne()?'':h==='offres'?'offres':'accueil');
    if(h==='q1')setTimeout(()=>{const i=document.getElementById('depInput');if(i)i.focus();},50);
    else{const t=document.getElementById(h);if(t&&!keepScroll)setTimeout(()=>t.scrollIntoView(),0);}}
  if(keepScroll)window.scrollTo(0,y);else if(!['comment','financeurs','offres'].includes(h))window.scrollTo(0,0);
  if(actif)retrouver(actif);
  const ti=app.querySelector('h1');document.title=(ti&&!['accueil','q1','offres','comment','financeurs'].includes(h)?ti.textContent.trim()+' · ':'')+'Bòrd Sub';
  app.querySelectorAll('.etapes .on,.secpills .on').forEach(e=>{const n=e.closest('ol')||e.parentElement;n.scrollLeft=e.offsetLeft-n.offsetLeft-16;});
}
// Revenir d'une fiche ramène au même endroit de la liste
let PREC=location.hash,YLISTE=0;
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',()=>{if(PREC==='#resultats')YLISTE=window.scrollY;const retour=/^#aide-/.test(PREC)&&location.hash==='#resultats';if(!retour&&!/^#aide-/.test(location.hash))F.shown=12;PREC=location.hash;render();if(retour)window.scrollTo(0,YLISTE);});
document.getElementById('app').innerHTML='<p class="wrap" style="padding-block:40px" role="status">Chargement des aides…</p>';
window.chargerBase().then(j=>{DB=j;return chargerTextes();}).then(()=>render()).catch(e=>{console.error(e);document.getElementById('app').innerHTML='<div class="wrap" style="padding-block:56px;max-width:640px"><h1 style="font-size:32px">La base des aides ne répond pas</h1><p>Le plus souvent, le projet Supabase s\'est mis en pause après une semaine sans utilisation. Ouvrez-le sur <a href="https://supabase.com/dashboard" target="_blank" rel="noopener">supabase.com</a>, cliquez sur « Restore project » et attendez quelques minutes.</p><p class="muted">Vos dossiers ne sont pas perdus : ils sont gardés sur cet ordinateur.</p><button class="btn btn-primary" onclick="location.reload()">Réessayer</button></div>';});
