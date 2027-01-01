/* Fixed full-board lessons. Each layout and starting position is part of its grading contract. */
(() => {
  "use strict";
  const stages = [
    {
      id:"last-pup",
      title:"The last pup",
      chapter:"Warm-up",
      skill:"One dog left",
      focus:"Four dogs are already home. Look for the row and column still missing a dog.",
      rank:0,
      terrain:"AAAAAAAABAACAADACAADAEEAA",
      answer:"03142",
      given:[8, 11, 19, 22]
    },
    {
      id:"corner-chain",
      title:"Corners count",
      chapter:"Warm-up",
      skill:"Linked singles",
      focus:"Check the diagonals around the two starting dogs. Place one forced dog, then look again.",
      rank:0,
      terrain:"ABBBBABBBCABBBBAAADBEEAAA",
      answer:"24031",
      given:[9, 18]
    },
    {
      id:"colour-lock",
      title:"Claim a colour",
      chapter:"Group deductions",
      skill:"Row and colour lock",
      focus:"When every opening in a row belongs to one colour, that row claims the colour for its dog.",
      rank:1,
      terrain:"ABCCCABCDCAEEDEAEEEEEEEEE",
      answer:"41302",
      given:[]
    },
    {
      id:"common-block",
      title:"The shared block",
      chapter:"Group deductions",
      skill:"Overlapping exclusions",
      focus:"Compare the possible homes in one colour. Find an outside tile that every option would block.",
      rank:2,
      terrain:"AABBCBAABBBBAABBBBAADDDDEDDDDFEEEDDD",
      answer:"420351",
      given:[]
    },
    {
      id:"reserved-pair",
      title:"Room for two",
      chapter:"Group deductions",
      skill:"Reserved pairs",
      focus:"Two groups can reserve the same two rows, columns or colours. Only their dogs can use those spaces.",
      rank:3,
      terrain:"AAABCCCAABBBBBAAABBBBAADBBBBAAEEBBFEEEEBBBEEEEGGB",
      answer:"5302614",
      given:[]
    },
    {
      id:"reserved-triple",
      title:"Three reservations",
      chapter:"Group deductions",
      skill:"Reserved triples",
      focus:"Track three groups together. Their three dogs can fill a set of spaces that other dogs must leave free.",
      rank:4,
      terrain:"AABBBCDDDAEEBBCDDDAFFBBDDGDADFFBBDGGADDFBDDGGDDDDDDDDGDHHHDDDIIHHDDDDIIIHHDIIIIII",
      answer:"524038617",
      given:[]
    },
    {
      id:"one-assumption",
      title:"What if?",
      chapter:"Lookahead",
      skill:"One forced reply",
      focus:"Imagine a dog on a candidate tile. If the next forced dog leaves a group empty, cross out the original candidate.",
      rank:5,
      terrain:"ABBBBBBACCCBBBCCCBBBDCCCEBDDEEEEEDDEEEFFDDEEGFFDD",
      answer:"0513642",
      given:[]
    },
    {
      id:"consequence-chain",
      title:"Follow the chain",
      chapter:"Lookahead",
      skill:"Linked forced replies",
      focus:"Keep a possible dog in mind for two or three forced replies. Where does a group lose its last home?",
      rank:6,
      terrain:"AAAAAAABBAADDCCCCCAADDDDCCCAEEEDDDDCAEEEFDCCCAEGGFFFCFAEGHHFFCFEEGHHFFFFEEEHHFFFI",
      answer:"704162538",
      given:[9]
    },
    {
      id:"long-chain",
      title:"Hold the thread",
      chapter:"Lookahead",
      skill:"Extended forced chain",
      focus:"Follow a longer sequence of forced placements. One contradiction at the end rules out the starting tile.",
      rank:7,
      terrain:"DAAAABCCDDABBBBCDDABBCCCEEEBBBCCEHECCCCGEHEFHHCCEHEFFHCCEHHHHHHH",
      answer:"15027364",
      given:[]
    },
    {
      id:"split-case",
      title:"Either way",
      chapter:"Advanced cases",
      skill:"One branching decision",
      focus:"An assumption may leave two possible replies. Check every branch before ruling out the starting tile.",
      rank:8,
      terrain:"DAAAACCCDAABBBBCDDABBCCCDEEBBBCCEEHHHHCGEHHFHHCCEHFFHHCCEHFHHHHH",
      answer:"15027364",
      given:[]
    },
    {
      id:"nested-case",
      title:"The final trial",
      chapter:"Advanced cases",
      skill:"Nested alternatives",
      focus:"Keep track of a choice inside another choice. Every alternative must fail before you cross out the original tile.",
      rank:9,
      terrain:"DDBBBBBBCCDDBDBABBBCDDDDAABBBCAAAAABBBBBAAAABBEBBEFAAAAAEEEEFHAAAAIGEGFHAJJIIGGGHHHJHHIIGGHHHHHHHGGG",
      answer:"8624907531",
      given:[]
    }
  ];
  const extras=globalThis.DOG_DOKU_PACKS || (typeof require==="function"?require("./packs.js") && globalThis.DOG_DOKU_PACKS:[]);
  const all=stages.concat(extras);
  all.forEach((stage,i)=>{stage.number=i+1;stage.size=stage.answer.length;stage.pack=i>=stages.length;});
  const collection=stage=>stage && stage.pack?extras:stages;
  function map(stage){
    return {size:stage.size,cells:Array.from(stage.terrain,c=>c.charCodeAt(0)-65),
      solution:Array.from(stage.answer,(col,row)=>row*stage.size+parseInt(col,36))};
  }
  function config(stage){
    return globalThis.DogDoku.settings({size:stage.size,logic:stage.rank===0?"direct":stage.rank<=2?"layered":"deep",lives:0,hints:-1,auto:false});
  }
  const get=id=>all.find(stage=>stage.id===id);
  const label=stage=>"Level "+String(stage.number).padStart(2,"0");
  globalThis.DogDokuCourse={stages,extras,all,collection,map,config,get,label};
})();
