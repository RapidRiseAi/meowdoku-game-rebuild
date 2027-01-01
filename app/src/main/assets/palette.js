/* Swatches are separated in OKLab. Neighbouring regions get a wider separation. */
(() => {
  "use strict";
  const hex=["#18b7a0","#ffcf38","#3565c5","#f45e62","#a00d7c","#7bf4f4","#096d09","#f9b4f9","#611515","#34ef34","#0d0da0","#ef34ef"];
  function linear(v){v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}
  const rgb=hex.map(s=>[1,3,5].map(i=>linear(parseInt(s.slice(i,i+2),16))));
  const swatches=rgb.map(([r,g,b],i)=>{
    const luminance=.2126*r+.7152*g+.0722*b;
    return {fill:hex[i],ink:luminance>.19?"#211725":"#ffffff"};
  });
  const lab=rgb.map(([r,g,b])=>{
    const l=Math.cbrt(.41222147*r+.53633254*g+.05144599*b),m=Math.cbrt(.2119035*r+.68069955*g+.10739696*b),s=Math.cbrt(.08830246*r+.28171884*g+.62997870*b);
    return [.21045426*l+.79361779*m-.00407205*s,1.9779985*l-2.4285922*m+.45059371*s,.02590404*l+.78277177*m-.80867577*s];
  });
  const distance=lab.map(a=>lab.map(b=>Math.hypot(...a.map((v,i)=>v-b[i]))));
  function neighbours(cells,n){
    const sets=Array.from({length:n},()=>new Set());
    function add(a,b){if(a!==b){sets[a].add(b);sets[b].add(a);}}
    cells.forEach((a,i)=>{if(i%n)add(a,cells[i-1]);if(i>=n)add(a,cells[i-n]);});
    return sets;
  }
  function assign(cells,n){
    const edges=neighbours(cells,n),order=edges.map((_,i)=>i).sort((a,b)=>edges[b].size-edges[a].size);
    const mapping=Array(n).fill(-1);
    function fit(minimum,budget){
      let visits=0;
      function place(k,used){
        if(k===n)return true;
        if(++visits>budget)return false;
        const region=order[k],assigned=[...edges[region]].map(g=>mapping[g]).filter(c=>c>=0);
        const choices=[];
        for(let c=0;c<n;c++){
          if(used & (1<<c))continue;
          const closest=assigned.reduce((d,i)=>Math.min(d,distance[i][c]),1);
          if(closest>=minimum)choices.push([c,closest]);
        }
        choices.sort((a,b)=>b[1]-a[1] || a[0]-b[0]);
        for(const [c] of choices){
          mapping[region]=c;if(place(k+1,used|(1<<c)))return true;mapping[region]=-1;
        }
        return false;
      }
      return place(0,0);
    }
    if(!fit(.25,600) && !fit(.215,2200) && !fit(.20,6000))fit(0,n+1);
    return mapping;
  }
  globalThis.DogDokuPalette={swatches,distance,neighbours,assign};
  if(typeof module!=="undefined")module.exports=globalThis.DogDokuPalette;
})();
