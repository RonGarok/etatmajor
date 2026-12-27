/* Interface dock, forces multi-domaines et arbre de recherche. */
(()=>{
'use strict';
const $=s=>document.querySelector(s),el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const fmt=n=>Math.round(Number(n)||0).toLocaleString('fr-FR');
const domains=[
 {id:'land',label:'Terrestres',icon:'♟',color:'#789b82'},
 {id:'sea',label:'Navales',icon:'⚓',color:'#719ab8'},
 {id:'air',label:'Aériennes',icon:'✈',color:'#c4a66e'}
];
const units=[
 {id:'inf',name:'Infanterie',domain:'land',icon:'♟',role:'Unité polyvalente',or:10,acier:3,unlock:null},
 {id:'reco',name:'Reconnaissance',domain:'land',icon:'◉',role:'Mobilité et observation',or:16,acier:5,unlock:'recon'},
 {id:'armor',name:'Groupe blindé',domain:'land',icon:'▰',role:'Unité lourde',or:28,acier:15,unlock:'motor'},
 {id:'engineer',name:'Génie',domain:'land',icon:'⚒',role:'Soutien et infrastructures',or:18,acier:8,unlock:'logistics'},
 {id:'patrol',name:'Patrouilleur',domain:'sea',icon:'⌁',role:'Présence maritime',or:22,acier:14,unlock:'naval'},
 {id:'frigate',name:'Frégate',domain:'sea',icon:'⚓',role:'Escorte de flotte',or:35,acier:25,unlock:'fleet'},
 {id:'sub',name:'Sous-marin',domain:'sea',icon:'≋',role:'Unité navale discrète',or:42,acier:30,unlock:'fleet'},
 {id:'carrier',name:'Porte-aéronefs',domain:'sea',icon:'▤',role:'Plateforme aéronavale',or:90,acier:65,unlock:'embarked'},
 {id:'fighter',name:'Chasseur',domain:'air',icon:'✦',role:'Supériorité aérienne',or:30,acier:16,unlock:'aviation'},
 {id:'support',name:'Appui aérien',domain:'air',icon:'✧',role:'Soutien polyvalent',or:34,acier:18,unlock:'aviation'},
 {id:'transport',name:'Transport',domain:'air',icon:'➤',role:'Mobilité stratégique',or:24,acier:12,unlock:'aviation'},
 {id:'surveillance',name:'Surveillance',domain:'air',icon:'◎',role:'Veille et coordination',or:32,acier:18,unlock:'sensors'}
];
const techs=[
 {id:'industry',name:'Base industrielle',branch:'Industrie',desc:'Débloque une base économique pour les programmes avancés.',cost:25,money:12,req:[]},
 {id:'logistics',name:'Réseau logistique',branch:'Industrie',desc:'Débloque les unités du génie et améliore la capacité de soutien.',cost:40,money:18,req:['industry']},
 {id:'recon',name:'Reconnaissance intégrée',branch:'Terre',desc:'Débloque les unités de reconnaissance.',cost:30,money:12,req:[]},
 {id:'motor',name:'Mobilité motorisée',branch:'Terre',desc:'Débloque les groupes blindés.',cost:45,money:22,req:['recon']},
 {id:'naval',name:'Architecture navale',branch:'Mer',desc:'Débloque les patrouilleurs et la construction navale.',cost:35,money:18,req:[]},
 {id:'fleet',name:'Flotte océanique',branch:'Mer',desc:'Débloque les frégates et sous-marins.',cost:55,money:28,req:['naval']},
 {id:'aviation',name:'Aéronautique',branch:'Air',desc:'Débloque les forces aériennes de base.',cost:40,money:20,req:[]},
 {id:'embarked',name:'Aviation embarquée',branch:'Air',desc:'Débloque les porte-aéronefs.',cost:65,money:34,req:['aviation','fleet']},
 {id:'sensors',name:'Réseau de veille',branch:'Systèmes',desc:'Débloque les unités de surveillance et la veille nationale.',cost:45,money:20,req:[]},
 {id:'coordination',name:'Coordination multi-domaines',branch:'Systèmes',desc:'Améliore la cohérence générale des forces.',cost:70,money:35,req:['sensors','logistics']}
];
const branchOrder=['Industrie','Terre','Mer','Air','Systèmes'];
let forceFilter='land';
function player(){return moi==null?null:P[moi]}
function ensure(p){if(!p)return;if(!Array.isArray(p.forces))p.forces=[];if(!p.recherches||typeof p.recherches!=='object')p.recherches={};if(!p.tech||typeof p.tech!=='object')p.tech={};for(const k of ['or','acier','sci'])if(!Number.isFinite(Number(p[k])))p[k]=0;}
function hasTech(p,id){return !id||!!p.recherches?.[id]||!!p.tech?.[id]}
function makeTitle(title,sub){const head=el('div','ui-panel-title');head.append(el('strong','',title),el('span','',sub||''));return head}
function showPanel(name){
 const panel=$('#menu');if(!panel)return;
 onglet=name;panel.hidden=false;panel.classList.add('is-open');maj();
}
function buildDock(){
 const dock=$('#onglets');if(!dock)return;
 const items=[['Nation','◫'],['Forces','♟'],['Recherche','⌘'],['Diplomatie','◎'],['Conseil','🏛'],['Journal','≡']];
 dock.replaceChildren();
 for(const [name,icon] of items){
  const b=el('button','dock-item'+(onglet===name?' active':''));b.type='button';b.setAttribute('aria-label',name);b.title=name;
  b.append(el('span','dock-icon',icon),el('span','dock-label',name));
  b.addEventListener('click',()=>showPanel(name));dock.append(b);
 }
}
function resetPanel(name,sub){
 const panel=$('#menu'),fiche=$('#fiche'),orders=$('#ordres'),journal=$('#journal');
 panel.hidden=false;panel.classList.add('is-open');
 fiche.hidden=false;orders.hidden=false;journal.hidden=true;
 fiche.replaceChildren(makeTitle(name,sub));
 orders.replaceChildren();
 const anchor=panel.querySelector('a');if(anchor)anchor.hidden=true;
 return {fiche,orders,journal};
}
function renderNation(){
 const p=player(),{fiche}=resetPanel('Nation',p?p.nom:'Aucun pays sélectionné');
 if(!p){fiche.append(el('p','','Choisis un pays sur la carte pour afficher son état national.'));return}
 ensure(p);
 const stats=el('div','nation-strip');
 [['Trésorerie',fmt(p.or)+' Md'],['Acier',fmt(p.acier)],['Recherche',fmt(p.sci)],['Stabilité',fmt(p.stab)+' %']].forEach(([a,b])=>{const x=el('div','nation-stat');x.append(el('small','',a),el('b','',b));stats.append(x)});
 fiche.append(stats);
 const h=el('h3','','Situation nationale');fiche.append(h);
 const para=el('p','',p.nom+' dirige un territoire dont la stabilité actuelle est de '+fmt(p.stab)+' %. Les ressources disponibles servent aux programmes civils, aux forces et à la recherche.');fiche.append(para);
 fiche.append(el('p','ui-note','Les valeurs sont celles du scénario en cours, pas des données en temps réel.'));
}
function renderForces(){
 const p=player(),{fiche,orders}=resetPanel('Forces',p?p.nom+' · organisation des forces':'Sélectionne un pays');
 if(!p){fiche.append(el('p','','Les forces seront disponibles après la sélection de ton pays.'));return}
 ensure(p);
 const layout=el('div','force-layout'),side=el('div','force-sidebar'),content=el('div','');
 for(const d of domains){
  const count=p.forces.filter(u=>units.find(x=>x.id===u.type)?.domain===d.id).length;
  const b=el('button','force-filter'+(forceFilter===d.id?' active':''));b.type='button';b.append(el('span','',d.icon+' '+d.label),el('small','',String(count)));b.addEventListener('click',()=>{forceFilter=d.id;renderForces()});side.append(b);
 }
 const list=el('div','force-list');
 const filtered=units.filter(u=>u.domain===forceFilter);
 for(const u of filtered){
  const unlocked=hasTech(p,u.unlock),count=p.forces.filter(x=>x.type===u.id).length;
  const card=el('article','force-card'),token=el('div','force-token '+u.domain+' force-token-'+u.id,u.icon),meta=el('div','force-meta');
  card.style.setProperty('--unit-color',domains.find(d=>d.id===u.domain).color);
  meta.append(el('strong','',u.name),el('small','',u.role+(unlocked?'':' · Recherche requise')));
  card.append(token,meta,el('span','force-count','×'+count));list.append(card);
 }
 content.append(list);
 const production=el('div','force-production');production.append(el('span','','Production · coût par unité'));
 for(const u of filtered){
  const b=el('button','',u.name+' · '+u.or+' Md / '+u.acier+' acier');b.disabled=!hasTech(p,u.unlock)||Number(p.or||0)<u.or||Number(p.acier||0)<u.acier;
  b.title=!hasTech(p,u.unlock)?'Recherche requise':'Créer une unité';
  b.addEventListener('click',()=>{ensure(p);if(!hasTech(p,u.unlock)||p.or<u.or||p.acier<u.acier)return;p.or-=u.or;p.acier-=u.acier;p.forces.push({id:'F-'+Date.now().toString(36)+'-'+p.forces.length,type:u.id,created:mois||0,owner:moi});log('Nouvelle unité créée : '+u.name+'.');maj()});
  production.append(b);
 }
 content.append(production);layout.append(side,content);fiche.append(layout);
 const hint=el('p','ui-note','Les symboles sont des pions cartographiques stylisés. Les unités sont des éléments abstraits du jeu, sans représentation technique réelle.');fiche.append(hint);
}
function renderResearch(){
 const p=player(),{fiche}=resetPanel('Recherche','Arbre technologique national');
 if(!p){fiche.append(el('p','','Sélectionne un pays pour accéder à son arbre de recherche.'));return}
 ensure(p);
 const info=el('div','nation-strip');
 [['Points de recherche',fmt(p.sci)],['Trésorerie',fmt(p.or)+' Md'],['Technologies',techs.filter(t=>hasTech(p,t.id)).length+'/'+techs.length],['Prochain palier','Choisis une branche']].forEach(([a,b])=>{const x=el('div','nation-stat');x.append(el('small','',a),el('b','',b));info.append(x)});fiche.append(info);
 const tree=el('div','research-tree');
 for(const branch of branchOrder){
  const col=el('section','research-branch');col.append(el('h4','',branch));
  for(const t of techs.filter(x=>x.branch===branch)){
   const done=hasTech(p,t.id),available=t.req.every(r=>hasTech(p,r));
   const b=el('button','research-node'+(done?' done':available?' available':''));b.type='button';b.disabled=done||!available||p.sci<t.cost||p.or<t.money;
   b.append(el('strong','',(done?'✓ ':'')+t.name),el('small','',t.desc),el('span','research-cost',done?'Acquise':t.cost+' recherche · '+t.money+' Md'));
   if(!done)b.addEventListener('click',()=>{if(!t.req.every(r=>hasTech(p,r))||p.sci<t.cost||p.or<t.money)return;p.sci-=t.cost;p.or-=t.money;p.recherches[t.id]=true;p.tech[t.id]=true;log('Recherche terminée : '+t.name+'.');maj()});
   col.append(b);
  }
  tree.append(col);
 }
 fiche.append(tree);
 const legend=el('div','research-legend');legend.append(el('span','','Acquise'),el('span','','Disponible'),el('span','','Verrouillée'));fiche.append(legend);
 fiche.append(el('p','ui-note','Les technologies débloquent des familles d’unités et des capacités de gestion. Les liens de prérequis forment des branches de progression.'));
}
function renderDiplomacy(){
 const p=player(),target=sel!=null?P[sel]:null,{fiche,orders}=resetPanel('Diplomatie',target&&target!==p?target.nom:'Relations internationales');
 if(!p){fiche.append(el('p','','Sélectionne un pays pour consulter les relations.'));return}
 const q=target||p;
 fiche.append(el('p','',q.nom+' · Stabilité '+fmt(q.stab)+' % · PIB '+fmt(q.pib)+' Md.'));
 fiche.append(el('p','ui-note','Les relations détaillées et les actions diplomatiques existantes restent accessibles via le système de jeu.'));
 if(q!==p)orders.append(el('span','','Pays sélectionné : '+q.nom));
}
function renderJournal(){
 const {fiche,journal}=resetPanel('Journal','Historique de la partie');
 fiche.hidden=true;$('#ordres').hidden=true;journal.hidden=false;
 const panel=$('#menu');const entries=$('#journal');
 if(!entries.children.length)entries.append(el('li','','Aucun événement enregistré pour le moment.'));
}
function renderCurrent(){
 buildDock();
 const panel=$('#menu');if(panel.hidden)return;
 if(onglet==='Conseil'){setPanelTitle('Conseil',player()?.nom||'Priorités nationales');const a=panel.querySelector('a');if(a)a.hidden=true;return}
 if(onglet==='Forces')renderForces();
 else if(onglet==='Recherche')renderResearch();
 else if(onglet==='Diplomatie')renderDiplomacy();
 else if(onglet==='Journal')renderJournal();
 else renderNation();
}
const priorMaj=maj;
maj=()=>{
 priorMaj();
 renderCurrent();
};
const panel=$('#menu');
if(panel){
 const close=$('#fermer');if(close)close.addEventListener('click',()=>{panel.hidden=true;panel.classList.remove('is-open')});
 const head=makeTitle('État-major','Panneau de commandement');
 head.classList.add('ui-panel-title');panel.insertBefore(head,panel.firstChild);
}
buildDock();
if(panel){panel.hidden=true;panel.classList.remove('is-open')}
})();
