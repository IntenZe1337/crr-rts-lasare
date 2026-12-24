/* Hänvisningar i löptext, på svenska och engelska. Modulen läser ut artikel,
   punkt, led, stycke, avsnitt och rättsakt ur texten och länkar bara till mål
   som finns i läsaren. Källtexten ändras aldrig, textnoderna delas enbart. */
'use strict';
window.irkReferences=function({get,known=()=>false,acts,external,headingOf,headings=()=>[],ecbPoint}){
  const ORD={en:['first','second','third','fourth','fifth','sixth','seventh','eighth'],
    sv:['första','andra','tredje','fjärde','femte','sjätte','sjunde','åttonde']};
  const WORDS={one:'I',two:'II',three:'III',four:'IV',five:'V',six:'VI',seven:'VII',eight:'VIII',nine:'IX',ten:'X',
    ett:'I',två:'II',tre:'III',fyra:'IV',fem:'V',sex:'VI',sju:'VII',åtta:'VIII',nio:'IX',tio:'X'};
  // Här är de svenska länkarna redan granskade på punkt- och ledsnivå.
  const REVIEWED=new Set(['crr','dcrd','d439','d529','d930','d171','gdod','gpd','gdt']);
  const GUIDE=new Set(['gdod','gpd','gdt','hval','gcrm']);
  const SKIP='.cp,.cpen,.chips,.mod,.an,button,.ph,.ecb-page,.pn,.pl,script,style,.at>.an,.refNotice,.ecb-notice';
  const BLOCK='p,td,th,li,h2,h3,h4,figcaption,caption,summary,.pc,.pb,.ast,.dochead,div';
  const roman=/^(?:x{0,3}(?:ix|iv|v?i{1,3}|v)|x{1,3})$/i;

  /* Rättsakter. Numret avgör målet, inte rubriken. */
  const ACT=/\b(?:(?:Implementing|Delegated)\s+)?(regulations?|directives?|(?:framework\s+)?decisions?|recommendations?|(?:genomförande|delegerade?\s+)?förordning(?:en|arna|ar)?|(?:genomförande)?direktiv(?:et|en)?|(?:genomförande|ram)?beslut(?:et)?|rekommendation(?:en)?)\s*(?:\((?:EU|EC|EEC|EG|EEG)(?:,\s*Euratom)?\)\s*)?(?:n(?:o|r)\.?\s*)?(\d{2,4})\/\s?(\d{1,4})(?:\/\s?(?:EU|EC|EEC|EG|EEG))?/gi;
  // Fler nummer i samma uppräkning, även med fotnotstecken eller datum emellan.
  const MORE=/^((?:\s*\(\s*\d{0,3}\s*\))?\s*(?:,\s*(?:and|or|och|eller|samt)?|and|or|och|eller|samt|respektive)\s*)((?:\((?:EU|EC|EEC|EG|EEG)(?:,\s*Euratom)?\)\s*)?(?:n(?:o|r)\.?\s*)?(?=\d))(\d{2,4})\/\s?(\d{1,4})(?:\/\s?(?:EU|EC|EEC|EG|EEG))?(?![\/\d])/i;
  // "Regulation EU (No) 575/2013" och liknande omkastningar i källorna.
  const BARE=/\b(2013\/36\/E[UG]|575\/2013(?:\/EU)?)\b/g;
  const NAMED=[
    [/\b(?:the |of )?CRR3?\b(?![23]\))/g,'crr'],[/\bCRD\b/g,'dcrd'],
    [/\bEBA\/GL\/2017\/16\b|(?:\[?EBA )?(?:Guidelines|GLs?) on (?:the )?PD(?: estimation)?(?: and| &|,) (?:the )?(?:estimation of )?LGD(?: estimation)?(?: and the treatment of defaulted (?:exposures|assets))?\]?|EBA:s riktlinjer (?:om|för) PD-(?: och|skattning)[^.;()\d]{0,70}/gi,'gpd'],
    [/\bEBA\/GL\/2016\/07\b|(?:\[?EBA )?(?:Guidelines|GLs?) on (?:the )?(?:application of the )?(?:DoD|definition of default)\]?/gi,'gdod'],
    [/\bEBA\/GL\/2019\/03\b|(?:EBA )?(?:Guidelines|GLs?) on (?:the )?(?:estimation of )?(?:downturn LGD(?: estimation)?|LGD appropriate for an economic downturn)/gi,'gdt'],
    [/\bEBA\/GL\/2020\/05\b|(?:EBA )?(?:Guidelines|GLs?) on (?:CRM|credit risk mitigation)\b/gi,'gcrm'],
    [/\bEBA\/REP\/2023\/(?:29|09)\b|(?:EBA )?supervisory handbook on (?:the )?validation(?: of (?:IRB )?rating systems)?/gi,'hval'],
    [/\bSSM Regulation\b/g,'x32013R1024'],
    [/\bCommission Delegated Regulation on (?:the )?materiality of extensions\b/g,'d529'],
    [/\bEBA:s riktlinjer (?:om|för) tillämpning(?:en)? av definitionen av fallissemang/gi,'gdod'],
    // Riktlinjerna avser utkast till dessa standarder. Bara granskade mål används.
    [/\bRTS on (?:the )?IRB (?:assessment )?methodology\b/gi,null,'d439'],
    [/\bRegulation (?:\(EU\) )?(?:No )?xx\/xxx? \[RTS on (?:the )?economic downturn\]/gi,null,'d930'],
    // Akter utan text i läsaren. De får inte läsas som det egna dokumentet.
    [/\bTFEU\b|\b(?:the )?Treaty on the Functioning of the European Union\b|\bEUF-fördraget\b|\bfördraget om Europeiska unionens funktionssätt\b/g,null,null,'TFEU'],
    [/\bTEU\b|\b(?:the )?Treaty on European Union\b|\bEU-fördraget\b|\bfördraget om Europeiska unionen\b(?!s)/g,null,null,'TEU'],
    [/\b(?:IFRS|IAS|IFRIC|SIC)\)?\s?\d+\b/g,null,null,'IFRS'],
    [/\bCEBS (?:Guidelines|GL)[^.;]{0,20}/g,null,null,'CEBS'],
    [/\bECB\/2018\/26\b|\bECB Regulation on discretion on materiality threshold/g,null,null,'ECB'],
    [/\bEBA Guidelines on (?:SREP|internal governance|outsourcing|SRT|sVaR|(?:the )?IRC)\b/g,null,null,'EBA'],
    [/\b[Ff]inal [Dd]raft RTS on assessment methodology for IMA and significant share/g,null,null,'EBA'],
    [/\bFinal [Dd]raft RTS on the conditions for assessing the materiality of extensions\b/g,null,null,'EBA'],
    [/\bDigital Operational Resilience Act\b/g,null,null,'DORA'],
    [/\bEBA [Rr]egulation\b/g,null,null,'EBAREG'],
    [/\bCouncil Regulation on SSM\b/g,'x32013R1024'],
    [/\bCapital Requirements Directive\b/g,'dcrd'],
    [/\bCapital Requirements Regulation\b/g,'crr'],
    [/\b(?:the )?Charter\b|\bstadgan\b/g,null,null,'CHARTER']
  ];
  // Standarder och beslut som nämns med en egen beteckning, med den förordning som innehåller texten.
  const STANDARD={IFRS9:'32016R2067',IFRS10:'32012R1254',IFRS13:'32012R1255',IAS39:'32008R1126','ECB/2018/26':'32018R1845',ECBRegulationondiscretiononmaterialitythreshold:'32018R1845',
    EBAGuidelinesonSREP:'EBA-GL-2022-03',EBAGuidelinesoninternalgovernance:'EBA-GL-2017-11',EBAGuidelinesonoutsourcing:'EBA-GL-2019-02',EBAGuidelinesonSRT:'EBA-GL-2014-05',
    EBAGuidelinesonsVaR:'EBA-GL-2012-02',EBAGuidelinesontheIRC:'EBA-GL-2012-03',EBAGuidelinesonIRC:'EBA-GL-2012-03',
    FinaldraftRTSonassessmentmethodologyforIMAandsignificantshare:'EBA-RTS-2016-07',FinalDraftRTSontheconditionsforassessingthematerialityofextensions:'EBA-RTS-2024-15',FinaldraftRTSontheconditionsforassessingthematerialityofextensions:'EBA-RTS-2024-15',
    DigitalOperationalResilienceAct:'32022R2554',EBARegulation:'32010R1093',EBAregulation:'32010R1093'};
  function celex(kind,a,b){
    const reg=/regul|förord/i.test(kind);
    let year,num;
    if(a.length===4&&(+a>=2015||!reg)&&+a<2100&&+a>1950){year=a;num=b}
    else if(b.length===4){num=a;year=b}
    else if(a.length===2&&!reg){year='19'+a;num=b}
    else if(b.length===2){num=a;year='19'+b}
    else return null;
    const type=reg?'R':/direc|direkt/i.test(kind)?'L':/recomm|rekomm/i.test(kind)?'H':/framework|rambeslut/i.test(kind)?'F':'D';
    return '3'+year+type+num.padStart(4,'0');
  }
  function mentions(text,lang){
    const out=[];
    const add=(m,doc,code,kind)=>{const s=m.index,e=s+m[0].length;
      if(!out.some(x=>x.start<e&&s<x.end))out.push({start:s,end:e,doc,code,kind})};
    for(const m of text.matchAll(ACT)){
      const code=celex(m[1],m[2],m[3]);
      if(!code)continue;
      const sort=/regul|förord/i.test(m[1])?'R':/direc|direkt/i.test(m[1])?'L':'D';
      add(m,acts(code),code,sort);
      // "direktiven 2006/48/EG och 2006/49/EG": samma slag av akt fortsätter uppräkningen.
      for(let p=m.index+m[0].length,n;n=MORE.exec(text.slice(p));p+=n[0].length){
        // Ett årtal i "2013/36/EU" skiljer sig från "nr 1093/2010" genom sin form.
        const next=celex(m[1],n[3],n[4]);if(!next)break;
        const k={index:p+n[1].length,0:n[0].slice(n[1].length)};add(k,acts(next),next,sort)
      }
    }
    for(const m of text.matchAll(/\b(Regulation|Directive)\s+EU\s+(?:\(No\)|No)\s+(\d+)\/(\d{4})/g)){const code=celex(m[1],m[2],m[3]);add(m,acts(code),code,m[1][0]==='R'?'R':'L')}
    for(const m of text.matchAll(BARE))add(m,m[1].startsWith('2013')?'dcrd':'crr',null,m[1].startsWith('2013')?'L':'R');
    for(const [re,doc,draft,name] of NAMED)for(const m of text.matchAll(re)){
      if(/^the |^of /.test(m[0])){const n=m[0].indexOf(' ')+1;m.index+=n;m[0]=m[0].slice(n)}
      const at=out.length;add(m,doc,null,name?(name==='EBAREG'||name==='DORA'?'R':'T'):draft?'R':doc==='dcrd'?'L':GUIDE.has(doc)?'G':'R');
      if(out.length>at){out[at].draft=draft;out[at].name=name;out[at].code=STANDARD[m[0].replace(/[\s)]/g,'')]||null;
        if(/2023\/09/.test(m[0]))out[at].reason='Källan anger EBA/REP/2023/09. Handboken har beteckningen EBA/REP/2023/29.'}
    }
    // Övriga riktlinjer och utkast från EBA finns som utdrag.
    for(const m of text.matchAll(/\bEBA\/(GL|RTS)\/(\d{4})\/(\d{1,2})\b/g))add(m,null,`EBA-${m[1]}-${m[2]}-${m[3].padStart(2,'0')}`,'G');
    return out.sort((x,y)=>x.start-y.start);
  }

  /* Uppräkningar. Varje post ärver de nivåer som inte upprepas. */
  const seps={en:/^(?:\s*,\s*(?:and|or)\s+|\s*,\s*|\s+(?:and|or|to|and\/or|as well as)\s+|\s+to(?=\d)|\s*[–-]\s*)/,
    sv:/^(?:\s*,\s*(?:och|eller|samt)\s+|\s*,\s*|\s+(?:och|eller|samt|till|respektive)\s+|\s*[–-]\s*)/};
  const isRange=s=>/^\s*(?:[–-]|to|till)\s*$/.test(s);
  const kind=s=>/^\d/.test(s)?'n':roman.test(s)&&!/^[cdlm]$/i.test(s)?'r':'a';
  function inherit(prev,part){
    // "(1)(a) och (b)": byt den nivå som har samma slag av beteckning.
    const k=kind(part);
    for(let i=prev.length-1;i>0;i--)if(prev[i]&&kind(prev[i])===k)return prev.slice(0,i).concat(part);
    // "(h) och (i)", "(i) och (l)": i kan vara både bokstav och romersk siffra.
    const last=prev.at(-1);
    if(k!=='n'&&prev.length>1&&last&&!/^\d/.test(last)&&part.length<=2)return prev.slice(0,-1).concat(part);
    return prev.concat(part)
  }
  const parens=s=>[...s.matchAll(/\(\s?(\w{1,5})\s?\)/g)].map(m=>m[1].toLowerCase());

  // "Article 144(1), point (d) of Article 174": ledet hör till nästa artikel.
  const nextOwns=/^(?:(?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+|\s*[–-]\s*)(?:points?\s+)?(?:\(\w{1,5}\))+)*(?:\s+or both)?\s+(?:of|in)\s+(?:(?:the\s+)?\w+\s+subparagraph\s+of\s+)?(?:Article|paragraph|Annex|that Article)/;
  function enTail(text,pos,item){
    // ", first subparagraph", ", point (a)(i)", " and (b)" efter ett artikelnummer.
    const several=many(text,item,'en');if(several)return several;
    const out=[item];let last=item,p=item.end;
    for(;;){
      const rest=text.slice(p);let m;
      if(m=/^(?:,\s*|\s+)?(?:the\s+)?(first|second|third|fourth|fifth|sixth|seventh|eighth)\s+sub-?paragraph\b/.exec(rest)){
        last.st=1+ORD.en.indexOf(m[1]);p+=m[0].length;last.end=p;continue
      }
      if((m=/^,?\s*sub-?paragraph\s+(\d)\b/.exec(rest))&&!last.st){last.st=+m[1];p+=m[0].length;last.end=p;continue}
      if(!last.tail&&(m=/^,?\s*(?:in\s+)?(?:points?|paragraphs?|sub-?paragraphs?(?=\s\()|letters?)\s+((?:\(\w{1,5}\))+|\d+[a-z]?\b(?:\(\w{1,5}\))*|[a-hj-z]\b)/.exec(rest))&&!nextOwns.test(rest.slice(m[0].length))){
        const raw=m[1].startsWith('(')?parens(m[1]):[/^\w+/.exec(m[1])[0],...parens(m[1])];
        last.comps=last.comps.concat(raw);last.tail=true;p+=m[0].length;last.end=p;continue
      }
      const s=seps.en.exec(rest);
      if(s){
        const after=rest.slice(s[0].length);
        if((m=/^(?:points?\s+)?((?:\(\w{1,5}\))+)/.exec(after))&&last.comps.length>1&&!(/point/.test(m[0])&&nextOwns.test(after.slice(m[0].length)))){
          const parts=parens(m[1]);let comps=inherit(last.comps,parts[0]).concat(parts.slice(1));
          const start=p+s[0].length,next={start,end:start+m[0].length,comps,st:last.st,range:isRange(s[0]),tail:true};
          out.push(next);last=next;p=next.end;continue
        }
      }
      break
    }
    return out
  }
  const enNumber=/^(\d+[a-z]{0,2})((?:\s?\(\w{1,5}\))*)(?![\/\d%])/;
  function enArticles(text,start,pos){
    const items=[];let m=enNumber.exec(text.slice(pos));if(!m)return items;
    let first={start,end:pos+m[0].length,comps:[m[1],...parens(m[2])]};
    let group=enTail(text,pos,first);items.push(...group);
    for(;;){
      const last=items.at(-1),rest=text.slice(last.end),s=seps.en.exec(rest);if(!s)break;
      const at=last.end+s[0].length;
      if(!(m=enNumber.exec(text.slice(at))))break;
      if(/^\s+(?:of\s+)?(?:January|February|March|April|May|June|July|August|September|October|November|December|days|months|years|%|per)/.test(text.slice(at+m[0].length)))break;
      group=enTail(text,at,{start:at,end:at+m[0].length,comps:[m[1],...parens(m[2])],range:isRange(s[0])});
      items.push(...group)
    }
    return items
  }

  /* Svensk form: 181.1 j, 153.5 andra stycket, 3.1, led 53, 4.2 i i förordning. */
  const svNumber=/^(\d+[a-z]{0,2})(?:\.(\d+[a-z]?))?(?:\.(\d+[a-z]?))?(?![\/\d%]|,\d+\s*%)/;
  function svLetter(rest){
    const m=/^\s+((?:[a-hj-z]|i(?=\s+i\s|[,.;)]|\s+(?:och|eller|samt)\s+[a-z]\b))(?:\s+(?:(iii|ii|iv|vi{0,3}|ix)|(i)(?=\s+i\s|[,.;)]|$|\s+(?:och|eller)\s+i)))?)(?=[\s,.;:)–-]|$)/.exec(rest);
    if(!m||/^\s+[ivx]\s+(?:de[nt]|artik|föror)/.test(m[0]))return null;
    return {text:m[0],parts:m[1].split(/\s+/)}
  }
  // "artikel 42, tredje och sjätte styckena": varje stycke blir en egen post.
  const MANY={en:/^,?\s*(?:the\s+)?((?:first|second|third|fourth|fifth|sixth|seventh)(?:(?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+)(?:first|second|third|fourth|fifth|sixth|seventh|eighth))+)\s+sub-?paragraphs?\b/,
    sv:/^,?\s+((?:första|andra|tredje|fjärde|femte|sjätte|sjunde)(?:(?:,\s*|\s+(?:och|eller|samt|till)\s+)(?:andra|tredje|fjärde|femte|sjätte|sjunde|åttonde))+)\s+styck(?:et|ena)(?![\wåäö])/};
  // Samma form efter en bilagas punkt, även med ett enda stycke.
  const ANY={en:/^,?\s*(?:the\s+)?(?:first|second|third|fourth|fifth|sixth)(?:(?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+)(?:second|third|fourth|fifth|sixth))*\s+sub-?paragraphs?\b/,
    sv:/^,?\s+(?:första|andra|tredje|fjärde|femte|sjätte)(?:(?:,\s*|\s+(?:och|eller|samt|till)\s+)(?:andra|tredje|fjärde|femte|sjätte))*\s+styck(?:et|ena)(?![\wåäö])/};
  function many(text,item,lang){
    const m=MANY[lang].exec(text.slice(item.end));if(!m||item.st)return null;
    const at=item.end+m[0].indexOf(m[1]),words=[...m[1].matchAll(/[a-zåäö]+/g)].filter(k=>ORD[lang].includes(k[0]));
    const out=words.map((k,i)=>({...item,start:at+k.index,end:at+k.index+k[0].length,st:1+ORD[lang].indexOf(k[0]),
      range:i>0&&/^\s*(?:to|till)\s*$/.test(m[1].slice(words[i-1].index+words[i-1][0].length,k.index))}));
    out[0].start=item.start;out.at(-1).end=item.end+m[0].length;return out
  }
  function svTail(text,item){
    const several=many(text,item,'sv');if(several)return several;
    const out=[item];let last=item,p=item.end;
    for(;;){
      const rest=text.slice(p);let m;
      if(m=/^,?\s+(första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde)\s+stycket\b/.exec(rest)){last.st=1+ORD.sv.indexOf(m[1]);p+=m[0].length;last.end=p;continue}
      if(!last.tail&&(m=/^,?\s+(?:led(?:en|et)?|punkt(?:en|erna)?)\s+(\d+[a-z]?|[a-z])\b(?:\s+(iii|ii|iv|v)\b)?/.exec(rest))&&!/^(?:(?:,\s*|\s+(?:och|eller|samt)\s+|\s*[–-]\s*)(?:\d+[a-z]?|[a-z])\b)*\s+i\s+(?:artik|punkt|bilaga|den|samma)/.test(rest.slice(m[0].length))){
        last.comps=last.comps.concat([m[1],m[2]].filter(Boolean));last.tail=true;p+=m[0].length;last.end=p;continue
      }
      const l=svLetter(rest);
      if(l&&(last===item||last.st)&&!last.lettered){last.comps=last.comps.concat(l.parts);last.lettered=true;p+=l.text.length;last.end=p;continue}
      const s=seps.sv.exec(rest);
      if(s&&last.comps.length>1&&/^(?:[a-z]|i{2,3}|iv|\d+(?=\)))$/.test(last.comps.at(-1))){
        const after=rest.slice(s[0].length),n=/^(?:led\s+)?([a-z]|i{2,3}|iv|vi{0,3})(?=[\s,.;:)]|$)(?!\s+(?:artik|punkt|led\b|den\b|det\b|denna|detta|samma|förord|direkt))/.exec(after);
        // "92.4 a och g och i relevanta fall": här är i en preposition.
        if(n&&n[1]==='i'&&/^i\s+(?:bilag|enlighet|relevant|förekommande|tillämplig|fråga|samband|syfte|fall\b|vissa|de\b)/.test(after))break;
        if(n){const start=p+s[0].length,next={start,end:start+n[0].length,comps:inherit(last.comps,n[1]),st:last.st,range:isRange(s[0]),lettered:true};
          out.push(next);last=next;p=next.end;continue}
      }
      break
    }
    return out
  }
  function svArticles(text,start,pos){
    const items=[];let m=svNumber.exec(text.slice(pos));if(!m)return items;
    items.push(...svTail(text,{start,end:pos+m[0].length,comps:[m[1],m[2],m[3]].filter(Boolean)}));
    for(;;){
      const last=items.at(-1),s=seps.sv.exec(text.slice(last.end));if(!s)break;
      const at=last.end+s[0].length;if(!(m=svNumber.exec(text.slice(at))))break;
      if(/^\s+(?:januari|februari|mars|april|maj|juni|juli|augusti|september|oktober|november|december|dagar|månader|år|%|procent)/.test(text.slice(at+m[0].length)))break;
      items.push(...svTail(text,{start:at,end:at+m[0].length,comps:[m[1],m[2],m[3]].filter(Boolean),range:isRange(s[0])}))
    }
    return items
  }

  /* Del, avdelning, kapitel, avsnitt i valfri ordning. */
  const NUM='(?:(?:Seven|sju)\\s+[AaBb]\\b|[IVX]+[aAbB]?\\b|\\d+(?:\\.\\d+)*[aAbB]?\\b|One\\b|Two\\b|[Tt]hree\\b|Four\\b|Five\\b|Six\\b|Seven\\b|Eight\\b|Nine\\b|Ten\\b|ett\\b|två\\b|tre\\b|fyra\\b|fem\\b|sex\\b|sju\\b|åtta\\b|nio\\b|tio\\b)';
  const HEAD={en:'(Parts?|Titles?|Chapters?|Sub-?[Ss]ections?|Sections?|sub-section|sections?(?=\\s+\\d))',sv:'([Dd]el(?:arna)?|[Aa]vdelning(?:arna|en)?|[Kk]apitel|[Uu]nderavsnitt|[Aa]vsnitt(?:en)?)'};
  const LEVEL=w=>/^(?:part|del)/i.test(w)?'prt':/^(?:title|avdel)/i.test(w)?'tis':/^(?:chap|kap)/i.test(w)?'cpt':/^(?:sub|under)/i.test(w)?'sbs':'sct';
  // "Sections 3.3.2.1. and 3.4.4." har punkt efter numret.
  const DOT='(?:\\.(?=\\s(?:and|och)\\s\\d+\\.\\d))?';
  const headRe={};
  for(const l of ['en','sv'])headRe[l]=new RegExp('(?<![\\wåäö-])'+HEAD[l]+'\\s+('+NUM+')((?:'+DOT+'\\s*(?:,\\s*(?:and|or|och|eller|samt)?|and|or|och|eller|samt|to|till|[–-])\\s*'+NUM+')*)','g');
  const upper=n=>{const m=/^(seven|sju)\s+([ab])$/i.exec(n);return m?'VII'+m[2].toUpperCase():WORDS[n.toLowerCase()]||n};
  function structures(text,lang){
    const nodes=[];
    for(const m of text.matchAll(headRe[lang])){
      const nums=[{n:upper(m[2]),start:m.index,end:m.index+m[0].length-m[3].length}];
      let p=nums[0].end;
      for(const k of m[3].matchAll(new RegExp('('+DOT+'\\s*(?:,\\s*(?:and|or|och|eller|samt)?|and|or|och|eller|samt|to|till|[–-])\\s*)('+NUM+')','g')))
        {const s=p+k.index+k[1].length;nums.push({n:upper(k[2]),start:s,end:s+k[2].length,range:isRange(k[1])})}
      nodes.push({level:LEVEL(m[1]),nums,start:m.index,end:m.index+m[0].length})
    }
    const groups=[];
    for(const n of nodes){
      const g=groups.at(-1),gap=g&&text.slice(g.at(-1).end,n.start);
      if(g&&/^\s*(?:,|of|in|i|,\s*(?:of|in|i))?\s*$/.test(gap)&&!g.some(x=>x.level===n.level))g.push(n);else groups.push([n])
    }
    return groups
  }

  const STY={en:/\b((?:first|second|third|fourth|fifth|sixth|seventh|eighth)(?:(?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+)(?:the\s+)?(?:first|second|third|fourth|fifth|sixth|seventh|eighth))*)\s+sub-?paragraphs?\b(?:\s+of\s+(?:paragraph\s+(\d+[a-z]?)|this paragraph))?/gi,
    sv:/(?<![\wåäö])((?:första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde)(?:(?:,\s*|\s+(?:och|eller|samt|till)\s+|[–-])(?:första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde))*)\s+styck(?:et|ena)(?![\wåäö])/gi};
  const localWord={en:/^\s*,?\s*(?:of|in|to|under)\s+this\s+(Regulation|Directive|Article|Annex|paragraph|subparagraph|Part|Title|Chapter|Section|chapter|section|point)\b|^\s*,?\s*(?:of|in|to|under)\s+these\s+([Gg]uidelines)\b/,
    sv:/^\s*,?\s*(?:i|av|till)\s+(?:denna|detta|den här|det här|dessa)\s+(förordning|direktiv|artikeln?|bilagan?|punkt(?:en)?|stycke|del|avdelning(?:en)?|kapit(?:el|let)|avsnitt(?:et)?|led(?:et)?)\b/};
  const thatWord={en:/^\s*,?\s*(?:of|in|to|under)\s+(?:that|the same|the latter|the said)\s+(Regulation|Directive|Decision|Article|Annex|paragraph)\b|^\s*,?\s*(?:of|in)\s+those\s+([Gg]uidelines)\b/,
    sv:/^\s*,?\s*(?:i|av|till)\s+(?:den|det|samma|nämnda|den nämnda|ovannämnda)\s+(förordning(?:en)?|direktiv(?:et)?|beslut(?:et)?|artikeln?|bilagan?|punkt(?:en)?)\b|^\s*,?\s*i\s+dessa\s+(riktlinjer)\b/};
  const joinAct={en:/^(?:,?\s*Template \d+|(?:,\s*[A-Z]\b)*\s+and\s+[A-Z]\b)?(?:,?\s*in the version in force on \d+ \w+ \d{4},?)?(?:,?\s*respectively,?)?\s*,?\s*(?:of|in|to|under|from|laid down in|set out in)?\s*(?:the\s+)?(?:Commission|Council|European Parliament and (?:of the )?Council)?\s*\[?$/i,
    sv:/^(?:,?\s*i den (?:version|lydelse) som (?:var i kraft|gällde) den \d+ \w+ \d{4},?|\s+första meningen)?\s*,?\s*(?:i|av|till|enligt)?\s*(?:de[nt]\s+)?(?:Europaparlamentets och rådets|kommissionens|rådets(?:\s+(?:första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde))?|EBA:s|ovannämnda)?\s*\[?$/i};
  const kindOf=w=>/guid|riktl/i.test(w)?'G':/reg|föro/i.test(w)?'R':/dir/i.test(w)?'L':/dec|besl/i.test(w)?'D':'';

  function analyse(text,lang,ctx){
    const marks=mentions(text,lang),refs=[],used=[];
    const free=(a,b)=>!used.some(x=>x[0]<b&&a<x[1]);
    const guide=GUIDE.has(ctx.doc)||ctx.doc==='ecb';
    const push=(items,type,extra={})=>{if(!items.length)return;refs.push({type,items,start:items[0].start,end:items.at(-1).end,...extra});used.push([items[0].start,items.at(-1).end])};
    // Artiklar, med eventuellt föregående led, stycke eller punkt.
    const artWord=lang==='en'?/\bArt(?:icles?|s?\.)\s+(?=\d)/g:/(?<![\wåäö])[Aa]rtik(?:el|eln|larna|lar)\s+(?=\d)/g;
    const preEn=/(?:\bpoints?\s+((?:\(\w{1,5}\))+|\d+[a-z]?|[a-z])((?:(?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+|\s*[–-]\s*)(?:\(\w{1,5}\))+)*)\s+(?:of|in)\s+)?(?:(?:the\s+)?(first|second|third|fourth|fifth|sixth)\s+sub-?paragraph\s+(?:of|in)\s+)?(?:paragraph\s+(\d+[a-z]?)\s+of\s+)?$/;
    const preSv=/(?:\b(?:led(?:en|et)?|punkt(?:en|erna)?)\s+(\d+[a-z]?|[a-z]|i{2,3}|iv)((?:(?:,\s*|\s+(?:och|eller|samt)\s+|\s*[–-]\s*)(?:\d+[a-z]?|[a-z]|i{2,3}|iv)(?=[\s,–-]))*)\s+i\s+)?(?:(första|andra|tredje|fjärde|femte|sjätte)\s+stycket\s+i\s+)?$/;
    for(const m of text.matchAll(artWord)){
      if(!free(m.index,m.index+1))continue;
      const items=(lang==='en'?enArticles:svArticles)(text,m.index,m.index+m[0].length);
      if(!items.length)continue;
      const before=text.slice(0,m.index),pre=(lang==='en'?preEn:preSv).exec(before);
      if(pre&&pre[0]&&items.length>=1&&free(pre.index,m.index)){
        const base=items[0],par=lang==='en'?pre[4]:null;
        if(par)base.comps=[base.comps[0],par,...base.comps.slice(1)];
        if(pre[3]&&!base.st)base.st=1+ORD[lang].indexOf(pre[3]);
        if(pre[1]&&items.length===1){
          const all=pre[2]||'',list=[];let cur=(pre[1].startsWith('(')?parens(pre[1]):[pre[1].toLowerCase()]);
          const p0=pre.index,p1=p0+pre[0].indexOf(pre[1])+pre[1].length;
          let comps=base.comps.concat(cur);
          list.push({start:p0,end:p1,comps,st:base.st});
          const it=lang==='en'?/((?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+|\s*[–-]\s*))((?:\(\w{1,5}\))+)/g:/((?:,\s*|\s+(?:och|eller|samt)\s+|\s*[–-]\s*))(\d+[a-z]?|[a-z]|i{2,3}|iv)/g;
          for(const k of all.matchAll(it)){
            const parts=lang==='en'?parens(k[2]):[k[2]];
            comps=inherit(comps,parts[0]).concat(parts.slice(1));
            list.push({start:p1+k.index+k[1].length,end:p1+k.index+k[0].length,comps,st:base.st,range:isRange(k[1])})
          }
          // Den sista posten bär hela den återstående texten.
          list.at(-1).end=base.end;push(list,'art',{base:{comps:base.comps,st:base.st}});continue
        }
        if(!pre[1])base.start=pre.index
      }
      push(items,'art')
    }
    // Bilagor.
    const annex=lang==='en'?/\bAnnex(?:es)?\s+([IVX]+|\d{1,2})\b((?:[,;]?\s*(?:Part\s+(?:[IVX\d]+|[A-D]\b)|Sections?\s+(?:\d+|[A-D]\b(?:\s+(?:or|and)\s+[A-D]\b)?)|(?:points?|paragraphs?)\s+\(?\d+\w*\)?(?:\(\w+\))*(?:\s+\(\w\))?)|(?:\s+and\s+[IVX]+\b))*)/g:
      /(?<![\wåäö])[Bb]ilag(?:a|an|orna)\s+([IVX]+|\d+)\b((?:,?\s*(?:del\s+[IVX\d]+|avsnitt\s+(?:\d+|[A-D]\b(?:\s+(?:eller|och)\s+[A-D]\b)?)|punkt(?:en)?\s+\d+\w*(?:\s+[a-hj-z]\b)?)|(?:\s+och\s+[IVX]+\b))*)/g;
    for(const m of text.matchAll(annex)){
      if(!free(m.index,m.index+1))continue;
      const number=/^\d+$/.test(m[1])?['','I','II','III','IV','V'][+m[1]]||m[1]:m[1];
      const and=/^\s+(?:and|och)\s+([IVX]+)\b/.exec(m[2]);
      const pre=(lang==='en'?/\b(?:Sections?\s+([A-D]|\d+))\s+(?:of|in)\s+(?:Part\s+([IVX\d]+)\s+(?:of|in)\s+)?$/:/(?<![\wåäö])avsnitt\s+([A-D]|\d+)\s+i\s+(?:del\s+([IVX\d]+)\s+i\s+)?$/).exec(text.slice(0,m.index));
      const first={start:pre?pre.index:m.index,end:m.index+m[0].length-m[2].length,comps:['b'+number]};
      if(and){const s=first.end+and[0].length-and[1].length;push([first,{start:s,end:s+and[1].length,comps:['b'+and[1]]}],'annex');continue}
      const part=/(?:Part|del)\s+([IVX\d]+|[A-D]\b)/i.exec(m[2]),sect=/(?:Sections?|avsnitt)\s+(\d+|[A-D]\b)/i.exec(m[2]),pt=/(?:points?|paragraphs?|punkt(?:en)?)\s+\(?(\d+\w*)\)?((?:\(\w+\))*|\s+\(?[a-z]\)?)/i.exec(m[2]);
      const pn=part?.[1]||pre?.[2];
      first.annex={part:pn&&(/^\d/.test(pn)?['','I','II','III'][+pn]:pn),sect:sect?.[1]||pre?.[1],pt:pt?.[1],sub:pt?.[2]?.replace(/[^\w]+/g,' ').trim().split(' ').filter(Boolean)||[]};
      first.end=m.index+m[0].length;
      const list=[first];
      if(pt)for(;;){
        const last=list.at(-1),s=seps[lang].exec(text.slice(last.end));if(!s)break;
        const at=last.end+s[0].length,n=/^(?:(?:points?|punkt(?:en|erna)?)\s+)?\(?(\d+[a-z]?)\)?(?![\/\d%.]\d?|\s*(?:%|days|months|years|dagar|månader|år\b))/.exec(text.slice(at));if(!n)break;
        list.push({start:at,end:at+n[0].length,comps:first.comps,annex:{...first.annex,pt:n[1],sub:[]},range:isRange(s[0])})
      }
      // Stycken i en bilagas punkt har inga egna mål men hör till hänvisningen.
      const tail=pt&&ANY[lang].exec(text.slice(list.at(-1).end));if(tail)list.at(-1).end+=tail[0].length;
      push(list,'annex')
    }
    // Skäl.
    for(const m of text.matchAll(lang==='en'?/\brecitals?\s+\(?(\d+)\)?/gi:/(?<![\wåäö])skäl(?:en)?\s+(\d+)\b/gi))
      if(free(m.index,m.index+1))push([{start:m.index,end:m.index+m[0].length,comps:['s'+m[1]]}],'recital');
    // Avdelningar, kapitel och avsnitt.
    for(const g of structures(text,lang)){
      const start=g[0].start,end=g.at(-1).end;if(!free(start,end))continue;
      const multi=g.findIndex(n=>n.nums.length>1),path={};
      for(const n of g)path[n.level]=n.nums[0].n;
      let items;
      if(multi<0)items=[{start,end,path}];
      else{
        const n=g[multi];items=n.nums.map(x=>({start:x.start,end:x.end,path:{...path,[n.level]:x.n},range:x.range}));
        items[0].start=start;items.at(-1).end=end
      }
      push(items,'part')
    }
    // Punkter i redovisningsstandarderna står i bilagor till förordningar.
    const ifrs=lang==='en'?/\bparagraphs?\s+(\d[\d.]*[A-Z]?(?:(?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+)\d[\d.]*[A-Z]?)*)\s+of\s+(?:the\s+)?(?:Annex\s+relating\s+to\s+)?(IFRS 9|IAS 39)\b/g:
      /(?<![\wåäö])punkt(?:en|erna)?\s+(\d[\d.]*[A-Z]?(?:(?:,\s*(?:och|eller)?\s*|\s+(?:och|eller|till)\s+)\d[\d.]*[A-Z]?)*)\s+i\s+(?:bilagan\s+(?:om|avseende)\s+)?(IFRS 9|IAS 39)\b/g;
    for(const m of text.matchAll(ifrs)){
      if(!free(m.index,m.index+1))continue;
      const at=m.index+m[0].indexOf(m[1]),items=[...m[1].matchAll(/\d+(?:\.\d+)*[A-Z]?/g)].map(k=>({start:at+k.index,end:at+k.index+k[0].length,comps:[k[0]]}));
      items[0].start=m.index;push(items,'ifrs',{code:m[2]==='IFRS 9'?'32016R2067':'32008R1126'})
    }
    const subparagraphs=(re,skip)=>{
      for(const m of text.matchAll(re)){
        if(!free(m.index,m.index+m[0].length)||skip?.(m))continue;
        const words=[...m[1].matchAll(/[a-zåäö]+/gi)].filter(k=>ORD[lang].includes(k[0].toLowerCase()));
        const items=words.map((k,i)=>({start:m.index+k.index,end:m.index+k.index+k[0].length,comps:[m[2]||null],st:1+ORD[lang].indexOf(k[0].toLowerCase()),range:i>0&&/^\s*(?:to|till|[–-])\s*$/.test(m[1].slice(words[i-1].index+words[i-1][0].length,k.index))}));
        items.at(-1).end=m.index+m[0].length;push(items,'local')
      }
    };
    // "the first subparagraph of paragraph 1" läses före den ensamma punkten.
    if(lang==='en')subparagraphs(STY.en,m=>!m[2]||/\b[Pp]oints?\s+[^.;]{0,60}(?:of|in)\s+(?:the\s+)?$/.test(text.slice(0,m.index)));
    // Punkter och led utan artikel avser den egna artikeln eller, i riktlinjer, dokumentet.
    const local=lang==='en'?/\b(?:(points?)\s+((?:\(\w{1,5}\))+)((?:(?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+|\s*[–-]\s*)(?:points?\s+)?(?:\(\w{1,5}\))+)*)(?:\s+(?:of|in)\s+(?:(?:the\s+)?(first|second|third|fourth|fifth|sixth)\s+sub-?paragraph(?:\s+of)?\s*)?(?:paragraphs?\s+(\d+[a-z]?))?(?:the\s+(first|second|third|fourth)\s+subparagraph)?)?|(paragraphs?|points?(?=\s+\d))\s+(\(?\d+[a-z]?\)?)((?:\(\w{1,5}\))*(?:,\s*points?\s+(?:\(\w{1,5}\))+)?))/gi:
      /(?<![\wåäö])([Pp]unkt(?:en|erna)?|[Ll]ed(?:en|et)?)\s+(\d+[a-z]?|[a-z](?=[\s,.;:)–-]|$))(?!\/)/g;
    for(const m of text.matchAll(local)){
      if(!free(m.index,m.index+1)||/\([A-Z]/.test(m[2]||''))continue;
      // "denna punkt i enlighet med", "ett led i den bedömning": i är en preposition.
      if(lang==='sv'&&m[2]==='i'&&!stepI(text,m)&&/^\s+[a-zåäö]{2,}/.test(text.slice(m.index+m[0].length))&&!/^\s+(?:och|eller|samt|till|ii+|iv)\b/.test(text.slice(m.index+m[0].length)))continue;
      let items=[];
      if(lang==='en'){
        if(m[1]){
          let comps=parens(m[2]);const st=m[4]||m[6],par=m[5];
          const p1=m.index+m[0].indexOf(m[2])+m[2].length;
          items.push({start:m.index,end:p1,comps:[par||null,...comps],st:st&&1+ORD.en.indexOf(st.toLowerCase())});
          for(const k of (m[3]||'').matchAll(/((?:,\s*(?:and|or)?\s*|\s+(?:and|or|to)\s+|\s*[–-]\s*)(?:points?\s+)?)((?:\(\w{1,5}\))+)/g)){
            const parts=parens(k[2]);const next=inherit([null,...comps],parts[0]).slice(1).concat(parts.slice(1));comps=next;
            items.push({start:p1+k.index+k[1].length,end:p1+k.index+k[0].length,comps:[par||null,...next],st:items[0].st,range:isRange(k[1].replace(/points?\s*$/,''))})
          }
          items.at(-1).end=m.index+m[0].replace(/\s+(?:of|in)?\s*$/,'').length
        }else{
          let first={start:m.index,end:m.index+m[0].length,comps:[m[8].replace(/[()]/g,''),...parens(m[9])],tail:/point/.test(m[9])};
          const list=enTail(text,0,first);items=list;
          for(;;){
            const last=items.at(-1),s=seps.en.exec(text.slice(last.end));if(!s)break;
            const at=last.end+s[0].length,n=/^(\(?\d+[a-z]?\)?)((?:\(\w{1,5}\))*)(?![\/\d%.]\d?|\s*(?:%|days|months|years|per|January|February|March|April|May|June|July|August|September|October|November|December))/.exec(text.slice(at));
            if(!n)break;
            items.push(...enTail(text,0,{start:at,end:at+n[0].length,comps:[n[1].replace(/[()]/g,''),...parens(n[2])],range:isRange(s[0])}))
          }
        }
      }else{
        const letter=/^led/i.test(m[1])&&/^[a-z]/.test(m[2])||/^[a-z]$/.test(m[2]);
        const make=(start,end,n)=>({start,end,comps:/^[a-z]/.test(n)?[null,n]:[n]});
        items=svTail(text,make(m.index,m.index+m[0].length,m[2]));
        for(;;){
          const last=items.at(-1),s=seps.sv.exec(text.slice(last.end));if(!s)break;
          const at=last.end+s[0].length,n=(letter?/^([a-z])(?=[\s,.;)]|$)(?!\s+(?:den|det|denna|detta|artik|punkt|förord))/:/^(\d+[a-z]?)(?![\/\d%.]\d?|\s*(?:%|dagar|månader|år\b))/).exec(text.slice(at));
          if(!n)break;
          items.push(...svTail(text,{...make(at,at+n[0].length,n[1]),range:isRange(s[0])}))
        }
      }
      // En post som redan hör till en artikel längre fram i texten tas inte två gånger.
      items=items.filter(x=>free(x.start,x.end));
      push(items,'local',m[7]&&/^point/i.test(m[7])?{digit:true}:{})
    }
    // Stycken i samma punkt.
    subparagraphs(STY[lang]);

    /* Vilken rättsakt? Uttryckligt nummer först, därefter samma uppräkning,
       "den förordningen" och sist det egna dokumentet. */
    refs.sort((a,b)=>a.start-b.start);
    const earlier=[...(ctx.before||[]),...marks];
    for(const r of refs){
      const rest=text.slice(r.end),loc=localWord[lang].exec(rest),that=thatWord[lang].exec(rest);
      const next=marks.find(x=>x.start>=r.end);
      if(loc){r.act='self';r.scope=(loc[1]||loc[2]).toLowerCase();continue}
      if(/^\s*,?\s*(?:thereof|däri)\b/.test(rest)||ctx.preamble&&!next){if(r.type==='local'){r.prior='par';continue}
        const m=(ctx.preamble&&earlier.find(x=>x.kind==='R'||x.kind==='L'))||marks.filter(x=>x.end<=r.start).at(-1);if(m){r.mark=m;continue}}
      if(next&&joinAct[lang].test(text.slice(r.end,next.start))){r.mark=next;continue}
      if(that){
        that[1]??=that[2];const k=kindOf(that[1]);
        if(k){const prior=[...(ctx.before||[]),...marks.filter(x=>x.end<=r.start)].filter(x=>x.kind===k).at(-1);r.that=true;r.mark=prior||null;r.missing=!prior;continue}
        if(/^artic|^artik/i.test(that[1])){r.prior='art';continue}
        if(/annex|bilag/i.test(that[1])){r.prior='annex';continue}
        if(/^paragraph|^punkt/i.test(that[1])){r.prior='par';continue}
      }
    }
    // "punkterna 2 och 3 i artikel 182", "points (4) to (7) of Section C of Annex I".
    for(let i=refs.length-2;i>=0;i--){
      const a=refs[i],b=refs[i+1],gap=text.slice(a.end,b.start);
      if(a.type!=='local'||a.act||a.prior||!['art','annex','local'].includes(b.type))continue;
      if(/^(?:\s+or both|\s+respectively,?)?\s*(?:of|in|i)\s*(?:the\s*)?$/.test(gap)||/(?:\bof|\bi)$/.test(text.slice(a.start,a.end))&&/^\s*$/.test(gap))a.into=b;
      else if(b.base&&a.items.every(x=>!x.comps[0]&&!x.st)&&/^\s*(?:,|and|or|och|eller|samt|,\s*(?:and|or))\s*$/.test(gap))a.into=b;
      else if(b.into&&b.type==='local'&&/^\s*(?:,|and|or|to|och|eller|samt)\s*(?:the\s*)?$/.test(gap))a.into=b.into;
      if(a.into&&a.into.type==='local'&&!a.into.into)delete a.into
    }
    for(const a of refs)if(/^\s*(?:of|in)\s+those\s+Articles|^\s*i\s+dessa\s+artiklar/.test(text.slice(a.end)))a.foreign=true;
    for(const a of refs)if(a.type==='local'&&!a.into&&!a.act&&!a.mark&&!a.that&&!a.prior&&
      (/^\s*(?:of|i)\s+(?:Section|avsnitt|IAS|IFRS|the (?:Annex|(?:first|second|third) paragraph)|den första|bilagan|del\s+\d)/.test(text.slice(a.end))))a.foreign=true;
    for(let i=refs.length-2;i>=0;i--){
      const a=refs[i],b=refs[i+1];
      if(a.act||a.mark||a.that||a.prior||a.foreign||!(b.mark||b.act))continue;
      if(/^\s*(?:,|and|or|to|och|eller|samt|till|–|-|,\s*(?:and|or|as well as|och|eller|samt)|as\s+well\s+as|(?:and|or)\s+(?:for|in|to|with|under|by|of)|(?:och|eller|samt)\s+(?:i|av|till|för|med|enligt)|of|in|i)?\s*(?:in\s+|the\s+)?(?:requirements\s+of\s+)?$/.test(text.slice(a.end,b.start))&&!(a.type==='local'&&b.type==='art'&&!/^\s*(?:of|in|i)\s*$/.test(text.slice(a.end,b.start))&&!GUIDE.has(b.mark?.doc)&&!guide))
        {a.mark=b.mark;a.act=b.act;a.scope=b.scope;a.that=b.that;a.missing=b.missing}
    }
    for(const a of refs)if(a.into&&!a.mark&&!a.act){a.mark=a.into.mark;a.act=a.into.act}
    // "avsnitt 4 eller avsnitt 5 i kapitel 5 i avdelning IV"
    const list=/^\s*(?:,|and|or|to|och|eller|samt|till|,\s*(?:and|or|och|eller|samt))\s*(?:in\s+|i\s+)?$/;
    const levels=['prt','tis','cpt','sct','sbs'];
    const lend=(from,to)=>{
      const f=from.items[0].path;
      for(const it of to.items){const top=levels.findIndex(k=>it.path[k]!=null);if(f[levels[top]]==null)continue;for(const k of levels.slice(0,top))it.path[k]??=f[k]}
    };
    for(let i=refs.length-2;i>=0;i--)if(refs[i].type==='part'&&refs[i+1].type==='part'&&list.test(text.slice(refs[i].end,refs[i+1].start)))lend(refs[i+1],refs[i]);
    for(let i=1;i<refs.length;i++){
      const a=refs[i-1],b=refs[i];if(b.type!=='part'||!list.test(text.slice(a.end,b.start)))continue;
      if(a.type==='part')lend(a,b);
      // "bilaga II del I avsnitt 2 och del II avsnitt 2"
      else if(a.type==='annex'&&a.items[0].annex?.part&&b.items[0].path.prt&&!b.items[0].path.tis){
        b.type='annex';for(const it of b.items){it.comps=a.items[0].comps;it.annex={part:it.path.prt,sect:it.path.sct,sub:[]}}
      }
    }
    return {refs,marks}
  }

  // "i led i minskat med", "enligt led i ska": i är ett ledtecken när ordet följer
  // direkt på en preposition och inget mål kommer efter.
  const stepI=(text,m)=>/^led/i.test(m[1])&&/(?:^|\b(?:i|av|enligt|från|med)\s+)$/.test(text.slice(0,m.index))&&
    !/^\s+(?:punkt|artik|bilag|den\b|det\b|denna|detta|samma|första|andra|tredje|en\b|ett\b)/.test(text.slice(m.index+m[0].length));

  /* Från beteckning till ett id som finns i läsaren. */
  function resolve(doc,item,type,ctx,ref){
    if(!doc)return null;
    if(type==='part')return heading(doc,item.path,ctx,ref);
    if(type==='annex'){
      let base=doc+'-'+item.comps[0];
      const nr=['I','II','III','IV','V'].indexOf(item.comps[0].slice(1))+1;if(!get(base)&&nr&&get(doc+'-bil'+nr))base=doc+'-bil'+nr;
      const a=item.annex;
      if(a&&(a.part||a.sect||a.pt)){
        const hit=[
          a.part&&a.sect&&a.pt&&[base,a.part,a.sect,a.pt,...a.sub].join('-'),
          a.part&&a.sect&&a.pt&&[base,a.part,a.sect,a.pt].join('-'),
          a.part&&a.sect&&[base,a.part,a.sect].join('-'),
          !a.part&&a.sect&&[base,a.sect,a.pt,...a.sub].filter(Boolean).join('-'),!a.part&&a.sect&&[base,a.sect].join('-'),
          !a.part&&a.pt&&[base,a.pt,...a.sub].join('-'),!a.part&&a.pt&&[base,'0',a.pt,...a.sub].join('-'),
          !a.part&&a.pt&&[base,a.pt].join('-')].filter(Boolean).find(id=>get(id));
        if(hit)return {id:hit};
        if(/^[A-D]$/.test(a.sect||'')&&doc===ctx.doc)return null;
        return get(base)?{id:base,broad:true,miss:[a.part,a.sect,a.pt,...a.sub].filter(Boolean).join('.')}:null
      }
      return get(base)?{id:base}:null
    }
    if(type==='recital'){const id=doc+'-'+item.comps[0];return get(id)?{id}:null}
    const [first,...rest]=item.comps;
    if(!first)return null;
    const tries=[];
    const flat=(parts)=>{const o=[[doc,first,...parts]];
      if(parts.length)o.push([doc,first,'0',...parts]);
      if(parts.length===1&&/^\d/.test(parts[0]))o.push([doc,first,'1',parts[0]]);return o};
    for(const t of flat(rest))tries.push(t.join('-'));
    if(item.st){
      const letters=rest.filter(x=>!/^\d/.test(x)),nums=rest.filter(x=>/^\d/.test(x));
      const root=[doc,first,...nums].join('-');
      if(letters.length)tries.unshift(root+'-st'+item.st+'-'+letters.join('-'),...flat([...nums,...letters]).map(t=>t.join('-')));
      else tries.unshift(root+'-st'+item.st)
    }
    let hit=tries.find(id=>get(id));
    if(hit)return {id:hit,short:item.st&&!/-st\d/.test(hit)&&!rest.some(x=>!/^\d/.test(x))};
    // "artikel 28 led i" utan punktnummer: godta bara om ledet finns i en enda punkt.
    if(rest.length&&!/^\d/.test(rest[0])){
      const inPar=[1,2,3,4,5,6,7,8,9].map(n=>[doc,first,n,...rest].join('-')).filter(id=>get(id));
      if(inPar.length===1)return {id:inPar[0]}
    }
    // Bestämmelsen kan finnas i en annan lydelse. Rutan anger då tillämpningstiden.
    hit=tries.find(id=>known(id));if(hit)return {id:hit};
    // Närmaste belagda nivå, med upplysning i förhandsvisningen.
    for(let n=rest.length-1;n>=0;n--){
      hit=flat(rest.slice(0,n)).map(t=>t.join('-')).find(id=>get(id)||known(id));
      if(hit)return {id:hit,broad:true,miss:rest.slice(n).join('.')}
    }
    return null
  }
  const order=['prt','tis','cpt','sct','sbs'];
  // "Part 3, Title 2" och "Chapter I": rubrikernas egna siffror gäller.
  const ROMAN=['','I','II','III','IV','V','VI','VII','VIII','IX','X'];
  const levelNumber=(doc,k,n)=>{
    n=String(n);const m=/^([IVX]+|\d+)([A-Z]?)$/i.exec(n);if(!m||!['crr','dcrd'].includes(doc))return n;
    const value=/^\d/.test(m[1])?+m[1]:ROMAN.indexOf(m[1].toUpperCase());if(value<1||value>10)return n;
    const roman=k==='prt'||k==='tis'||doc==='dcrd'&&k==='sct';
    return (roman?ROMAN[value]:value)+m[2]
  };
  function heading(doc,path,ctx,ref){
    path=Object.fromEntries(Object.entries(path).filter(([,n])=>n!=null).map(([k,n])=>[k,levelNumber(doc,k,n)]));
    if(doc==='ecb')return ecbPoint?.(null,path.sct,ctx)||null;
    if(GUIDE.has(doc)){if(path.prt||path.tis)return null;const id=doc+'-h-sct_'+(path.sct||path.cpt||'');return (path.sct||path.cpt)&&get(id)?{id}:null}
    if(doc===ctx.doc&&/-b[IVX]+$/.test(ctx.unit)&&!path.tis&&!path.cpt&&(path.prt||path.sct)){
      const here=ctx.place.startsWith(ctx.unit+'-')?ctx.place.slice(ctx.unit.length+1).split('-')[0]:null;
      const id=[ctx.unit,path.prt||here,path.sct].filter(Boolean).join('-');return get(id)?{id}:null
    }
    const own=doc===ctx.doc?headingOf(ctx.unit):{};
    const top=order.findIndex(k=>path[k]!=null),full={};
    for(let i=0;i<order.length;i++){
      const k=order[i];
      if(path[k]!=null)full[k]=String(path[k]).toUpperCase();
      else if(i<top&&own[k])full[k]=own[k]
    }
    const romanSect=n=>({1:'I',2:'II',3:'III',4:'IV',5:'V'})[n]||n;
    const build=(f)=>doc+'-h-'+order.filter(k=>f[k]).map(k=>k+'_'+(f[k]==='VIIA'?'SJUA':f[k])).join('.');
    const id=[build(full),build({...full,...(full.sct?{sct:romanSect(full.sct)}:{})})].find(x=>get(x)||known(x));
    if(id)return {id};
    // "avdelning IV kapitel 5" utan del och "kapitel 3 i del tre" utan avdelning: godta bara en entydig rubrik.
    const last=order.findLastIndex(k=>path[k]!=null);
    const fit=headings(doc).filter(h=>order.every((k,i)=>path[k]!=null?h.path[k]===String(path[k]).toUpperCase():i<last||h.path[k]==null)&&order.slice(last+1).every(k=>h.path[k]==null));
    return fit.length===1?{id:fit[0].id}:null
  }

  // "28-2-a", "bI|del|avsnitt|punkt" eller standardens eget punktnummer.
  function externalKey(r,item){
    if(r.type==='annex'){const a=item.annex||{};return [item.comps[0],a.part||'',a.sect||'',a.pt||''].join('|')}
    if(r.type==='art')return [...item.comps,...(item.st?['st'+item.st]:[])].join('-');
    if(r.type==='ifrs')return item.comps[0];
    if(r.type==='recital')return item.comps[0];
    if(r.type==='part')return 'h|'+order.filter(k=>item.path[k]).map(k=>k+'_'+item.path[k]).join('.');
    if(r.type==='local'&&!r.into&&/^EBA-/.test(r.mark?.code||''))return item.comps.filter(Boolean).join('-');
    if(r.type==='local'&&r.into){
      const b=(r.into.base||r.into.items[0]),tail=item.comps.filter(Boolean);
      if(r.into.type==='annex')return [b.comps[0],b.annex?.part||'',b.annex?.sect||'',tail[0]].join('|');
      return (item.comps[0]?[b.comps[0],...tail]:[...b.comps,...tail]).join('-')
    }
    return null
  }
  // Av vissa citerade akter finns bara utdrag i läsaren. En hänvisning inom en
  // sådan akt når då det externa utdraget, om texten inte pekar vidare.
  const elsewhere=/^\s*och i den mening|^\s*(?:(?:första|andra|tredje|fjärde) (?:meningen|stycket|strecksatsen))?(?:\s*(?:,|och|eller|samt)\s*[a-z\d.]{1,5}(?=[\s,]))*\s*,?\s*(?:i|av|till|enligt)\s+(?:rådets|europa|kommissionens|förord|direktiv|beslut|de[nt]\s(?!här)|samma|fördrag|stadga|grundförd|bilaga|avtal)/i;
  function ownCode(doc,r,text){
    const after=text.slice((r.into||r).end);
    const own=/^x(3\d{4}[RLD]\d+)$/.exec(doc)?.[1];
    if(!own||r.mark||r.that||r.missing||r.prior||r.foreign||r.type==='local'&&!r.into)return null;
    return r.act!=='self'&&elsewhere.test(after)?null:own
  }
  const DRAFT={d439:'Riktlinjen avser EBA:s utkast. Standarden är antagen som förordning (EU) 2022/439. Numrering och innehåll kan skilja sig.',
    d930:'Riktlinjen använder ett platshållarnummer. Standarden är antagen som förordning (EU) 2021/930. Numrering och innehåll kan skilja sig.'};
  function link(root,{lang,doc,unit,reviewed,report}){
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),blocks=new Map();let n;
    while(n=w.nextNode()){
      if(!n.data)continue;
      const el=n.parentElement;if(el.closest(SKIP)||el.closest('.enside')&&!root.closest?.('.enside')&&root.querySelector?.(':scope>.enside'))continue;
      const b=el.closest(BLOCK)||root;let l=blocks.get(b);if(!l)blocks.set(b,l=[]);l.push(n)
    }
    if(doc==='ecb')for(const t of root.querySelectorAll('table'))guideTable(t,{lang,doc,unit,report});
    let before=[],priorArt=null,priorAnnex=null,priorPar=null;
    const flat0=t=>t.replace(/(^|-)0-/g,'$1');
    const tailOf=id=>flat0(id.replace(/^\w+?-/,''));
    const draftOf=a=>{const m=/\(artikel ([^)]+)\)/.exec(a.a.dataset.reason||'')||/Artikel (\d+) i utkastet/.exec(a.a.dataset.reason||'');return m&&m[1].trim().split(/[.\s]+/).join('-')};
    for(const [block,nodes] of blocks){
      let text='';const spans=[];
      for(const node of nodes){spans.push([text.length,text.length+node.data.length,node]);text+=/^\s*\d+\s*$/.test(node.data)&&node.parentElement.closest('sup')&&!/\b(?:Sections?|Articles?|[Pp]aragraphs?|[Aa]rtikel)\s*$/.test(text)?' '.repeat(node.data.length):node.data.replace(/[\u00a0\u2009\u202f\n\t]/g,' ')}
      if(!/\d|[IVX]\b|\([a-z]+\)|styck|sub-?paragraph|[Dd]el |Part|\b[Ll]ed(?:en|et)?\s|[Pp]unkt|[Pp]oint|\b(?:CRR|CRD|IFRS|IAS)\b/.test(text))continue;
      if(/^ART$/i.test(block.tagName))continue;
      const at=block.closest('[id]')||block.querySelector?.('[id]');
      const place=(at?.id||at?.dataset.enid||unit).replace(/^S_/,'').replace(/^en_/,'').replace(/-st\d+(?=-|$)/,'');
      const cell=block.closest('td,th'),table=cell?.closest('table');
      const para=place.startsWith(unit+'-')?place.slice(unit.length+1).split('-'):[];
      const pnum=block.closest('[data-p]')?.dataset.p||(/^\d/.test(para[0]||'')&&para[0]!=='0'?para[0]:null);
      const ctx={doc,unit,before,place,pnum,block,preamble:/^(?:having regard to|med beaktande av)/i.test(text.trim())};
      // Jämförelsetabeller: kolumnrubriken anger rättsakten.
      let column=null;
if(table&&(unit==='crr-bIV'||unit==='dcrd-bII')){
        const own=unit==='crr-bIV'?'32013R0575':'32013L0036';
        const head=cell.cellIndex?mentions((table.tHead||table).rows[0].cells[cell.cellIndex]?.textContent||'',lang)[0]:{code:own};
        if(head)column={doc:null,code:head.code,kind:own[5]}
      }
      if(table&&doc==='ecb'&&cell.cellIndex>=0&&/Annex|Section|recital/.test(text)&&/Article/.test(table.rows[0].textContent)&&cell.tagName==='TD'){
        let row=cell.parentElement;while(row&&!row.querySelector('th'))row=row.previousElementSibling;
        const m=mentions(row?.querySelector('th')?.textContent||'',lang).find(m=>m.doc||m.code);if(m)column=m.code==='EBA-RTS-2024-15'&&/Annex III/.test(text)?{doc:'d529',kind:'R'}:{...m,start:0,end:0}
      }
      const {refs,marks}=analyse(text,lang,ctx);
      const jobs=[];
      for(const r of refs){
        let target=r.act==='self'?doc:r.mark?r.mark.doc:r.missing?null:doc;
        if(column)r.mark=column;
        if(r.mark)target=r.mark.doc;
        if(r.mark?.kind==='T'||r.foreign||r.digit&&!r.into&&!r.mark&&!r.prior&&!/-b[IVX\d]+$/.test(unit))target=null;
        let prev=null;
        if(r.type==='ifrs')target=null;
        for(const item of r.items){
          let hit=null,comps=item.comps,d=target;
          if(GUIDE.has(d)&&r.type==='art')d=null;
          if(r.into&&d&&r.into.type!=='local'){
            const b=(r.into.base||r.into.items[0]),tail=comps.filter(Boolean);
            comps=comps[0]?[b.comps[0],...tail]:[...b.comps,...tail];d=GUIDE.has(d)?null:d;
            if(d)hit=r.into.type==='annex'?resolve(d,{comps:[b.comps[0]],annex:{part:b.annex?.part,sect:b.annex?.sect,pt:tail[0],sub:tail.slice(1)}},'annex',ctx,r):resolve(d,{...item,comps},'art',ctx,r);
            d=null
          }else if(r.type==='local'&&d&&r.prior==='par'){
            hit=priorPar&&resolve(priorPar.split('-')[0],{...item,comps:[...priorPar.split('-').slice(1),...comps.filter(Boolean)]},'art',ctx,r);if(hit?.broad)hit=null;d=null
          }else if(r.type==='local'&&d){
            const guide=GUIDE.has(d);if(guide&&/^led/.test(text.slice(item.start,item.end))&&comps[0])d=null;
            if(d!==doc&&!guide)d=r.prior?doc:null;
            else if(d==='ecb'){hit=!item.st||comps[0]?ecbPoint(comps[0],null,ctx,comps.slice(1),text.slice(r.end)):null;d=null}
            if(d&&guide){
              if(!comps[0]){if(d===doc)comps=[unit.slice(doc.length+1),...comps.slice(1)];else d=null}
            }else if(d){
              const art=r.prior==='art'&&priorArt?priorArt:unit;
              if(r.prior==='annex'&&priorAnnex){d=null;const id=[priorAnnex,...comps].join('-');hit=get(id)?{id}:null}
              else{
                d=art.split('-')[0];const num=art.slice(d.length+1);
                if(/^s\d/.test(num))d=null;
                else{
                  // Ett led utan punktnummer hör till samma punkt.
                  const tail=comps.slice(1),opts=comps[0]?[[num,...comps]]:[[num,...(pnum&&art===unit?[pnum]:[]),...tail],[num,...tail]];
                  const depth=para.slice(pnum?1:0);
                  if(!comps[0]&&art===unit&&kind(tail[0]||'1')==='r'&&depth.length>1)opts.unshift([num,...(pnum?[pnum]:['0']),depth[0]==='0'?depth[1]:depth[0],...tail]);
                  // Närmast omgivande nivå först, men bara vid exakt träff.
                  if(!comps[0]&&art===unit&&!item.st)for(let n=1;n<=para.length;n++)opts.unshift([num,...para.slice(0,n),...tail]);
                  for(const o of opts){const h=resolve(d,{...item,comps:o},'art',ctx,r);if(h&&(!hit||!h.broad))hit=h;if(hit&&!hit.broad)break}
                  d=null;
                  // Äldre direktiv saknar egna mål för en del led. Då visas artikeln, med upplysning.
                  if(/^x3/.test(art)){if(!hit&&get(art))hit={id:art,broad:true,miss:tail.join('.')}}
                  else if(hit?.broad&&!comps[0])hit=null
                }
              }
            }
          }
          if(d&&!hit)hit=resolve(d,{...item,comps},r.type==='local'?'art':r.type,ctx,r);
          // Den svenska texten kan redan ha ett granskat mål med samma nummer.
          const suffix=flat0((comps||[]).filter(Boolean).join('-'));
          let same=r.mark?.draft?reviewed?.find(a=>a.id.startsWith(r.mark.draft+'-')&&(draftOf(a)===suffix||r.mark.draft==='d930'&&!draftOf(a)&&tailOf(a.id)===suffix)):
            reviewed?.find(a=>hit&&!hit.broad?a.id===hit.id:suffix&&r.type!=='local'&&(!target||a.id.startsWith(target+'-'))&&!a.a.dataset.reason&&tailOf(a.id)===suffix);
          if(r.mark?.kind==='T')same=null;
          if(same){hit={...hit,id:same.id,link:same.a,broad:false}}
          else if(reviewed&&r.type==='art'&&!r.mark&&r.act!=='self'){
            const other=reviewed.filter(a=>tailOf(a.id)===suffix);
            if(other.length&&new Set(other.map(o=>o.id)).size===1)hit={id:other[0].id,link:other[0].a}
          }
          // Artikeln saknas i den egna akten och en enda akt har nämnts i stycket.
          if(!hit&&r.type==='art'&&!r.mark&&!r.act&&!r.that&&!known(doc+'-'+comps[0])&&!get(doc+'-'+comps[0])){
            const named=[...new Set([...before,...marks].filter(x=>x.doc&&x.kind!=='G').map(x=>x.doc))];
            if(named.length===1&&named[0]!==doc)hit=resolve(named[0],item,'art',ctx,r)
          }
          // ECB:s guide utelämnar ofta "of the CRR" när artikeln just har nämnts.
          if(!hit&&doc==='ecb'&&r.type==='art'&&!r.mark&&!r.act&&!r.that&&/^\d{3}/.test(comps[0])&&(get('crr-'+comps[0])||known('crr-'+comps[0])))hit=resolve('crr',item,'art',ctx,r);
          // Bilagorna om modelländringar finns bara i förordning 529/2014.
          if(!hit&&doc==='ecb'&&r.type==='annex'&&item.annex?.part&&!r.mark&&before.concat(marks).some(x=>x.doc==='d529'))hit=resolve('d529',item,'annex',ctx,r);
          if(!hit&&doc==='ecb'&&r.into?.type==='annex'&&(r.into.base||r.into.items[0]).annex?.part&&!r.mark&&before.concat(marks).some(x=>x.doc==='d529')){
            const b=(r.into.base||r.into.items[0]),tail=item.comps.filter(Boolean);hit=resolve('d529',{comps:[b.comps[0]],annex:{part:b.annex.part,sect:b.annex.sect,pt:tail[0],sub:tail.slice(1)}},'annex',ctx,r)
          }
          if(r.type==='ifrs')hit=null;
          if(!hit&&r.type==='part'&&!r.mark&&!r.act&&!r.that&&item.path.prt&&!headings(doc).some(h=>h.path.prt)&&!/-b[IVX]+$/.test(unit)){
            const named=[...new Set([...before,...marks].filter(x=>x.doc&&headings(x.doc).some(h=>h.path.prt)).map(x=>x.doc))];
            if(named.length===1)hit=heading(named[0],item.path,ctx,r)
          }
          if(hit&&r.type==='local'&&comps[0]&&comps.length===1&&!r.into)priorPar=hit.id;
          if(hit&&r.type==='art'&&/^\d/.test(comps[1]||''))priorPar=hit.id.split('-').slice(0,3).join('-');
          if(hit&&r.type==='art')priorArt=hit.id.split('-').slice(0,2).join('-');
          if(hit&&r.type==='annex')priorAnnex=hit.id;
          let ext=null;
          // Målet saknas i läsaren men akten är känd: använd det externa utdraget.
          const code=r.code||r.mark?.code||(r.mark?.name==='TFEU'?'12016E':r.mark?.name==='TEU'?'12016M':r.mark?.doc==='crr'?'32013R0575':r.mark?.doc==='dcrd'?'32013L0036':/^x3/.test(r.mark?.doc||'')?r.mark.doc.slice(1):ownCode(doc,r,text));
          if(!hit&&code&&!r.mark?.draft){
            let key=externalKey(r,item);
            // Den engelska texten numrerar ändringspunkterna ett steg lägre än den svenska.
            if(key&&lang==='en'&&code==='EBA-GL-2026-05')key=String(+key+1);
            if(key)ext=external(code,key)
          }
          // Kan målet inte läsas ut ur texten gäller den granskade raden. Tredje värdet
          // anger att raden går före även när tolkningen har gett ett mål.
          const fixed=window.irkReviewedReferences?.[lang+' '+unit+' '+text.slice(item.start,item.end)];
          if(fixed&&(!hit&&!ext||fixed[2])){
            const [target,note]=fixed;hit=null;ext=null;same=null;
            if(target[0]==='#'){if(get(target.slice(1))||known(target.slice(1)))hit={id:target.slice(1),link:note?{dataset:{reason:note}}:null}}
            else{const cut=target.indexOf(' '),code=target.slice(0,cut),key=target.slice(cut+1);ext=external(code,key)||{code,key,miss:true};ext={...ext,note}}
          }
          // Befintliga externa länkar får samma nyckel till utdraget.
          const old=spans.find(([a,b,n])=>a<=item.start&&item.start<b&&n.parentElement?.closest('a.xe'))?.[2].parentElement.closest('a.xe');
          if(old&&fixed?.[2]&&ext){old.dataset.act=ext.code;old.dataset.ref=ext.key;if(ext.note)old.dataset.explain=ext.note}
          if(old&&!old.dataset.ref){const key=externalKey(r,item)||/^EBA/.test(old.dataset.act)&&item.comps?.filter(Boolean).join('-');if(key)old.dataset.ref=key}
          report?.({unit,old:old?{act:old.dataset.act,key:old.dataset.ref}:null,ext:ext||(!hit&&code?{code,key:externalKey(r,item),miss:true}:null),text:text.slice(item.start,item.end),around:text.slice(Math.max(0,item.start-60),item.start)+'⟦'+text.slice(item.start,item.end)+'⟧'+text.slice(item.end,item.end+70),
            type:r.type,linked:spans.some(([a,b,n])=>a<item.end&&item.start<b&&n.parentElement?.closest('a[href],button')),hit,act:r.mark?.code||r.mark?.doc||r.act||'',same:!!same,reviewed:!!reviewed?.length,over:spans.filter(([a,b])=>a<item.end&&item.start<b).map(([,,n])=>n.parentElement?.closest('a.x')?.getAttribute('href')).find(Boolean)||null});
          if(hit&&r.type==='part'&&text.trim().length<=item.end-item.start+2)hit=null; // rubriken själv
          if(hit){
            if(item.range&&prev&&!prev.job.done&&prev.hit.id!==hit.id&&prev.hit.id.split('-').length===hit.id.split('-').length&&prev.hit.id.slice(0,prev.hit.id.lastIndexOf('-'))===hit.id.slice(0,hit.id.lastIndexOf('-'))){
              prev.job.to=hit.id;prev.job.end=item.end;prev.job.done=true
            }else{
              const job={start:item.start,end:item.end,hit,other:hit.id.split('-')[0]!==doc&&(r.mark||fixed||r.type==='part')?doc:null,force:!!fixed?.[2]};jobs.push(job);prev={job,hit};
            }
          }else{prev=null;if(ext&&!ext.miss)jobs.push({start:item.start,end:item.end,ext:ext.code,ref:ext.key,note:ext.note,other:doc})}
        }
      }
      for(const m of marks)if(m.name&&!m.code)continue;
      else if(m.draft)jobs.push({start:m.start,end:m.end,act:m.draft,reason:reviewed?.acts?.[m.draft]||DRAFT[m.draft]});
      else if(m.doc&&!jobs.some(j=>j.start<m.end&&m.start<j.end))jobs.push({start:m.start,end:m.end,act:m.doc,reason:m.reason});
      else if(!m.doc&&m.code&&!jobs.some(j=>j.start<m.end&&m.start<j.end)){
        const l=external(m.code,'');if(l)jobs.push({start:m.start,end:m.end,ext:m.code});
        if(!spans.some(([a,b,n])=>a<m.end&&m.start<b&&n.parentElement?.closest('a[href]')))report?.({unit,type:'act',text:text.slice(m.start,m.end),around:text.slice(Math.max(0,m.start-60),m.start)+'⟦'+text.slice(m.start,m.end)+'⟧'+text.slice(m.end,m.end+70),
          ext:l||{code:m.code,key:'',miss:true},linked:false,hit:null,act:m.code})
      }
      before=before.concat(marks);
      for(const j of jobs.sort((a,b)=>b.start-a.start))wrap({...j,widen:!REVIEWED.has(doc)},spans)
    }
  }
  /* Tabellerna "Relevant regulatory references" i ECB:s guide anger rättsakten i
     radens rubrik, artikeln i en kolumn och punkter och led i nästa. */
  function guideTable(table,{lang,doc,unit,report}){
    const head=[...table.rows[0]?.cells||[]].map(c=>c.textContent.trim());
    const col=head.indexOf('Article');if(col<0||!/^Paragraph\/\s*Point$/.test(head[col+1]||''))return;
    const plain=c=>[...c.childNodes].filter(n=>n.nodeName!=='SUP').map(n=>n.textContent).join('').trim();
    const grid=[];
    [...table.rows].forEach((row,y)=>{
      let x=0;grid[y]??=[];
      for(const c of row.cells){while(grid[y][x])x++;for(let i=0;i<(c.rowSpan||1);i++)for(let j=0;j<(c.colSpan||1);j++)(grid[y+i]??=[])[x+j]={cell:c,top:i===0};x+=c.colSpan||1}
    });
    const put=(cell,items)=>{
      const nodes=[],w=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);let n,p=0;
      while(n=w.nextNode()){nodes.push([p,p+n.data.length,n]);p+=n.data.length}
      for(const x of items){
        const r={type:'art',into:null};let hit=null,ext=null;
        if(x.mark.doc)hit=resolve(x.mark.doc,{comps:x.comps,st:x.st},'art',{doc,unit,place:unit},r);
        if(!hit)ext=external(x.mark.code||/^x3/.test(x.mark.doc)&&x.mark.doc.slice(1),x.key||[...x.comps,...(x.st?['st'+x.st]:[])].join('-'));
        const fixed=window.irkReviewedReferences?.['en '+unit+' '+cell.textContent.slice(x.start,x.end)];
        if(fixed&&!hit&&!ext){const [code,key]=fixed[0].split(' ');ext={...(external(code,key)||{code,key,miss:true}),note:fixed[1]}}
        report?.({unit,type:'table',text:cell.textContent.slice(x.start,x.end),around:x.label+' ⟦'+cell.textContent.slice(x.start,x.end)+'⟧',linked:false,hit,
          ext:ext||(hit?null:{code:x.mark.code||x.mark.doc.slice(1),key:x.key||x.comps.join('-'),miss:true}),act:x.mark.code||x.mark.doc});
        x.hit=hit;x.ext=ext
      }
      for(const x of items)if(x.hit&&x.mark.note)x.hit={...x.hit,link:{dataset:{reason:x.mark.note}}};
      for(const x of items.reverse())if(x.hit||x.ext)wrap({start:x.start,end:x.end,hit:x.hit,ext:x.ext?.code,ref:x.ext?.key,note:x.ext?.note,rest:true},nodes)
    };
    for(let y=1;y<grid.length;y++){
      const [name,,art,par]=[0,1,col,col+1].map(i=>grid[y][i]);if(!name||!art?.top)continue;
      let mark=mentions(plain(name.cell),lang).find(m=>m.doc||m.code);if(!mark)continue;
      if(mark.code==='EBA-RTS-2024-15'&&grid[y][1]?.cell.textContent.trim()==='04/03/2015')mark={doc:'d529',note:
        'Tabellen anger EBA:s utkast från 2024. Datumet den 4 mars 2015 och numreringen stämmer med förordning (EU) nr 529/2014 i dess lydelse enligt förordning (EU) 2015/942.'};
      const label=plain(name.cell).slice(0,60),a=art.cell.textContent,b=par?.top?par.cell.textContent:'';
      const annex=/Annex\s+([IVX]+|\d)\b/.exec(a),items=[],rows=[];
      const guide=GUIDE.has(mark.doc)||/^EBA-GL/.test(mark.code||'');
      if(!annex&&!/^\s*Section/.test(a)&&art.cell!==par?.cell){
        // Efter "context box" följer rutornas nummer, inte punkter.
        const end=a.search(/context box|interaction box/i),text=end<0?a:a.slice(0,end);
        for(const m of text.matchAll(/(\d+[a-z]{0,2})((?:\(\w{1,5}\))*)/g))
          if(!/V\.\s*$/.test(text.slice(0,m.index)))items.push({start:m.index,end:m.index+m[0].length,comps:[m[1],...parens(m[2])],mark,label})
      }
      if(b&&par.cell!==art.cell&&!/Principle|Table|^\s*Part/.test(b)){
        if(guide&&!items.length){
          for(const m of b.matchAll(/(\d+)((?:\(\w{1,5}\))*)/g))rows.push({start:m.index,end:m.index+m[0].length,comps:[m[1],...parens(m[2])],mark,label})
        }else if(annex){
          const nr=/^\d$/.test(annex[1])?ROMAN[+annex[1]]:annex[1],m=/\((\d+)\)/.exec(b),part=/Part\s+([IVX]+)/.exec(a)?.[1]||'',sect=/Section\s+(\d+)/.exec(a)?.[1]||'';
          if(m)rows.push({start:m.index,end:m.index+m[0].length,comps:['b'+nr,part,sect,m[1]].filter(Boolean),key:['b'+nr,part,sect,m[1]].join('|'),mark,label})
        }else if(items.length===1){
          let last=items[0].comps;const base=last[0];
          for(const m of b.matchAll(/(?<![\w(])(\d+)?((?:\(\w{1,5}\))+)|\b(first|second|third)\s+sub-?paragraph|(?<![\w(])(\d+)(?![\w(])/g)){
            const parts=m[3]?[]:[m[1]||m[4],...parens(m[2]||'')].filter(Boolean);
            // "(2)" börjar om på punktnivå. "(c)" efter "(1)(a)" byter led.
            const comps=m[3]?[base,...last.slice(1).filter(k=>/^\d/.test(k)).slice(0,1)]:/^\d/.test(parts[0])?[base,...parts]:inherit(last,parts[0]).concat(parts.slice(1));
            rows.push({start:m.index,end:m.index+m[0].length,comps,st:m[3]?1+ORD.en.indexOf(m[3]):undefined,mark,label});if(!m[3])last=comps
          }
        }
      }
      if(items.length)put(art.cell,items);
      if(rows.length)put(par.cell,rows)
    }
  }
  // Fördragens artiklar har egna nummer i EUR-Lex.
  const externalCode=(code,ref)=>/^12016[EM]$/.test(code)?code+(/^\d+/.exec(ref||'')?.[0]||'').padStart(3,'0'):code;
  // "artikel 4.3 andra stycket" där bara "artikel 4.3" redan är länkad: resten får en
  // egen länk, men bara när den befintliga länken går till samma bestämmelse.
  function remainder(job,hits){
    if(job.act||job.rest)return [];
    const inside=([,,n])=>n.parentElement?.closest('a[href]'),at=hits.findLastIndex(inside),first=hits.findIndex(inside);
    const old=inside(hits[at]);
    if(job.hit){
      const base=(old.getAttribute('href')||'').replace(/^#/,'').replace(/-st\d+$/,'');
      if(!(job.hit.id+'-').startsWith(base+'-')&&!(base+'-').startsWith(job.hit.id+'-'))return []
    }else if(old.dataset.act!==job.ext||old.dataset.ref&&job.ref&&!(job.ref+'-').startsWith(old.dataset.ref+'-')&&!(old.dataset.ref+'-').startsWith(job.ref+'-'))return [];
    const out=[],piece=(start,end,part)=>{
      const text=part.map(([a,b,n])=>n.data.slice(Math.max(0,start-a),Math.min(b,end)-a)).join('');
      const lead=/^[\s,]*/.exec(text)[0].length,trail=/(?:\s+(?:i|of|in)(?:\s+the)?)?[\s,(]*$/.exec(text)[0].length;
      if(lead+trail<text.length&&/\w/.test(text.slice(lead,text.length-trail)))out.push({...job,start:start+lead,end:end-trail,rest:true,widen:false,other:null})
    };
    // Sist till först, så att positionerna gäller.
    if(at<hits.length-1)piece(hits[at][1],job.end,hits.slice(at+1));
    if(first>0)piece(job.start,hits[first][0],hits.slice(0,first));
    return out
  }
  function wrap(job,spans){
    const hits=spans.filter(([a,b])=>a<job.end&&job.start<b);if(!hits.length)return;
    // En länk som bara når artikeln ersätts när hela hänvisningen kan lösas.
    if(job.widen&&job.hit&&!job.hit.broad)for(const h of hits){
      const a=h[2].parentElement.closest('a.x[href^="#"]');
      if(!a||a.childNodes.length!==1||Object.keys(a.dataset).length||h[0]<job.start||h[1]>job.end)continue;
      const base=a.getAttribute('href').slice(1);
      if(job.hit.id.startsWith(base+'-'))a.replaceWith(h[2])
    }
    // "artikel 13 led 25 b i direktiv 2009/138/EG" får inte gå till den egna aktens
    // artikel 13. En länk med en redaktionell not är granskad och står kvar.
    if(job.other||job.force)for(const h of hits){
      const a=h[2].parentElement?.closest('a.x[href^="#"]');
      if(a&&a.childNodes.length===1&&h[0]>=job.start&&h[1]<=job.end&&!a.dataset.reason&&!a.dataset.fix&&(job.force||a.getAttribute('href').startsWith('#'+job.other+'-')))a.replaceWith(h[2])
    }
    if(hits.some(([,,n])=>n.parentNode&&n.parentElement.closest('a[href]'))){for(const rest of remainder(job,hits))wrap(rest,spans);return}
    if(hits.some(([,,n])=>!n.parentNode||n.parentElement.closest('button')))return;
    const parent=hits[0][2].parentNode;
    // En siffra kan stå för sig i upphöjt läge. Varje del får då samma länk.
    if(hits.some(([,,n])=>n.parentNode!==parent)){
      for(const [a,b,n] of [...hits].reverse())if(n.data.slice(Math.max(0,job.start-a),job.end-a).trim())wrap({...job,start:Math.max(a,job.start),end:Math.min(b,job.end),rest:true,widen:false,other:null,force:false},spans);
      return
    }
    const first=hits[0],last=hits.at(-1);
    // Dela sist till först så att tidigare positioner i blocket gäller.
    const stop=job.end-last[0];if(stop<last[2].data.length)last[2].splitText(stop);
    let node=first[2];const from=job.start-first[0];if(from>0)node=node.splitText(from);
    const a=document.createElement('a');parent.insertBefore(a,node);
    if(job.ext){
      a.className='xe';a.dataset.act=job.ext;if(job.ref)a.dataset.ref=job.ref;a.href=window.irkExternal?.acts[job.ext]?.url||'https://eur-lex.europa.eu/legal-content/SV/TXT/?uri=CELEX:'+(job.ext.includes('@')?window.irkExternal.acts[job.ext].source:externalCode(job.ext,job.ref));if(job.note)a.dataset.fix=job.note;a.target='_blank';a.rel='noopener'
    }else if(job.act){a.className='xa';a.href='#'+job.act+'-top';if(job.reason)a.dataset.reason=job.reason}
    else{
      a.className='x';a.href='#'+job.hit.id;
      const d=job.hit.link?.dataset;
      if(d)for(const k of ['reason','fix','draft','precision','broader','ext'])if(d[k])a.dataset[k]=d[k];
      if(job.to)a.dataset.to=job.to;
      if(job.hit.miss){a.dataset.miss=job.hit.miss;a.dataset.baseRef=job.hit.id;a.dataset.part=job.hit.miss}
    }
    a.dataset.auto='1';
    let k=node,end=first===last?null:last[2];
    const move=[k];while(end&&k!==end){k=k.nextSibling;move.push(k)}
    a.append(...move);
    first[1]=job.start;
  }
  return {link,analyse,externalKey}
};
