/* Complément des cartes 1914/1939 : bornes, territoire et centre cartographique. */
const DETAIL=(()=>{
  const svg=document.getElementById('carte');
  const probe=document.createElementNS('http://www.w3.org/2000/svg','path');
  probe.setAttribute('visibility','hidden');
  svg.appendChild(probe);
  const data=MONDE.map(country=>{
    probe.setAttribute('d',country.d);
    let box;
    try{box=probe.getBBox()}catch(e){box={x:0,y:0,width:60,height:40}}
    const x=Number.isFinite(box.x)?box.x:0,y=Number.isFinite(box.y)?box.y:0;
    const w=Math.max(1,Number.isFinite(box.width)?box.width:60);
    const h=Math.max(1,Number.isFinite(box.height)?box.height:40);
    return {b:[x,y,x+w,y+h],r:[['Territoire national',country.d]],v:[['Centre administratif',x+w/2,y+h/2]]};
  });
  probe.remove();
  return data;
})();
