/* Ergonomie, fiches nationales et développement civil. */
(()=>{
  'use strict';
  const $=s=>document.querySelector(s),fmt=n=>Math.round(Number(n)||0).toLocaleString('fr-FR');
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function zone(p){
    const b=p.b||[900,390,900,390],x=(b[0]+b[2])/2,y=(b[1]+b[3])/2;
    if(y>700)return 'Antarctique';
    if(x<650&&y<410)return 'Amérique du Nord';
    if(x<820&&y>=410)return 'Amérique du Sud';
    if(x>=650&&x<1080&&y<355)return 'Europe';
    if(x>=700&&x<1160&&y>=355&&y<680)return 'Afrique';
    if(x>=1080&&y<500)return 'Asie';
    if(x>=1250&&y>=500)return 'Océanie';
    return y<350?'Europe':'Afrique';
  }
  function bio(p){
    const d=typeof DETAIL!=='undefined'?DETAIL[p.i]:null,city=d?.v?.[0]?.[0];
    const regions=d?.r?.[0]?.[0]==='Territoire national'?0:(d?.r?.length||0);
    const area=zone(p),neighbours=Array.isArray(p.v)?p.v.length:0;
    const era=ERE_CARTE==='1914'?'Carte historique de 1914':ERE_CARTE==='1939'?'Carte historique de 1939':ANNEE===2050?'Scénario 2050':'Carte contemporaine du jeu';
    let description=p.nom+' est représenté comme un État situé principalement en '+area+'. ';
    description+=city&&city!=='Centre administratif'?'Sa principale ville indiquée sur la carte est '+city+'. ':'La ville principale n’est pas renseignée dans cette carte. ';
    description+='La population de référence est d’environ '+fmt(p.pop)+' millions d’habitants et le PIB de référence de '+fmt(p.pib)+' milliards. ';
    description+='La carte indique '+neighbours+' pays voisins.';
    return {area,city:city&&city!=='Centre administratif'?city:'Non renseignée',regions,neighbours,era,description};
  }
  function addBio(parent,p){
    if(!parent||!p)return;
    const b=bio(p),card=document.createElement('section');card.className='bio-card';
    const h=document.createElement('h3');h.textContent='Profil national · '+p.nom;card.append(h);
    const desc=document.createElement('p');desc.textContent=b.description;card.append(desc);
    const grid=document.createElement('div');grid.className='bio-grid';
    [['Zone géographique estimée',b.area],['Ville principale',b.city],['Population',fmt(p.pop)+' M'],['PIB indicatif',fmt(p.pib)+' Md'],['Pays voisins',b.neighbours],['Régions cartographiées',b.regions||'Non détaillées']].forEach(([k,v])=>{
      const cell=document.createElement('div'),label=document.createElement('small'),value=document.createElement('b');
      label.textContent=k;value.textContent=v;cell.append(label,value);grid.append(cell);
    });
    card.append(grid);const note=document.createElement('small');note.className='bio-note';
    note.textContent=b.era+' · Chiffres du scénario, non actualisés en temps réel.';card.append(note);parent.append(card);
  }
  const goals=[
    ['stability','Stabilité intérieure','Atteindre 75 % de stabilité.',p=>p.stab>=75,30],
    ['research','Cap sur l’innovation','Terminer deux recherches.',p=>Object.values(p.tech||{}).filter(Boolean).length>=2,20],
    ['development','Moderniser le pays','Développer cinq infrastructures ou services.',p=>(p.usine||0)+(p.centrale||0)+(p.labo||0)+(p.ecole||0)+(p.hopital||0)+(p.maison||0)+(p.infrastructure||0)>=7,35],
    ['cooperation','Rayonnement diplomatique','Nouer deux alliances.',p=>(p.allies?.size||0)>=2,25]
  ];
  function renderGoals(p,host){
    if(!Array.isArray(p.objectifs))p.objectifs=goals.map(g=>({id:g[0],claimed:false}));
    const list=document.createElement('div');list.className='mission-list';
    for(const [id,title,desc,test,reward] of goals){
      const state=p.objectifs.find(x=>x.id===id)||{id,claimed:false},done=test(p),item=document.createElement('article');item.className='mission'+(done?' complete':'');
      const h=document.createElement('b'),d=document.createElement('p'),r=document.createElement('small');
      h.textContent=title;d.textContent=desc;r.textContent='Récompense : '+reward+' Md';item.append(h,d,r);
      if(state.claimed){const s=document.createElement('span');s.className='mission-status';s.textContent='Récompense récupérée';item.append(s)}
      else if(done){const b=document.createElement('button');b.textContent='Récupérer';b.onclick=()=>{
        state.claimed=true;p.or+=reward;if(id==='research')p.sci+=25;if(id==='stability')p.sci+=10;if(id==='development')p.stab=clamp(p.stab+5,0,95);if(id==='cooperation')p.rel=clamp(p.rel+10,0,100);
        log('Objectif accompli : '+title+'.');maj();
      };item.append(b)}else{const s=document.createElement('span');s.className='mission-status';s.textContent='En cours';item.append(s)}
      list.append(item);
    }
    host.append(list);
  }
  const projects=[
    ['Éducation',15,p=>{p.ecole=(p.ecole||0)+1;p.sci+=25}],
    ['Santé publique',15,p=>{p.hopital=(p.hopital||0)+1;p.stab=clamp(p.stab+6,0,95)}],
    ['Infrastructures civiles',20,p=>{p.infrastructure=(p.infrastructure||0)+1;p.or+=5}],
    ['Transition énergétique',25,p=>{p.centrale++;p.acier+=10}],
    ['Fonds de recherche',10,p=>p.sci+=45]
  ];
  const focuses=[['Éducation','science'],['Développement économique','economy'],['Cohésion sociale','stability'],['Transition énergétique','energy']];
  function council(p){
    const fi=$('#fiche'),orders=$('#ordres');fi.replaceChildren();orders.replaceChildren();
    const intro=document.createElement('p');intro.textContent='Définis les priorités de développement et suis les objectifs de ton gouvernement.';fi.append(intro);
    const title=document.createElement('h3');title.textContent='Objectifs nationaux';fi.append(title);renderGoals(p,fi);
    const pt=document.createElement('h3');pt.textContent='Programmes publics';fi.append(pt);
    for(const [name,cost,apply] of projects){const b=document.createElement('button');b.textContent=name+' · '+cost+' Md';b.disabled=p.or<cost;b.onclick=()=>{if(p.or<cost)return;p.or-=cost;apply(p);log('Programme lancé : '+name+'.');maj()};orders.append(b)}
    const ft=document.createElement('h3');ft.textContent='Priorité gouvernementale · 12 mois';fi.append(ft);
    const cur=document.createElement('p');cur.className='focus-current';cur.textContent=p.programme&&p.programmeUntil>mois?'Priorité actuelle : '+p.programme+' ('+(p.programmeUntil-mois)+' mois).':'Aucune priorité spéciale en cours.';fi.append(cur);
    for(const [name,key] of focuses){const b=document.createElement('button');b.textContent='Priorité : '+name+' · 5 Md';b.disabled=p.or<5||p.programmeUntil>mois;b.onclick=()=>{if(p.or<5||p.programmeUntil>mois)return;p.or-=5;p.programme=key;p.programmeUntil=mois+12;log('Priorité gouvernementale : '+name+'.');maj()};orders.append(b)}
  }
  $('#carte').addEventListener('dblclick',e=>{
    const path=e.target.closest?.('#pays path');if(!path||glisse)return;
    const i=Number(path.dataset.i);if(!Number.isInteger(i)||!P[i])return;
    const country=P[i].maitre;if(!Number.isInteger(country)||!P[country])return;
    e.preventDefault();
    if(moi==null){
      sel=country;onglet='Pays';$('#accueil').hidden=true;
      choisir(country);
      const pick=[...$('#ordres').querySelectorAll('button')].find(b=>b.textContent.trim()==='Diriger ce pays'&&!b.disabled);
      if(pick)pick.click();
      return;
    }
    sel=country;onglet=country===moi?'Pays':'Diplomatie';
    choisir(country);menu.hidden=false;maj();
  });
  $('#nouveau').addEventListener('close',()=>{
    if(mode==='solo'&&!enLigne&&moi==null){$('#nom').textContent='Double-clique sur un pays';if($('#annonce').textContent.includes('Clic droit'))$('#annonce').textContent='Double-clique sur le pays que tu veux diriger.'}
  });
  const oldMaj=maj;
  maj=()=>{
    oldMaj();const me=moi==null?null:P[moi];
    if(me){if(!IC.Conseil)IC.Conseil='🏛';const tabs=$('#onglets');
      if(![...tabs.children].some(b=>b.title==='Conseil')){const b=document.createElement('button');b.title='Conseil';b.textContent=IC.Conseil;b.onclick=()=>{onglet='Conseil';menu.hidden=false;maj()};tabs.append(b)}
      for(const b of tabs.children)if(b.title==='Conseil')b.className=onglet==='Conseil'?'on':'';
    }
    if(me&&onglet==='Conseil'){council(me);return}
    if(onglet==='Pays')addBio($('#fiche'),me||P[sel]);
    else if(onglet==='Diplomatie'&&sel!=null&&P[sel]&&sel!==moi)addBio($('#fiche'),P[sel]);
    else if(!me&&sel!=null&&P[sel])addBio($('#fiche'),P[sel]);
  };
  const oldTour=tour;
  tour=()=>{
    for(let i=MONDE_EVTS.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[MONDE_EVTS[i],MONDE_EVTS[j]]=[MONDE_EVTS[j],MONDE_EVTS[i]]}
    oldTour();
    for(const p of P){if(!p.vivant)continue;if(p.infrastructure)p.or+=p.infrastructure*1.25;
      if(p.programmeUntil>mois){if(p.programme==='science')p.sci+=2;else if(p.programme==='economy')p.or+=1.5;else if(p.programme==='stability')p.stab=clamp(p.stab+.5,0,95);else if(p.programme==='energy')p.acier+=1.5}
      else if(p.programme){p.programme='';p.programmeUntil=0}
    }
    if(moi!=null)maj();
  };
})();
