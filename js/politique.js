/* Institutions politiques, votes territoriaux et arbre de recherche. */
(()=> {
 'use strict';
 const $=s=>document.querySelector(s);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const fmt=n=>Math.round(Number(n)||0).toLocaleString('fr-FR');
 const PARTIS=[
  {id:'social',name:'Sociaux-démocrates',short:'SOC',color:'#b65d62',base:25,views:['services','education','social']},
  {id:'liberal',name:'Libéraux',short:'LIB',color:'#d2a84d',base:22,views:['economy','trade','innovation']},
  {id:'conserv',name:'Conservateurs',short:'CON',color:'#547da7',base:21,views:['security','defense','tradition']},
  {id:'green',name:'Écologistes',short:'ECO',color:'#6e9a65',base:17,views:['energy','environment','education']},
  {id:'sovereign',name:'Souverainistes',short:'SOV',color:'#8a76a8',base:15,views:['defense','sovereignty','industry']}
 ];
 const LOIS=[
  {id:'education',title:'Plan national pour l’éducation',desc:'Renforcer les écoles, la formation et la recherche publique.',type:'education',cost:12,effect:p=>{p.sci=(p.sci||0)+35;p.stab=clamp((p.stab||50)+2,0,100)}},
  {id:'health',title:'Réforme du système de santé',desc:'Développer les infrastructures sanitaires et la couverture médicale.',type:'services',cost:15,effect:p=>{p.hopital=(p.hopital||0)+1;p.stab=clamp((p.stab||50)+4,0,100)}},
  {id:'industry',title:'Programme de relance industrielle',desc:'Soutenir les capacités productives et les chaînes d’approvisionnement.',type:'industry',cost:18,effect:p=>{p.usine=(p.usine||0)+1;p.acier=(p.acier||0)+20}},
  {id:'energy',title:'Loi de transition énergétique',desc:'Accélérer la modernisation énergétique et les capacités électriques.',type:'energy',cost:20,effect:p=>{p.centrale=(p.centrale||0)+1;p.sci=(p.sci||0)+15}},
  {id:'security',title:'Loi de sécurité civile',desc:'Renforcer la protection civile et la résilience des territoires.',type:'security',cost:14,effect:p=>{p.stab=clamp((p.stab||50)+5,0,100);p.or=(p.or||0)+5}},
  {id:'trade',title:'Accord de modernisation commerciale',desc:'Simplifier les échanges et soutenir les entreprises.',type:'trade',cost:10,effect:p=>{p.or=(p.or||0)+22;p.rel=clamp((p.rel||50)+3,0,100)}}
 ];
 const RECHERCHES=[
  {id:'admin',name:'Administration numérique',branch:'institutions',cost:35,desc:'Services publics numériques et administration modernisée.',requires:[],effect:'Stabilité administrative +'},
  {id:'decentral',name:'Décentralisation avancée',branch:'institutions',cost:55,desc:'Compétences élargies aux collectivités régionales.',requires:['admin'],effect:'Votes régionaux mieux pris en compte'},
  {id:'transparency',name:'Transparence publique',branch:'institutions',cost:65,desc:'Contrôle parlementaire et accès aux données publiques.',requires:['admin'],effect:'Confiance institutionnelle +'},
  {id:'industry2',name:'Automatisation industrielle',branch:'economy',cost:40,desc:'Modernisation des chaînes de production.',requires:[],effect:'Production industrielle +'},
  {id:'research',name:'Financement de la recherche',branch:'economy',cost:55,desc:'Renforcement des laboratoires et universités.',requires:['industry2'],effect:'Recherche +'},
  {id:'infrastructure',name:'Réseaux nationaux',branch:'economy',cost:70,desc:'Développement des infrastructures stratégiques.',requires:['industry2'],effect:'Économie +'},
  {id:'grid',name:'Réseau électrique intelligent',branch:'energy',cost:45,desc:'Optimisation des réseaux et des capacités électriques.',requires:[],effect:'Énergie +'},
  {id:'renewable',name:'Énergies renouvelables avancées',branch:'energy',cost:60,desc:'Déploiement de nouvelles capacités renouvelables.',requires:['grid'],effect:'Énergie +'},
  {id:'storage',name:'Stockage énergétique',branch:'energy',cost:75,desc:'Stockage et stabilité du réseau.',requires:['grid'],effect:'Résilience énergétique +'}
 ];
 const BRANCHES=[['institutions','Institutions'],['economy','Économie & industrie'],['energy','Énergie']];
 function state(p){
  if(!p.politique||typeof p.politique!=='object')p.politique={};
  const s=p.politique;
  if(!Array.isArray(s.partis))s.partis=PARTIS.map(x=>({id:x.id,support:x.base}));
  if(!Array.isArray(s.lois))s.lois=[];
  if(!Array.isArray(s.recherches))s.recherches=[];
  if(!s.courant)s.courant='liberal';
  if(!Number.isFinite(s.election))s.election=48;
  return s;
 }
 function regions(p){
  const detail=typeof DETAIL!=='undefined'?DETAIL[p.i]:null,raw=detail?.r;
  let names=Array.isArray(raw)?raw.map((r,i)=>{
   if(typeof r==='string')return r;
   if(Array.isArray(r)){const v=r.find(x=>typeof x==='string'&&x.length>1);return v||'Région '+(i+1)}
   if(r&&typeof r==='object')return r.nom||r.name||'Région '+(i+1);
   return 'Région '+(i+1);
  }):[];
  names=names.filter((x,i)=>names.indexOf(x)===i);
  if(!names.length)names=['Territoire national'];
  return names.slice(0,40);
 }
 function support(s,id){return s.partis.find(x=>x.id===id)?.support||0}
 function seatTable(s,senate=false){
  const vals=PARTIS.map((party,i)=>({party,score:Math.max(1,support(s,party.id)+(senate?([2,-1,3,1,-2][i]):0))}));
  const total=vals.reduce((a,x)=>a+x.score,0)||1;
  let seats=vals.map(x=>({...x,seats:Math.floor(x.score/total*100)}));
  let remain=100-seats.reduce((a,x)=>a+x.seats,0);
  seats.sort((a,b)=>(b.score/total*100-Math.floor(b.score/total*100))-(a.score/total*100-Math.floor(a.score/total*100)));
  for(let i=0;i<remain;i++)seats[i%seats.length].seats++;
  return seats;
 }
 function opinion(s,law,region,i,p){
  const matching=PARTIS.filter(x=>x.views.includes(law.type)).reduce((a,x)=>a+support(s,x.id),0);
  const decentralBonus=s.recherches.includes('decentral')?5:0;
  const mood=matching/100*62+((p.stab||50)-50)*.24+decentralBonus;
  const variation=((i*17+(p.i||0)*13+law.id.length*7)%29)-14;
  return clamp(Math.round(mood+variation+24),5,95);
 }
 function addLog(message){if(typeof log==='function')log(message)}
 function button(text,fn,disabled=false){const b=document.createElement('button');b.textContent=text;b.disabled=disabled;b.onclick=fn;return b}
 function heading(host,text){const h=document.createElement('h3');h.textContent=text;host.append(h)}
 function box(host,className='pol-card'){const e=document.createElement('section');e.className=className;host.append(e);return e}
 function bar(host,value,color){const wrap=document.createElement('div');wrap.className='pol-bar';const fill=document.createElement('i');fill.style.width=clamp(value,0,100)+'%';if(color)fill.style.background=color;wrap.append(fill);host.append(wrap)}
 function initProposal(p,s,law){
  const existing=s.lois.find(x=>x.id===law.id);
  if(existing&&existing.status!=='rejected'&&existing.status!=='enacted')return existing;
  const proposal={id:law.id,status:'regional',votes:[],assembly:null,senate:null,created:typeof mois==='number'?mois:0};
  s.lois=s.lois.filter(x=>x.id!==law.id);s.lois.push(proposal);return proposal;
 }
 function runRegions(p,s,law,proposal){
  const list=regions(p);
  proposal.votes=list.map((name,i)=>({name,yes:opinion(s,law,name,i,p)>=50,approval:opinion(s,law,name,i,p)}));
  const yes=proposal.votes.filter(x=>x.yes).length;
  proposal.status=yes>list.length/2?'assembly':'rejected';
  proposal.regionResult={yes,no:list.length-yes,total:list.length};
  addLog('Vote territorial : '+law.title+' — '+yes+'/'+list.length+' régions favorables.');
 }
 function runAssembly(s,law,proposal){
  const seats=seatTable(s),yes=seats.reduce((a,x)=>a+(x.party.views.includes(law.type)?x.seats:0),0);
  proposal.assembly={yes,no:100-yes};proposal.status=yes>=50?'senate':'rejected';
  addLog('Assemblée nationale : '+yes+' % des sièges favorables à « '+law.title+' ».');
 }
 function runSenate(s,law,proposal){
  const delegations=proposal.votes||[];
  const total=delegations.length||1;
  const yes=Math.round(delegations.filter(x=>x.approval>=55).length/total*100);
  proposal.senate={yes,no:100-yes};proposal.status=yes>=50?'adopted':'rejected';
  addLog('Sénat : '+yes+' % des délégations territoriales favorables à « '+law.title+' ».');
 }
 function enact(p,proposal,law){
  if((p.or||0)<law.cost)return;
  p.or-=law.cost;law.effect(p);proposal.status='enacted';proposal.enactedAt=typeof mois==='number'?mois:0;
  addLog('Loi promulguée : '+law.title+'.');
 }
 function renderLaw(p,s,host,law){
  const proposal=s.lois.find(x=>x.id===law.id),card=box(host);
  const title=document.createElement('b');title.textContent=law.title;card.append(title);
  const desc=document.createElement('p');desc.textContent=law.desc;card.append(desc);
  const cost=document.createElement('small');cost.textContent='Budget : '+law.cost+' Md · Domaine : '+law.type;card.append(cost);
  if(!proposal||['rejected','enacted'].includes(proposal.status)){
   card.append(button(proposal?.status==='enacted'?'Loi promulguée':'Déposer le projet',()=>{initProposal(p,s,law);maj()},proposal?.status==='enacted'||(p.or||0)<law.cost));
   if(proposal?.status==='rejected'){const r=document.createElement('small');r.textContent='Projet rejeté lors d’un vote précédent.';card.append(r)}
   return;
  }
  const status=document.createElement('strong');status.className='pol-status';status.textContent=({regional:'En attente du vote des régions',assembly:'Examen à l’Assemblée nationale',senate:'Examen au Sénat',adopted:'Adoptée — prête à promulguer'})[proposal.status]||proposal.status;card.append(status);
  if(proposal.status==='regional'){
   card.append(button('Organiser le vote des régions',()=>{runRegions(p,s,law,proposal);maj()}));
  } else if(proposal.status==='assembly'){
   card.append(button('Faire voter l’Assemblée',()=>{runAssembly(s,law,proposal);maj()}));
  } else if(proposal.status==='senate'){
   card.append(button('Faire voter le Sénat',()=>{runSenate(s,law,proposal);maj()}));
  } else if(proposal.status==='adopted'){
   card.append(button('Promulguer la loi · '+law.cost+' Md',()=>{enact(p,proposal,law);maj()},(p.or||0)<law.cost));
  }
  if(proposal.regionResult){const t=document.createElement('p');t.textContent='Régions : '+proposal.regionResult.yes+' pour · '+proposal.regionResult.no+' contre';card.append(t)}
  if(proposal.votes?.length){const list=document.createElement('details'),sum=document.createElement('summary');sum.textContent='Détail des votes territoriaux';list.append(sum);proposal.votes.forEach(v=>{const line=document.createElement('p');line.textContent=v.name+' — '+(v.yes?'POUR':'CONTRE')+' ('+v.approval+' %)';list.append(line)});card.append(list)}
  if(proposal.assembly){const t=document.createElement('p');t.textContent='Assemblée : '+proposal.assembly.yes+' % pour / '+proposal.assembly.no+' % contre';card.append(t)}
  if(proposal.senate){const t=document.createElement('p');t.textContent='Sénat : '+proposal.senate.yes+' % pour / '+proposal.senate.no+' % contre';card.append(t)}
 }
 function renderParties(s,host){
  heading(host,'Courants politiques & représentation');
  const current=box(host);
  const label=document.createElement('label');label.textContent='Courant soutenu par le gouvernement : ';
  const select=document.createElement('select');PARTIS.forEach(x=>{const o=document.createElement('option');o.value=x.id;o.textContent=x.name;select.append(o)});select.value=s.courant;
  select.onchange=()=>{s.courant=select.value;addLog('Orientation gouvernementale modifiée.');maj()};label.append(select);current.append(label);
  const table=seatTable(s);
  table.forEach(x=>{const line=document.createElement('div');line.className='pol-party';const name=document.createElement('span');name.textContent=x.party.name;const num=document.createElement('b');num.textContent=x.seats+' sièges';line.append(name,num);bar(current,x.seats,x.party.color)});
  const note=document.createElement('small');note.textContent='Répartition simulée selon les courants politiques du pays. Les sièges sont recalculés à partir de leur soutien.';current.append(note);
 }
 function renderParliament(s,host){
  heading(host,'Institutions nationales');
  const grid=box(host,'pol-grid');
  [['Assemblée nationale','Chambre représentant les courants politiques et votant les lois.'],['Sénat','Chambre représentant les territoires ; sa majorité peut confirmer ou bloquer un texte.'],['Gouvernement','Dépose les projets, fixe les priorités et promulgue les lois adoptées.'],['Conseil constitutionnel','Contrôle de conformité simulé, accessible après la recherche Transparence publique.']].forEach(([name,desc])=>{const c=document.createElement('article'),h=document.createElement('b'),p=document.createElement('p');h.textContent=name;p.textContent=desc;c.append(h,p);grid.append(c)});
 }
 function applyResearch(p,s,node){
  switch(node.id){
   case'admin':p.stab=clamp((p.stab||50)+2,0,100);break;
   case'decentral':p.rel=clamp((p.rel||50)+3,0,100);break;
   case'transparency':p.stab=clamp((p.stab||50)+1,0,100);p.rel=clamp((p.rel||50)+5,0,100);break;
   case'industry2':p.usine=(p.usine||0)+1;break;
   case'research':p.sci=(p.sci||0)+30;break;
   case'infrastructure':p.infrastructure=(p.infrastructure||0)+1;break;
   case'grid':p.centrale=(p.centrale||0)+1;break;
   case'renewable':p.centrale=(p.centrale||0)+1;p.sci=(p.sci||0)+10;break;
   case'storage':p.stab=clamp((p.stab||50)+2,0,100);p.acier=(p.acier||0)+10;break;
  }
 }
 function renderResearch(p,s,host){
  heading(host,'Arbre de recherche politique');
  const info=document.createElement('p');info.className='pol-muted';info.textContent='Investis des points de recherche pour débloquer des capacités institutionnelles, économiques et énergétiques.';host.append(info);
  const points=document.createElement('p');points.className='pol-points';points.textContent='Points de recherche disponibles : '+fmt(p.sci||0);host.append(points);
  const tree=box(host,'research-tree');
  BRANCHES.forEach(([id,name])=>{
   const col=document.createElement('section');col.className='research-branch';const h=document.createElement('h4');h.textContent=name;col.append(h);
   RECHERCHES.filter(x=>x.branch===id).forEach(node=>{
    const done=s.recherches.includes(node.id),locked=node.requires.some(r=>!s.recherches.includes(r)),card=document.createElement('article');card.className='research-node'+(done?' researched':'')+(locked?' locked':'');
    const title=document.createElement('b');title.textContent=node.name;const desc=document.createElement('p');desc.textContent=node.desc;const req=document.createElement('small');req.textContent=node.requires.length?'Prérequis : '+node.requires.map(r=>RECHERCHES.find(x=>x.id===r)?.name||r).join(', '):'Prérequis : aucun';
    const effect=document.createElement('small');effect.textContent='Effet : '+node.effect;card.append(title,desc,req,effect);
    card.append(button(done?'Recherche terminée':locked?'Prérequis manquants':'Débloquer · '+node.cost+' pts',()=>{
     if(done||locked||(p.sci||0)<node.cost)return;p.sci-=node.cost;s.recherches.push(node.id);applyResearch(p,s,node);addLog('Recherche terminée : '+node.name+'.');maj();
    },done||locked||(p.sci||0)<node.cost));
    col.append(card);
   });tree.append(col);
  });
 }
 function renderTerritories(p,s,host){
  heading(host,'Représentation des régions');
  const names=regions(p),card=box(host);
  const p1=document.createElement('p');p1.textContent=names.length+' territoire(s) reconnu(s) dans les données de la carte. Chaque projet soumis est présenté à l’ensemble des régions.';card.append(p1);
  names.forEach((name,i)=>{const line=document.createElement('div');line.className='pol-region';const n=document.createElement('span');n.textContent=name;const status=document.createElement('small');const latest=s.lois.filter(x=>x.votes?.some(v=>v.name===name)).slice(-1)[0],vote=latest?.votes.find(v=>v.name===name);status.textContent=vote?(vote.yes?'Dernier vote : POUR':'Dernier vote : CONTRE'):'En attente d’un projet';line.append(n,status);card.append(line)});
 }
 function render(p){
  const s=state(p),fi=$('#fiche'),orders=$('#ordres');
  $('#menu').dataset.o='Politique';fi.replaceChildren();orders.replaceChildren();
  const top=document.createElement('div');top.className='pol-header';const h=document.createElement('h2');h.textContent='Institutions & vie politique';const sub=document.createElement('p');sub.textContent='Gouvernement · régions · Parlement · recherche';top.append(h,sub);fi.append(top);
  const nav=box(fi,'pol-subnav');
  [['overview','Institutions'],['regions','Régions'],['laws','Projets de loi'],['parties','Courants politiques'],['research','Recherche']].forEach(([id,name])=>nav.append(button(name,()=>{s.view=id;maj()},(s.view||'overview')===id)));
  switch(s.view||'overview'){
   case'regions':renderTerritories(p,s,fi);break;
   case'laws':heading(fi,'Projets de loi');LOIS.forEach(law=>renderLaw(p,s,fi,law));break;
   case'parties':renderParties(s,fi);break;
   case'research':renderResearch(p,s,fi);break;
   default:renderParliament(s,fi);renderParties(s,fi);renderTerritories(p,s,fi);
  }
  const info=document.createElement('small');info.className='pol-foot';info.textContent='Système politique simulé : les résultats sont calculés par les mécaniques du jeu, pas à partir de données politiques réelles.';fi.append(info);
 }
 const oldMaj=maj;
 maj=()=>{
  oldMaj();
  const tabs=$('#onglets'),me=moi==null?null:P[moi];
  if(me){
   let tab=[...tabs.children].find(b=>b.title==='Politique');
   if(!tab){tab=document.createElement('button');tab.title='Politique';tab.textContent='🏛';tab.setAttribute('aria-label','Institutions politiques');tab.onclick=()=>{onglet='Politique';menu.hidden=false;maj()};tabs.append(tab)}
   tab.className=onglet==='Politique'?'on':'';
  }
  if(me&&onglet==='Politique')render(me);
 };
})();