/* Couche d'interface non destructive : conserve le moteur, ses ressources et ses inventaires. */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const branches=[
 {id:'industry',name:'Industrie',items:[
  {id:'industry_base',name:'Base industrielle',desc:'Développe les capacités de production nationales.',cost:25,money:12,req:[]},
  {id:'logistics_net',name:'Réseau logistique',desc:'Améliore la coordination des infrastructures.',cost:40,money:18,req:['industry_base']}
 ]},
 {id:'land',name:'Terre',items:[
  {id:'recon_net',name:'Reconnaissance intégrée',desc:'Développe les capacités d’observation du territoire.',cost:30,money:12,req:[]},
  {id:'mobility',name:'Mobilité motorisée',desc:'Améliore la mobilité des formations terrestres.',cost:45,money:22,req:['recon_net']}
 ]},
 {id:'sea',name:'Mer',items:[
  {id:'naval_arch',name:'Architecture navale',desc:'Développe les infrastructures et savoir-faire maritimes.',cost:35,money:18,req:[]},
  {id:'ocean_fleet',name:'Flotte océanique',desc:'Améliore les capacités de coordination navale.',cost:55,money:28,req:['naval_arch']}
 ]},
 {id:'air',name:'Air',items:[
  {id:'aeronautics',name:'Aéronautique',desc:'Développe les capacités aériennes nationales.',cost:40,money:20,req:[]},
  {id:'embarked_aviation',name:'Aviation embarquée',desc:'Développe les capacités aéronavales.',cost:65,money:34,req:['aeronautics','ocean_fleet']}
 ]},
 {id:'systems',name:'Systèmes',items:[
  {id:'watch_network',name:'Réseau de veille',desc:'Améliore la connaissance de la situation nationale.',cost:45,money:20,req:[]},
  {id:'multi_domain',name:'Coordination multi-domaines',desc:'Améliore la coordination entre les différentes composantes.',cost:70,money:35,req:['watch_network','logistics_net']}
 ]}
];
const allTech=branches.flatMap(b=>b.items);
const fmt=n=>Math.round(Number(n)||0).toLocaleString('fr-FR');
function currentPlayer(){return typeof moi!=='undefined'&&moi!=null&&typeof P!=='undefined'?P[moi]:null}
function hasTech(p,id){return !!(p.tech&&p.tech[id])}
function renderTree(){
 const panel=$('#menu'),fiche=$('#fiche'),orders=$('#ordres'),journal=$('#journal');
 if(!panel||!fiche||!orders)return;
 panel.hidden=false;fiche.hidden=false;orders.hidden=true;if(journal)journal.hidden=true;
 const p=currentPlayer();
 fiche.replaceChildren();
 const head=el('div','ui-panel-title');head.append(el('strong','','Arbre technologique'),el('span','',p?.nom||'Progression nationale'));fiche.append(head);
 if(!p){fiche.append(el('p','','Sélectionne un pays pour consulter son arbre technologique.'));return}
 if(!p.tech||typeof p.tech!=='object')p.tech={};
 const stats=el('div','tech-resource-strip');
 stats.append(el('div','tech-resource',el('small','','Recherche').textContent+' · '+fmt(p.sci||0)),el('div','tech-resource','Trésorerie · '+fmt(p.or||0)+' Md'),el('div','tech-resource','Technologies · '+allTech.filter(t=>hasTech(p,t.id)).length+'/'+allTech.length));
 fiche.append(stats);
 const tree=el('div','research-tree');
 for(const branch of branches){
  const col=el('section','research-branch');col.append(el('h3','',branch.name));
  for(const t of branch.items){
   const done=hasTech(p,t.id),available=t.req.every(id=>hasTech(p,id));
   const b=el('button','research-node'+(done?' done':available?' available':''));
   b.type='button';b.disabled=done||!available||Number(p.sci||0)<t.cost||Number(p.or||0)<t.money;
   b.append(el('strong','',(done?'✓ ':'')+t.name),el('small','',t.desc),el('span','research-cost',done?'Acquise':t.cost+' recherche · '+t.money+' Md'));
   if(!done)b.addEventListener('click',()=>{
    if(!t.req.every(id=>hasTech(p,id))||Number(p.sci||0)<t.cost||Number(p.or||0)<t.money)return;
    p.sci-=t.cost;p.or-=t.money;p.tech[t.id]=true;
    if(typeof log==='function')log('Recherche terminée : '+t.name+'.');
    maj();
   });
   col.append(b);
  }
  tree.append(col);
 }
 fiche.append(tree);
 const note=el('p','ui-note','Arbre complémentaire. Les onglets historiques de recherche, de construction et de forces restent disponibles et conservent leurs propres mécanismes.');
 fiche.append(note);
}
function addTreeTab(){
 const dock=$('#onglets');if(!dock||dock.querySelector('[data-extra-tab="tree"]'))return;
 const b=el('button','command-extra-tab','⌘');b.type='button';b.title='Arbre technologique';b.setAttribute('aria-label','Arbre technologique');b.dataset.extraTab='tree';
 b.addEventListener('click',()=>{onglet='Arbre';const panel=$('#menu');if(panel)panel.hidden=false;maj()});
 dock.append(b);
}
const previousMaj=typeof maj==='function'?maj:null;
if(previousMaj){
 window.maj=function(){
  previousMaj();
  addTreeTab();
  if(typeof onglet!=='undefined'&&onglet==='Arbre')renderTree();
 };
}
document.documentElement.classList.add('command-interface');
addTreeTab();
})();
