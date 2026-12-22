/* ===== BIRDS: one parametric rig, plumage painted per pixel per species =====
   Paint space for the body: a = 0 back … 1 belly, t = 0 bill base … .30 nape … .43 breast … 1 rump.
   The eye sits near a=.42, t=.15, so head markings can be placed relative to it. */
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,k)=>a+(b-a)*k;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vnoise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};
const rgbC=new Map(),rgb=h=>{let c=rgbC.get(h);if(!c){const n=parseInt(h.slice(1),16);c=[n>>16,n>>8&255,n&255];rgbC.set(h,c)}return c};

class Paint{
  constructor(){this.r=this.g=this.b=0;this.ir=0}
  set(h){const c=rgb(h);this.r=c[0];this.g=c[1];this.b=c[2];return this}
  mix(h,k){if(k>.004){if(k>1)k=1;const c=rgb(h);this.r+=(c[0]-this.r)*k;this.g+=(c[1]-this.g)*k;this.b+=(c[2]-this.b)*k}return this}
  gloss(k){if(k>this.ir)this.ir=k;return this}
  T(a,b,s=.014){const t=this.t;return sm(a-s,a+s,t)*(1-sm(b-s,b+s,t))}
  A(a,b,s=.03){const x=this.a;return(a<=0?1:sm(a-s,a+s,x))*(1-sm(b-s,b+s,x))}
  E(a,t,ra,rt,s=.3){const d=Math.hypot((this.a-a)/ra,(this.t-t)/rt);return 1-sm(1-s,1+s,d)}
  L(pts,w,s=.014){let m=9;for(let i=1;i<pts.length;i++){const[ax,ay]=pts[i-1],[bx,by]=pts[i],dx=bx-ax,dy=(by-ay)*1.9,px=this.a-ax,py=(this.t-ay)*1.9;
      const k=clamp((px*dx+py*dy)/(dx*dx+dy*dy+1e-9)),d=Math.hypot(px-dx*k,py-dy*k);if(d<m)m=d}return 1-sm(w-s,w+s,m)}
  cell(fa,ft){const r=Math.floor(this.t*ft),c=this.a*fa+(r&1)*.5;this.fx=c-Math.floor(c)-.5;this.fy=this.t*ft-r;this.id=hash(Math.floor(c),r);return this}
  streak(fa,ft,w=.13){this.cell(fa,ft);return(1-sm(w*.6,w*1.4,Math.abs(this.fx)*(1.5-this.fy*.7)))*sm(0,.25,this.fy)*(1-sm(.8,1,this.fy))}
  scal(fa,ft,s=.72){this.cell(fa,ft);return sm(s,s+.2,this.fy+this.fx*this.fx*1.5)}
  bars(f,duty=.5,w=.4){const v=.5+.5*Math.sin((this.t*f+this.n*w)*6.283);return sm(1-duty-.13,1-duty+.13,v)}
  spots(fa,ft,r=.24){this.cell(fa,ft);return 1-sm(r*.7,r*1.3,Math.hypot(this.fx,(this.fy-.5)*.9))}
}
/* wing paint: p.cov coverts mask, p.u depth from shoulder/leading edge, p.f 0..1 along flight feathers, p.pri primaries, p.fi feather index, p.fe feather edge */
const wingDef=(cov,rem,edge,o={})=>p=>{p.set(rem).mix(edge,p.fe*(o.ek??.6)).mix(cov,p.cov).mix(edge,p.cov*p.scl*(o.ck??.35));
  if(o.bar1)p.mix(o.bar1,sm(.375,.39,p.u)*(1-sm(.425,.44,p.u))*(.75+.25*p.n));if(o.bar2)p.mix(o.bar2,sm(.215,.23,p.u)*(1-sm(.265,.28,p.u))*.95);
  if(o.gloss)p.gloss(o.gloss);o.x&&o.x(p)};
const tailDef=(c,edge,o={})=>p=>{p.set(c).mix(edge,p.fe*.5);if(o.outer)p.mix(o.outer,sm(o.ow??.7,(o.ow??.7)+.05,p.k));
  if(o.bands)p.mix(o.bc,sm(.45,.6,.5+.5*Math.sin(p.v*o.bands*6.283+p.n*.6))*(o.bk??1));if(o.tip)p.mix(o.tip,sm(o.ts??.93,(o.ts??.93)+.025,p.v));if(o.gloss)p.gloss(o.gloss);o.x&&o.x(p)};

const PIED=(p,F,o={})=>{ // Downy / Hairy head and back
  p.set('#f1eee6').mix('#d8d2c4',p.A(.75,1)*.35).mix('#15151a',p.A(0,.52)*p.T(.4,1.1)).mix('#f4f2ec',p.A(0,.15,.03)*p.T(.44,.86,.03));
  p.mix('#15151a',p.A(0,.25)*p.T(-.1,.4)).mix('#15151a',p.L([[.44,.08],[.46,.2],[.42,.36]],.075)).mix('#15151a',p.L([[.72,.1],[.7,.26],[.6,.42]],.038));
  p.mix('#eadfca',p.T(-.1,.035)*.8);if(!F)p.mix('#d8241c',p.A(0,.2)*p.T(.245,.3))};
const SP={}, S=(id,name,sci,o)=>{SP[id]=Object.assign({id,name,sci,hb:.36,rb:.2,rh:.135,phi:42,leg:.13,nl:0,tl:.42,tw:.15,ts:'sq',ws:.78,wc:.36,wt:'round',wext:.12,er:.024,iris:'#1a100a',legc:'#2a2624',flush:9,n:2,rar:1},o)};
const B=(len,h,w,c,o={})=>Object.assign({len,h,w,c},o);

/* --- ducks and geese ------------------------------------------------------ */
const DUCK={hb:.44,rb:.2,rh:.105,rn:.068,nl:.14,phi:2,tl:.17,tw:.13,wt:'point',ws:.85,wc:.24,wext:.02,er:.016,legc:'#d9772b',swim:1,hab:'water',flush:15,mode:'water'};
S('mallard','Mallard','Anas platyrhynchos',{...DUCK,cm:58,n:5,fem:1,bill:B(.16,.04,.042,'#d6b62e',{duck:1,nail:'#222'}),
 body(p,F){if(F){p.set('#8a6a47').mix('#c9a878',p.scal(15,34,.55)*.9).mix('#3b2a1c',p.streak(15,34,.2)*.8);p.mix('#b99a70',p.T(-.1,.36)*.75).mix('#4a3626',p.A(0,.26)*p.T(-.1,.34)*.8).mix('#33251a',p.L([[.46,.02],[.42,.15],[.42,.3]],.028)).mix('#6b5138',p.streak(26,60,.14)*p.T(-.1,.36)*.6);return}
  p.set('#c3c1ba').mix('#8f8c86',p.bars(95,.45,.9)*.5).mix('#6a6055',p.A(0,.36,.07)*p.T(.44,.9)).mix('#5b2f1e',p.T(.4,.53)).mix('#3f1e13',p.scal(16,40)*p.T(.4,.53)*.5).mix('#0b0d10',p.T(.88,1.1)*p.A(-.1,1.1));
  p.mix('#f7f7f3',p.T(.375,.4,.006)*p.A(.08,1.1));const h=p.T(-.1,.372,.006);p.mix('#0c6a3e',h).mix('#083a2c',h*p.A(0,.25)*.6);p.gloss(h*.9)},
 wing(p,F){wingDef(F?'#7a5f43':'#857d73',F?'#5c4a3a':'#6d6760',F?'#c9ab80':'#a59d92')(p);const s=(1-p.pri)*(1-p.cov);p.mix('#f5f5f2',s*sm(.0,.03,p.f)*(1-sm(.62,.66,p.f))).mix('#101018',s*sm(.09,.12,p.f)*(1-sm(.52,.55,p.f)));const b=s*sm(.14,.17,p.f)*(1-sm(.46,.5,p.f));p.mix('#2f55d8',b).gloss(b*.8)},
 tail(p,F){tailDef(F?'#a58a68':'#f0eee8',F?'#5b452f':'#bbb')(p);if(!F)p.mix('#111',1-sm(.12,.2,p.k))},
 marks:['Bottle-green head (male)','White neck ring over a chestnut breast','Blue wing patch edged in white','Female: mottled brown, orange-and-black bill'],where:'Open water at the creek mouth',like:['wigeon','redhead','goldeneye'],call:'h520:.16 _.06 h500:.14 _.05 h470:.12 _.05 h450:.1',tip:'A handful overwinter wherever current keeps the ice open.'});
S('redhead','Redhead','Aythya americana',{...DUCK,cm:48,n:2,rar:3,rh:.115,iris:'#f2c21c',er:.018,bill:B(.15,.044,.044,'#8fa9bf',{duck:1,tip:'#15161a',band:'#eef2f5'}),
 body(p){p.set('#a9a9a7').mix('#6e6f70',p.bars(110,.5,.8)*.45).mix('#8a8b8b',p.A(0,.3)*.5).mix('#0e0e12',p.T(.36,.52)).mix('#0f0f12',p.T(.89,1.1));const h=p.T(-.1,.36,.008);p.mix('#a63c1c',h).mix('#7a2612',h*p.A(0,.25)*.5).mix('#c25a30',h*p.E(.5,.2,.18,.1,.6)*.5)},
 wing:wingDef('#8b8c8c','#a7a8a8','#c9c9c9'),tail:tailDef('#2a2a2c','#555'),
 marks:['Round, brick-red head with a yellow eye','Blue-grey bill: white ring, black tip','Black breast against a smoke-grey body'],where:'Open water, in with the Mallards',like:['mallard','goldeneye','wigeon'],call:'s420-760:.35 _.05 s760-380:.4',tip:'A rare find here in December. Check every duck in the lead.'});
S('goldeneye','Common Goldeneye','Bucephala clangula',{...DUCK,cm:46,n:4,rar:1,fem:1,rh:.128,nl:.1,crest:.05,ct:.17,cw:.09,iris:'#ffd21f',er:.02,bill:B(.105,.05,.036,'#1b1c20',{duck:1}),billF:B(.105,.05,.036,'#26262a',{duck:1,tip:'#d79a2c'}),
 body(p,F){if(F){p.set('#8c9096').mix('#b9bdc2',p.scal(15,34)*.5).mix('#eeeeea',p.A(.8,1.1)).mix('#f0f0ec',p.T(.37,.41)).mix('#6b3b22',p.T(-.1,.37,.006));return}
  p.set('#f7f7f4').mix('#0f1115',p.A(0,.3,.02)*p.T(.44,1.1)).mix('#f7f7f4',p.L([[.27,.52],[.3,.74]],.016)+p.L([[.2,.55],[.22,.78]],.012)).mix('#23252a',p.T(.93,1.1));
  const h=p.T(-.1,.365,.007);p.mix('#0a3b2c',h).gloss(h*.85);p.mix('#ffffff',p.E(.53,.055,.085,.032,.12))},
 wing(p,F){wingDef(F?'#7e838a':'#17181c','#17181c',F?'#a7abb0':'#3a3b40')(p);const s=(1-p.pri);p.mix('#f7f7f4',s*sm(.22,.26,p.u)*(1-sm(.62,.68,p.u)))},tail:tailDef('#3a3c42','#666'),
 marks:['Round white spot between bill and eye (male)','Peaked, green-black head','Golden eye','Female: chocolate head, grey body'],where:'Diving in the fast open water',like:['redhead','mallard','wigeon'],call:'s1900-2100:.07 _.03 s2000-2200:.07 _.03 s1900-2150:.07 _.03 s2000-2200:.07',tip:'Wings whistle in flight, so birders nicknamed it the whistler.'});
S('wigeon','American Wigeon','Mareca americana',{...DUCK,cm:50,n:2,rar:3,rh:.118,nl:.09,tl:.24,bill:B(.105,.042,.038,'#9db4c6',{duck:1,tip:'#15161a'}),
 body(p){p.set('#b9806a').mix('#9c6552',p.bars(105,.4,.8)*.35).mix('#8d7465',p.A(0,.32)*.7).mix('#f4f3ef',p.A(.82,1.1)*p.T(.56,.84)).mix('#f4f3ef',p.E(.55,.88,.3,.03)).mix('#101114',p.T(.91,1.1));
  const h=p.T(-.1,.38);p.mix('#d6cfc0',h).mix('#4b463e',h*p.spots(44,95,.22)*.75).mix('#fbf6e4',p.A(0,.22,.02)*p.T(-.1,.24));const g=p.L([[.4,.14],[.36,.24],[.24,.36]],.075);p.mix('#127048',g).gloss(g*.9)},
 wing(p){wingDef('#8f8076','#5d5651','#a89a8e')(p);p.mix('#f7f6f2',sm(.12,.16,p.u)*p.cov*(1-p.pri));const s=(1-p.pri)*(1-p.cov)*(1-sm(.4,.45,p.f));p.mix('#0d4b33',s).gloss(s*.8)},tail:tailDef('#6f6a66','#b5aea8'),
 marks:['Cream-white forehead (it was once called baldpate)','Green swoosh behind the eye','Short blue-grey bill, black tip','Pinkish flanks'],where:'Open water, grazing near geese',like:['mallard','redhead','goldeneye'],call:'s2300-2700:.12 _.02 s2700-3300:.16 _.02 s3000-2300:.2',tip:'The call sounds like a squeaky toy: whee-whee-whew.'});
S('goose','Canada Goose','Branta canadensis',{...DUCK,cm:95,n:9,rh:.078,rn:.046,nl:.36,rb:.2,er:.012,flush:11,mode:'ice',leg:.12,phi:8,swim:0,hab:'iceEdge',legc:'#17171a',ws:1.05,wc:.27,bill:B(.095,.042,.034,'#131316',{duck:1}),
 body(p){p.set('#8b7863').mix('#cbb89e',p.scal(12,26,.6)*.8).mix('#d9cdb9',p.T(.42,.56)*p.A(.3,1.1)*.7).mix('#5e4e40',p.A(0,.35)*p.T(.46,.9)*.6).mix('#f4f3ef',p.T(.9,1.1)*p.A(.45,1.1)).mix('#1a1716',p.T(.92,1.1)*p.A(0,.35));
  p.mix('#121215',p.T(-.1,.415,.006)).mix('#fbfaf6',p.L([[1,.17],[.72,.18],[.5,.215]],.1))},
 wing:wingDef('#6d5b4b','#4a3e35','#c0ac92',{ek:.5,ck:.8}),tail:tailDef('#17161a','#333'),
 marks:['Black neck with a white chinstrap','Pale breast, barred brown body','White under the tail'],where:'Loafing on the ice shelf',like:['mallard','wigeon','raven'],call:'h420:.12 h620:.26 _.12 h400:.1 h600:.28',tip:'The size of the crowd tells you where the water is open.'});

/* --- woodpeckers ----------------------------------------------------------- */
const WP={phi:74,rb:.165,hb:.38,rh:.125,rn:.1,tl:.4,tw:.095,ts:'wedge',wext:.06,mode:'cling',hab:'trunk',legc:'#6d6f72',ws:.82,wc:.38,er:.021,flush:8};
const bwWing=o=>p=>{wingDef('#141418','#17171b','#26262b')(p);const c=Math.sin(p.u*(o?.r??46)+p.fi*0)*.5+.5;p.mix('#f2f0ea',sm(.6,.75,c)*(1-sm(.2,.34,Math.abs(p.fr-.5)))*sm(.1,.2,p.u)*(o?.k??1)*(o?.pri?p.pri:1))};
S('downy','Downy Woodpecker','Dryobates pubescens',{...WP,cm:16.5,n:3,fem:1,bill:B(.085,.034,.03,'#3a3a40'),body(p,F){PIED(p,F)},wing:bwWing(),
 tail(p){p.set('#141418').mix('#f2f0ea',sm(.6,.66,p.k)).mix('#141418',sm(.6,.66,p.k)*sm(.68,.76,.5+.5*Math.sin(p.v*30)))},
 marks:['Stubby bill, about a third of the head length','White stripe down the back','Black bars on the white outer tail','Male: red nape patch'],where:'Smaller trunks and feeders',like:['hairy','blackbacked','creeper'],call:'s4200-4000:.05 _.25 s4300-3500:.04 s4200-3400:.04 s4000-3200:.04 s3800-3000:.04 s3600-2800:.04 s3400-2600:.04',tip:'North America’s smallest woodpecker.'});
S('hairy','Hairy Woodpecker','Leuconotopicus villosus',{...WP,cm:24,n:2,rar:2,bill:B(.17,.042,.036,'#3a3a40'),body(p,F){PIED(p,F);p.mix('#15151a',p.L([[.64,.36],[.7,.45]],.05))},wing:bwWing(),
 tail(p){p.set('#141418').mix('#f4f2ec',sm(.6,.66,p.k))},
 marks:['Bill nearly as long as the head','Clean white outer tail, no bars','Bigger and leaner than a Downy'],where:'Mature poplar trunks',like:['downy','blackbacked','flicker'],call:'s3600-3900:.06 _.4 d26:.8',tip:'Bill length is the quickest way to rule out Downy.'});
S('blackbacked','Black-backed Woodpecker','Picoides arcticus',{...WP,cm:24,n:2,rar:4,fem:1,toes:3,hab:'dead',flush:6,bill:B(.16,.045,.038,'#4a4c52'),
 body(p,F){p.set('#f0ede5').mix('#15161a',p.A(.55,.9)*p.T(.48,.95)*p.bars(38,.45,.3)).mix('#0c0d13',p.A(0,.54)*p.T(.36,1.1)).mix('#0c0d13',p.T(-.1,.41)*p.A(0,.8)).mix('#f3f1ea',p.L([[.58,.0],[.58,.16],[.62,.34]],.042)).mix('#0c0d13',p.L([[.72,.08],[.7,.3],[.6,.45]],.045)).gloss(p.A(0,.5)*p.T(.36,1.1)*.35);if(!F)p.mix('#f0bb1d',p.E(0,.14,.23,.085,.2))},
 wing:bwWing({pri:1}),tail(p){p.set('#101116').mix('#f4f2ec',sm(.55,.62,p.k))},
 marks:['Solid glossy black back','Yellow crown patch (male)','Barred flanks, single white moustache','Only three toes on each foot'],where:'Dead and scorched spruce, flaking bark',like:['hairy','downy','pileated'],call:'s2100-1700:.06 _.5 d15:1.3',tip:'Look for freshly scaled orange bark. This one stops traffic on the trail.'});
S('pileated','Pileated Woodpecker','Dryocopus pileatus',{...WP,cm:45,n:1,rar:2,flush:13,rh:.105,rn:.062,nl:.12,rb:.145,crest:.115,ct:.24,cw:.075,cback:.09,iris:'#f0c94a',er:.017,bill:B(.2,.046,.036,'#6c6a66'),
 body(p){p.set('#15151a').mix('#2a2a30',p.scal(14,34)*.5);p.mix('#f5f3ed',p.A(.7,1.1)*p.T(-.1,.2)).mix('#f5f3ed',p.L([[.5,.0],[.54,.16],[.6,.3],[.66,.44]],.055)).mix('#15151a',p.L([[.42,.1],[.42,.3]],.055)).mix('#f5f3ed',p.L([[.33,.17],[.34,.3]],.014));p.mix('#d3201b',p.A(0,.3,.02)*p.T(-.1,.31)).mix('#8d0f10',p.A(0,.3)*p.T(-.1,.31)*p.streak(26,50,.16)*.6).mix('#d3201b',p.L([[.66,.05],[.67,.17]],.032))},
 wing(p){wingDef('#15151a','#17171b','#2e2e34')(p);p.mix('#f5f3ed',p.pri*(1-sm(.02,.1,p.f))*(1-p.cov)*.9)},tail:tailDef('#131317','#2b2b30'),
 marks:['Flaming red crest','Crow-sized, mostly black','White stripe down the neck','Red moustache (male)'],where:'Big old poplars; look for rectangular holes',like:['blackbacked','crow','hairy'],call:'s1100-1500:.09 _.06 s1200-1600:.09 _.05 s1250-1650:.09 _.05 s1250-1650:.09 _.05 s1200-1550:.09 _.06 s1100-1400:.1',tip:'Its rectangular excavations become homes for owls and ducks.'});
S('flicker','Northern Flicker','Colaptes auratus',{...WP,cm:31,n:2,rar:2,phi:62,bill:B(.16,.036,.032,'#33343a',{curve:.02}),
 body(p){p.set('#eadfcb').mix('#a88a66',p.A(0,.5)*p.T(.4,.9)).mix('#1f1a18',p.A(0,.48)*p.T(.42,.86)*p.bars(26,.32,.5)).mix('#1b1718',p.A(.5,1.1)*p.T(.52,1)*p.spots(15,28,.24)).mix('#f6f4ee',p.A(0,.5)*p.T(.88,1.1));
  p.mix('#c39a78',p.T(-.1,.41)).mix('#8d9094',p.A(0,.3)*p.T(-.1,.36)).mix('#d02a22',p.L([[0,.3],[.2,.3],[.28,.27]],.045)).mix('#17151a',p.L([[.64,.05],[.66,.25]],.05)).mix('#17151a',p.L([[1,.45],[.8,.45],[.64,.42]],.075))},
 wing(p){wingDef('#a5855f','#7d6249','#c5a47c',{ck:.1})(p);p.mix('#201a17',sm(.6,.7,.5+.5*Math.sin(p.u*44+p.n))).mix('#e4b32a',p.fe*p.pri*.9)},tail:tailDef('#17151a','#d9a92c',{tip:'#0e0d10'}),
 marks:['Black crescent bib','Spotted belly, barred brown back','Red nape and black moustache','Yellow flash under the wings, white rump'],where:'Trunks and open edges',like:['hairy','pileated','solitaire'],call:'s2600-2000:.2 _.4 s1700-2100:.07 _.03 s1700-2100:.07 _.03 s1700-2100:.07 _.03 s1700-2100:.07',tip:'Most leave for winter. The stayers live on berries and frozen ants.'});

/* --- crows, jays ----------------------------------------------------------- */
const CORV={phi:28,rb:.17,rh:.115,rn:.1,hb:.38,tl:.42,wext:.3,ws:1.05,wc:.4,wt:'finger',legc:'#17171a',er:.017,hab:'ground',mode:'ground',leg:.2,flush:11};
S('bluejay','Blue Jay','Cyanocitta cristata',{...CORV,cm:28,n:3,phi:38,wt:'round',ws:.76,leg:.13,rh:.12,crest:.11,ct:.23,cw:.07,cback:.09,tl:.5,ts:'round',hab:'feeder',mode:'perch',flush:7,er:.02,bill:B(.11,.05,.04,'#1b1c20'),
 body(p){p.set('#e6e6e6').mix('#c4c7cc',p.A(.55,.8)*.6).mix('#6d8fc9',p.A(0,.46)*p.T(.38,1.1)).mix('#4f78bd',p.scal(15,36)*p.A(0,.46)*p.T(.38,1.1)*.5);p.mix('#f1f1ef',p.T(-.1,.38)*p.A(.3,1.1)).mix('#5f86c9',p.A(0,.31,.02)*p.T(.02,.42)).mix('#3f66ad',p.A(0,.31)*p.streak(24,50,.12)*p.T(.02,.4)*.6);
  p.mix('#14161c',p.L([[1,.425],[.75,.41],[.5,.36],[.3,.32]],.034)).mix('#14161c',p.L([[.36,.0],[.42,.12]],.02)).mix('#14161c',p.L([[.42,.17],[.36,.3]],.014))},
 wing(p){wingDef('#4d7fd0','#3a70cc','#1b2c55',{ek:.4,ck:.2})(p);p.mix('#0f1420',(1-p.cov)*sm(.72,.82,.5+.5*Math.sin(p.f*52))*(1-p.pri*.6)).mix('#0f1420',p.cov*sm(.28,.3,p.u)*sm(.75,.85,.5+.5*Math.sin(p.u*150))*.8).mix('#fafaf8',sm(.385,.395,p.u)*(1-sm(.44,.45,p.u))).mix('#fafaf8',(1-p.pri)*sm(.72,.78,p.f)*.9)},
 tail(p){tailDef('#3d74cf','#1b2c55')(p);p.mix('#0f1420',sm(.75,.85,.5+.5*Math.sin(p.v*62))).mix('#fafaf8',sm(.9,.93,p.v)*sm(.2,.4,p.k))},
 marks:['Blue crest and black necklace','Black-barred blue wings with white patches','White-tipped tail'],where:'Loud, near the feeders',like:['magpie','shrike','solitaire'],call:'h2500:.32 _.12 h2450:.34',tip:'It can mimic a hawk to clear the feeder.'});
S('crow','American Crow','Corvus brachyrhynchos',{...CORV,cm:45,n:2,rar:2,ts:'round',bill:B(.14,.05,.036,'#141418',{curve:.012}),body(p){p.set('#0f1119').mix('#2b2c38',p.scal(15,36)*.6).gloss(.1)},wing:wingDef('#15151b','#121217','#2f3040',{gloss:.12}),tail:tailDef('#121217','#2a2b36',{gloss:.1}),
 marks:['Rounded, fan-shaped tail','Slim bill, smooth throat','Caws rather than croaks'],where:'Snowy field by the parking lot',like:['raven','magpie','pileated'],call:'h1250:.24 _.14 h1220:.24 _.14 h1200:.26',tip:'Few stay the winter in Edmonton. Rule out raven first.'});
S('raven','Common Raven','Corvus corax',{...CORV,cm:63,n:4,ts:'wedge',beard:.05,ws:1.2,rh:.12,flush:14,hab:'top',mode:'perch',soar:1,tl:.48,bill:B(.17,.072,.044,'#121216',{curve:.028}),body(p){p.set('#0b0d17').mix('#2c2e40',p.scal(15,36)*.65).mix('#2e3044',p.streak(14,24,.16)*p.A(.7,1.1)*p.T(.18,.44)).gloss(.18)},wing:wingDef('#12121a','#0f0f15','#30334a',{gloss:.2}),tail:tailDef('#101016','#2a2c40',{gloss:.18}),
 marks:['Wedge-shaped tail','Heavy, curved bill','Shaggy throat feathers','Deep croak, soaring flight'],where:'Treetops and over the valley',like:['crow','magpie','pileated'],call:'h420:.32 _.18 h400:.34 _.1',tip:'It rolls upside down in flight, seemingly for fun.'});
S('magpie','Black-billed Magpie','Pica hudsonia',{...CORV,cm:50,n:4,tl:.95,tw:.12,ts:'wedge',wt:'round',ws:.85,flush:6,bill:B(.115,.05,.036,'#141418',{curve:.012}),
 body(p){p.set('#f5f5f2').mix('#0f1015',p.T(-.1,.53)).mix('#0f1015',p.A(0,.36)*p.T(.5,1.1)).mix('#0f1015',p.T(.86,1.1)).mix('#f5f5f2',p.L([[.34,.5],[.24,.7]],.075)).gloss(p.T(-.1,.5)*.3)},
 wing(p){wingDef('#103a6e','#0f4f7d','#0b1c30',{gloss:.95})(p);p.mix('#f5f5f2',p.cov*(1-sm(.2,.24,p.u))*(1-sm(.4,.5,p.w)));p.mix('#f5f5f2',p.pri*(1-sm(.5,.6,p.f))*(1-p.fe)*(p.open?1:.0))},tail:tailDef('#0d5a4d','#0a2030',{gloss:1,x(p){p.mix('#4a2a78',sm(.75,.95,p.v)*.8)}}),
 marks:['Very long tail with green-violet sheen','Clean black-and-white body','White shoulder patches and wingtips'],where:'Everywhere; it supervises the parking lot',like:['bluejay','crow','shrike'],call:'h2300:.07 _.05 h2300:.07 _.05 h2300:.07 _.05 h2300:.07',tip:'Edmonton’s unofficial mascot. It noticed you first.'});
S('shrike','Northern Shrike','Lanius borealis',{cm:25,n:1,rar:3,phi:48,hab:'poplarTop',mode:'perch',tl:.5,ts:'round',flush:15,er:.021,bill:B(.085,.05,.036,'#26262a',{hook:.028}),
 body(p){p.set('#f0efec').mix('#b6b4b0',p.scal(18,48)*p.A(.6,1.1)*p.T(.42,.9)*.7).mix('#a3a9b1',p.A(0,.5,.05)*p.T(-.1,1.1)).mix('#f4f4f1',p.T(.92,1.1)).mix('#16171b',p.L([[.46,.02],[.44,.15],[.47,.28]],.05)).mix('#f4f4f1',p.L([[.34,.05],[.34,.22]],.016)*.8)},
 wing(p){wingDef('#17181c','#17181c','#4a4c52',{ek:.3})(p);p.mix('#9fa5ad',p.cov*(1-sm(.14,.2,p.u))).mix('#f6f6f3',p.pri*(1-sm(.1,.16,p.f))*(1-p.cov)).mix('#f6f6f3',sm(.94,.98,p.f)*.7)},tail:tailDef('#141519','#333',{outer:'#f3f3f0',ow:.72}),
 marks:['Narrow black mask','Hooked bill on a songbird','Pale grey, black wings with a white flash'],where:'Alone on the tip of a bare tree',like:['solitaire','bluejay','chickadee'],call:'h2900:.1 _.05 s2300-3000:.12 _.05 h2600:.12 _.05 s3100-2500:.14',tip:'A predatory songbird that stores prey on thorns.'});

/* --- small forest birds ----------------------------------------------------- */
const CHK={cm:13.5,rh:.155,rb:.215,hb:.29,tl:.44,tw:.09,phi:36,wext:.16,er:.02,legc:'#4b5663',hab:'feeder',mode:'perch',flush:3.2,n:7,bill:B(.052,.034,.03,'#1d1d21')};
S('chickadee','Black-capped Chickadee','Poecile atricapillus',{...CHK,
 body(p){p.set('#f1eee7').mix('#d9b98d',p.A(.52,.8,.07)*p.T(.52,.95)*.85).mix('#8f918c',p.A(0,.46,.05)*p.T(.37,1.1)).mix('#a59d88',p.A(0,.4)*p.T(.8,1.1)*.6);p.mix('#fbfaf6',p.T(-.1,.37)).mix('#121216',p.A(0,.41,.018)*p.T(-.1,.37)).mix('#121216',p.A(.7,1.1,.025)*p.T(-.1,.32+.02*p.n))},
 wing:wingDef('#7b7e7c','#4a4d50','#f2f2ef',{ek:.85,ck:.25}),tail:tailDef('#54585c','#e2e2de'),
 marks:['Black cap and bib','White cheeks','Buffy flanks, white-edged wings'],where:'Feeders; it may land close enough to touch',like:['boreal','whitenut','kinglet'],call:'s7800-6200:.05 s6800-5000:.05 _.02 h3500:.15 _.03 h3500:.15 _.03 h3500:.15 _.03 h3500:.16',tip:'More “dees” in the call means a more serious threat.'});
S('boreal','Boreal Chickadee','Poecile hudsonicus',{...CHK,n:2,rar:3,hab:'spruce',flush:4,
 body(p){p.set('#eeebe3').mix('#a5653f',p.A(.5,.84,.06)*p.T(.48,.97)).mix('#86725f',p.A(0,.48,.05)*p.T(.36,1.1));p.mix('#b9b9b7',p.T(-.1,.38)).mix('#f6f5f1',p.L([[.55,.06],[.57,.2]],.075)).mix('#6b4c37',p.A(0,.4,.02)*p.T(-.1,.38)).mix('#15151a',p.A(.74,1.1)*p.T(-.1,.29))},
 wing:wingDef('#7a7068','#565658','#8d8d8c',{ek:.5}),tail:tailDef('#5a5b5e','#8a8a8a'),
 marks:['Brown cap, not black','Cinnamon flanks','Grey sides of the neck, small white cheek'],where:'Dense spruce, usually quiet',like:['chickadee','rednut','kinglet'],call:'s6500-5200:.08 _.03 h2900:.26 _.06 h2800:.3',tip:'Its call is a slow, wheezy chick-a-day.'});
S('kinglet','Golden-crowned Kinglet','Regulus satrapa',{...CHK,cm:10,n:3,rar:2,hab:'spruce',rb:.21,hb:.27,tl:.34,flush:3.5,legc:'#6b5636',bill:B(.055,.022,.02,'#1d1d21'),
 body(p){p.set('#dcd9cb').mix('#8b8f63',p.A(0,.5,.07)*p.T(.3,1.1)).mix('#a7ab86',p.T(-.1,.4)).mix('#f4f2ea',p.L([[.36,.0],[.34,.16],[.36,.27]],.045)).mix('#16161a',p.L([[.47,.02],[.44,.15],[.45,.25]],.026)).mix('#16161a',p.A(0,.27,.015)*p.T(.0,.31)).mix('#ffc81a',p.A(0,.15,.02)*p.T(.02,.3)).mix('#ff7a14',p.A(0,.05,.02)*p.T(.08,.28)*.9).mix('#efece2',p.A(.62,1.1)*p.T(-.1,.3)*.7)},
 wing:wingDef('#7f8460','#33342f','#c5c757',{bar1:'#f3f1e6',ek:.75}),tail:tailDef('#4c4e40','#b3b75c'),
 marks:['Yellow crown stripe edged in black','White eyebrow, black eyeline','Tiny, with one white wingbar'],where:'High in spruce, constantly flitting',like:['chickadee','siskin','creeper'],call:'s7600-7800:.07 _.06 s7700-7900:.07 _.06 s7700-7900:.07',tip:'Weighs about as much as two pennies and survives -40.'});
const NUT={phi:22,rh:.145,rn:.13,rb:.185,hb:.33,tl:.2,tw:.095,wext:.1,leg:.045,mode:'clingdown',hab:'trunk',legc:'#5b5148',er:.021,flush:5};
S('whitenut','White-breasted Nuthatch','Sitta carolinensis',{...NUT,cm:15,n:3,bill:B(.125,.032,.03,'#4b4e55',{up:.01}),
 body(p){p.set('#f6f5f1').mix('#7f94ab',p.A(0,.46)*p.T(.36,1.1)).mix('#9a4f2c',p.A(.62,1.1)*p.T(.84,1.1)*.85);p.mix('#fbfaf7',p.T(-.1,.38)).mix('#15161c',p.A(0,.28,.018)*p.T(-.1,.42)).mix('#15161c',p.L([[.36,.4],[.5,.44]],.04))},
 wing:wingDef('#7388a0','#3b4350','#aebccb',{ek:.6}),tail:tailDef('#3a4452','#7f94ab',{outer:'#f1f1ee',ow:.75}),
 marks:['Clean white face around a dark eye','Black crown, blue-grey back','Walks headfirst down trunks'],where:'Trunks near the feeders',like:['rednut','chickadee','creeper'],call:'h1900:.13 _.12 h1900:.13 _.12 h1880:.13',tip:'Yank, yank, yank. Like a tiny tin horn.'});
S('rednut','Red-breasted Nuthatch','Sitta canadensis',{...NUT,cm:11.5,n:3,rh:.155,bill:B(.095,.03,.028,'#4b4e55',{up:.008}),
 body(p){p.set('#c9794a').mix('#e2aa7f',p.T(.38,.5)*.6).mix('#6f87a3',p.A(0,.46)*p.T(.36,1.1));p.mix('#f7f5f0',p.T(-.1,.37)).mix('#14151b',p.A(0,.25,.018)*p.T(-.1,.4)).mix('#14151b',p.L([[.46,.02],[.43,.15],[.44,.38]],.05))},
 wing:wingDef('#667e9a','#46515f','#93a5b8',{ek:.5}),tail:tailDef('#39434f','#6f87a3',{outer:'#efefec',ow:.78}),
 marks:['Black line through the eye','White eyebrow','Rusty underparts'],where:'Spruce trunks',like:['whitenut','boreal','chickadee'],call:'h1500:.26 _.1 h1500:.26 _.1 h1500:.26 _.1 h1480:.28',tip:'Smears its nest entrance with sticky resin.'});
S('creeper','Brown Creeper','Certhia americana',{cm:13,n:2,rar:2,phi:78,rb:.15,hb:.35,rh:.115,rn:.12,tl:.46,tw:.075,ts:'wedge',mode:'cling',hab:'trunk',flush:4,legc:'#8a7460',er:.018,wext:.06,bill:B(.13,.022,.02,'#4d3b30',{curve:.026}),
 body(p){p.set('#f5f2ea').mix('#7a5a3c',p.A(0,.52,.04)).mix('#efe2c8',p.A(0,.5)*p.streak(15,28,.17)*.95).mix('#3a281a',p.A(0,.5)*p.scal(15,28,.8)*.6).mix('#b0713c',p.A(0,.5)*p.T(.86,1.1)*.8).mix('#f5f1e6',p.L([[.34,.03],[.31,.16],[.34,.34]],.028)).mix('#5b4230',p.L([[.46,.05],[.45,.28]],.04)*.8)},
 wing(p){wingDef('#77583b','#4f3a28','#d9c39c',{ek:.55,ck:.8})(p);p.mix('#e9d5a8',(1-p.cov)*sm(.25,.29,p.f)*(1-sm(.42,.46,p.f)))},tail:tailDef('#8a6542','#5b4028'),
 marks:['Bark-coloured, streaked back','Thin, down-curved bill','Spirals up the trunk, propped on its tail'],where:'Rough bark; watch for bark that moves',like:['whitenut','downy','siskin'],call:'s7200-6900:.35',tip:'Lands low, spirals up, then drops to the next tree.'});
S('solitaire','Townsend’s Solitaire','Myadestes townsendi',{cm:21,n:1,rar:4,phi:58,rb:.165,rh:.12,rn:.105,tl:.62,tw:.09,hab:'poplarTop',mode:'perch',flush:12,er:.023,bill:B(.065,.034,.032,'#1d1d21'),
 body(p){p.set('#a3a4a6').mix('#8b8d91',p.A(0,.5,.08)*.7).mix('#b9b9b9',p.A(.7,1.1)*.5).mix('#fbfbf8',p.E(.42,.15,.078,.04,.12))},
 wing(p){wingDef('#7f8185','#46474b','#a8a9ab',{ek:.5})(p);p.mix('#d9a566',(1-p.cov)*sm(.05,.1,p.f)*(1-sm(.26,.32,p.f))*sm(.2,.35,p.w))},tail:tailDef('#404146','#777',{outer:'#f1f1ee',ow:.76}),
 marks:['Bold white eye-ring','Slim, all-grey, long-tailed','Buff patch in the wing'],where:'Upright on an exposed tip near berries',like:['shrike','flicker','junco'],call:'s2500-2550:.12 _.7 s2500-2550:.12 _.7 s2480-2530:.12',tip:'A mountain bird. One clear toot, over and over.'});

/* --- finches --------------------------------------------------------------- */
const FIN={phi:44,rh:.128,rb:.185,hb:.34,tl:.36,tw:.1,ts:'notch',wext:.2,hab:'feeder',mode:'perch',flush:5,er:.02,legc:'#4a3a34'};
S('pinegros','Pine Grosbeak','Pinicola enucleator',{...FIN,cm:23,n:4,rar:2,fem:1,rb:.205,rh:.13,tl:.44,flush:4,hab:'spruceTop',bill:B(.07,.066,.054,'#2f2d31',{hook:.016}),
 body(p,F){const c=F?'#a5a5a4':'#d24a55',h=F?'#c0983a':'#d8434f';p.set('#a3a3a5').mix(c,p.T(-.1,.62,.05)).mix(c,p.A(0,.42,.08)).mix('#8a8b8e',p.A(.5,1.1,.08)*p.T(.62,1.1)).mix(h,p.T(-.1,.36,.03)*(F?.85:1));p.mix('#6f3d44',F?0:p.A(0,.4)*p.T(.42,.88)*p.scal(14,32,.5)*.75).mix('#77787a',p.scal(17,40)*.35).mix('#3a3238',p.L([[.46,.04],[.44,.14]],.028)*.7)},
 wing:wingDef('#4d4a4e','#2c2b2f','#d9d9d7',{bar1:'#f6f5f2',bar2:'#f1f0ec',ek:.7}),tail:tailDef('#2f2e32','#8d8a8d'),
 marks:['Big, plump finch with a stubby dark bill','Rose-red with grey flanks (male)','Two white wingbars','Female: grey with a mustard head'],where:'Spruce tips and mountain-ash',like:['whitecross','redcross','housefinch'],call:'s2600-3300:.12 _.03 s3200-2400:.14 _.03 s2500-3000:.13',tip:'So tame that early birders called it a mope.'});
S('housefinch','House Finch','Haemorhous mexicanus',{...FIN,cm:14,n:5,fem:1,bill:B(.062,.05,.044,'#8d8377',{curve:.01}),
 body(p,F){p.set('#e2d9c8').mix('#9a8468',p.A(0,.5,.06)).mix('#5f4a38',p.streak(15,24,.17)*p.T(.44,.98)*.85);if(F)p.mix('#a08c72',p.T(-.1,.38)*.8).mix('#6b5743',p.streak(26,56,.13)*p.T(-.1,.44)*.7);else{p.mix('#8c7058',p.T(-.1,.4)*.8).mix('#d63a34',p.A(.6,1.1,.05)*p.T(-.1,.54,.04)).mix('#d63a34',p.L([[0,.05],[.28,.09],[.31,.27]],.065)).mix('#d9564a',p.A(0,.3)*p.T(-.1,.09)).mix('#d9584c',p.A(0,.35)*p.T(.88,1.1))}},
 wing:wingDef('#7b6650','#58483a','#cbb796',{bar1:'#dccbb0',bar2:'#cdbb9f',ek:.6}),tail:tailDef('#5d4c3e','#a8947a'),
 marks:['Red on brow, throat and breast (male)','Blurry brown streaks down the flanks','Curved top edge to the bill'],where:'Feeders by the picnic shelter',like:['pinegros','siskin','redcross'],call:'s3200-3900:.09 s3700-2900:.09 s3000-4100:.1 s3900-3100:.09 s2700-3500:.1 h3000:.2',tip:'The red comes from pigment in its food.'});
S('redcross','Red Crossbill','Loxia curvirostra',{...FIN,cm:16,n:6,rar:2,fem:1,rh:.142,hab:'spruceTop',bill:B(.095,.054,.044,'#4e4844',{cross:1,curve:.022}),
 body(p,F){p.set(F?'#9c9a58':'#b8432f').mix(F?'#76744a':'#8d2f22',p.scal(17,40)*.55).mix(F?'#6f6b4a':'#7a3027',p.A(0,.42,.08)*p.T(.4,.9)*.6).mix('#b7aca0',p.A(.7,1.1)*p.T(.82,1.1)*.8).mix(F?'#6b6748':'#6d2c25',p.E(.47,.2,.09,.06,.6)*.6)},
 wing:wingDef('#3f3230','#332a29','#6a5148',{ek:.35}),tail:tailDef('#352b2a','#6a5148'),
 marks:['Bill tips cross','Brick red with plain dark wings, no wingbars','Female: olive-yellow'],where:'Cone-laden spruce tops',like:['whitecross','pinegros','housefinch'],call:'s3300-2700:.07 _.1 s3300-2700:.07 _.1 s3300-2700:.07',tip:'The crossed bill pries cone scales apart like a crowbar.'});
S('whitecross','White-winged Crossbill','Loxia leucoptera',{...FIN,cm:16,n:3,rar:3,rh:.138,hab:'spruceTop',bill:B(.09,.046,.038,'#4e4844',{cross:1,curve:.022}),
 body(p){p.set('#d8506a').mix('#b83a55',p.scal(17,40)*.5).mix('#b9adab',p.A(.6,1.1,.08)*p.T(.62,1.1)).mix('#201c20',p.A(0,.4,.05)*p.T(.52,.82)*.8).mix('#3a262c',p.L([[.46,.08],[.47,.25]],.04)*.6)},
 wing:wingDef('#141317','#141317','#3a383d',{bar1:'#fcfbf8',bar2:'#fcfbf8',ek:.3}),tail:tailDef('#151418','#3f3d42'),
 marks:['Two bold white wingbars on black wings','Rose-pink body','Crossed bill tips'],where:'Cone-laden spruce tops',like:['redcross','pinegros','housefinch'],call:'h2700:.06 h2800:.06 h2700:.06 h2800:.06 h2700:.06 _.03 s3500-3500:.3',tip:'It will nest in midwinter if the cones are good.'});
S('siskin','Pine Siskin','Spinus pinus',{...FIN,cm:12.5,n:7,rar:1,rh:.125,rb:.175,bill:B(.07,.032,.028,'#6b6660'),
 body(p){p.set('#ece4d2').mix('#a08763',p.A(0,.48,.06)).mix('#b49c78',p.T(-.1,.36)*p.A(0,.7)*.7).mix('#48372a',p.streak(16,28,.15)*p.T(.36,1)*.95).mix('#4f3d2f',p.streak(28,60,.13)*p.T(-.1,.38)*.75)},
 wing(p){wingDef('#5e4b39','#302a26','#a39172',{bar1:'#f0e6cb',bar2:'#d9caa6',ek:.4})(p);p.mix('#f3d12e',(1-p.cov)*(1-sm(.2,.28,p.f))).mix('#f3d12e',p.fe*p.pri*.8)},tail:tailDef('#38302a','#e3c541',{x(p){p.mix('#f0cd33',(1-sm(.35,.45,p.v))*sm(.2,.3,p.k))}}),
 marks:['Brown streaks all over','Yellow flash in the wing and tail','Thin, sharp bill'],where:'Chattering flocks at feeders and cones',like:['housefinch','creeper','kinglet'],call:'h3300:.08 h3400:.07 _.05 s2500-5200:.6',tip:'Listen for the rising zzzzzip, like a zipper.'});
S('junco','Dark-eyed Junco','Junco hyemalis',{...FIN,cm:15,n:4,rar:1,phi:30,hab:'seedGround',mode:'ground',leg:.15,bill:B(.058,.042,.036,'#efb7a8'),legc:'#a0776a',
 body(p){p.set('#f6f5f1').mix('#565b64',p.A(0,.62,.05)).mix('#4b5059',p.T(-.1,.555,.018)).mix('#656a73',p.scal(17,42)*p.T(-.1,.55)*.35).mix('#34383f',p.T(-.1,.2)*p.A(0,.75)*.5)},
 wing:wingDef('#565a62','#3c3f46','#8b8c90',{ek:.5}),tail:tailDef('#33363c','#555',{outer:'#fbfbf8',ow:.6}),
 marks:['Slate hood, crisp white belly','Pale pink bill','White outer tail feathers flash in flight'],where:'On the snow under the feeders',like:['solitaire','chickadee','housefinch'],call:'s5200-5000:.04 _.12 s5200-5000:.04 _.12 s4200-4700:.04 s4200-4700:.04 s4200-4700:.04 s4200-4700:.04 s4200-4700:.04',tip:'Birders call it the snowbird.'});

/* --- pigeon, raptors, owls -------------------------------------------------- */
S('pigeon','Rock Pigeon','Columba livia',{cm:32,n:5,phi:24,rb:.195,rh:.092,rn:.078,nl:.06,hb:.36,tl:.36,tw:.12,ts:'round',wt:'point',ws:.95,wc:.34,wext:.2,hab:'bridge',mode:'perch',leg:.1,legc:'#c04a48',flush:7,iris:'#e8641e',er:.018,bill:B(.075,.03,.028,'#2b2c30',{cere:'#eeeeea'}),
 body(p){p.set('#9aa2ae').mix('#c3c8cf',p.A(0,.5)*p.T(.44,.85)*.7).mix('#f0f0ee',p.A(0,.5)*p.T(.88,.96)).mix('#5b6370',p.T(-.1,.3));const n=p.T(.27,.46,.03);p.mix('#2f7a62',n).mix('#7a3f86',p.T(.38,.47,.02)*.8).gloss(n)},
 wing(p){wingDef('#bcc2ca','#8f97a3','#7b828c',{ek:.35,ck:.12})(p);p.mix('#1c1d22',sm(.3,.315,p.u)*(1-sm(.37,.385,p.u))*(1-p.pri*.8)).mix('#1c1d22',(1-p.pri)*sm(.12,.15,p.f)*(1-sm(.28,.31,p.f)))},tail:tailDef('#8c94a1','#6b727d',{x(p){p.mix('#1f2026',sm(.8,.83,p.v)*(1-sm(.95,.97,p.v)))}}),
 marks:['Two black bars on a pale grey wing','Green and purple neck sheen','Orange eye, white cere, red feet'],where:'Under the Quesnell Bridge and on the barn roof',like:['magpie','coopers','crow'],call:'s260-330:.3 _.05 s330-260:.5 _.1 s260-320:.3',tip:'Built for cliffs. A freeway bridge is close enough.'});
const HAWK={phi:66,rb:.18,hb:.38,rh:.115,rn:.11,leg:.16,wt:'finger',ws:1.05,wc:.42,tl:.5,tw:.12,ts:'round',wext:.12,legc:'#e0b32a',hab:'hawk',mode:'perch',claw:1,er:.021,brow:1,flush:15};
S('goshawk','American Goshawk','Astur atricapillus',{...HAWK,cm:58,n:1,rar:4,rb:.195,iris:'#d2351f',bill:B(.095,.066,.046,'#33363d',{hook:.045,cere:'#d9c44a'}),
 body(p){p.set('#e4e5e6').mix('#7c828b',p.A(.5,1.1)*p.T(.38,.92)*p.bars(62,.45,1)*.85).mix('#4a4e56',p.streak(14,22,.06)*p.A(.55,1.1)*p.T(.36,.8)*.8).mix('#5c6876',p.A(0,.5,.03)*p.T(.33,1.1)).mix('#465160',p.scal(14,30)*p.A(0,.5)*p.T(.33,1)*.5).mix('#f3f3f1',p.T(.92,1.1)*p.A(.5,1.1));
  p.mix('#22262e',p.A(0,.3,.02)*p.T(-.1,.36)).mix('#22262e',p.L([[.44,.12],[.46,.28],[.42,.36]],.065)).mix('#f6f6f3',p.L([[.33,.06],[.31,.18],[.29,.33]],.03))},
 wing:wingDef('#5b6775','#4d5764','#7b8794',{ek:.35,x(p){p.mix('#38404b',(1-p.cov)*sm(.7,.8,.5+.5*Math.sin(p.f*30))*.5)}}),tail:tailDef('#6b7683','#59636f',{bands:3.6,bc:'#39414c',bk:.8,tip:'#e9e9e6',ts:.97}),
 marks:['Bold white eyebrow, dark cap','Fine grey barring below','Burning red eye','Heavy-set, larger than a raven looks'],where:'Hidden inside mature forest',like:['coopers','eagle','raven'],call:'h2100:.13 _.05 h2150:.13 _.05 h2150:.13 _.05 h2150:.13 _.05 h2100:.13',tip:'If every squirrel and jay goes silent, look up.'});
S('coopers','Cooper’s Hawk','Astur cooperii',{...HAWK,cm:42,n:1,rar:3,tl:.62,iris:'#d9481f',bill:B(.08,.056,.042,'#33363d',{hook:.038,cere:'#e3c944'}),
 body(p){p.set('#f3ebe0').mix('#b9683f',p.A(.5,1.1)*p.T(.36,.9)*p.bars(30,.52,.5)*.9).mix('#64717f',p.A(0,.5,.03)*p.T(.36,1.1)).mix('#4d5966',p.scal(14,30)*p.A(0,.5)*p.T(.36,1)*.5).mix('#f6f4ee',p.T(.92,1.1)*p.A(.5,1.1));
  p.mix('#d5a183',p.L([[.5,.1],[.52,.32]],.1)*.8).mix('#313a46',p.A(0,.31,.02)*p.T(-.1,.27)).mix('#8c969f',p.A(0,.34)*p.T(.28,.36)).mix('#efe5d8',p.A(.74,1.1)*p.T(-.1,.34)*.8)},
 wing:wingDef('#63707e','#535e6b','#838e9a',{ek:.35}),tail:tailDef('#7e8893','#66707b',{bands:3.7,bc:'#343b45',tip:'#fbfaf6',ts:.93}),
 marks:['Rusty bars below','Long, rounded tail with a wide white tip','Dark cap with a paler nape'],where:'Watching the feeders from a branch',like:['goshawk','shrike','pigeon'],call:'h1900:.09 _.05 h1900:.09 _.05 h1900:.09 _.05 h1900:.09 _.05 h1900:.09',tip:'Threads through trees at full speed after songbirds.'});
S('eagle','Bald Eagle','Haliaeetus leucocephalus',{...HAWK,cm:84,n:1,rar:2,phi:60,rh:.115,rb:.19,ws:1.45,wc:.44,tl:.38,tw:.14,leg:.12,hab:'eagle',soar:1,iris:'#f0dc8a',flush:22,er:.017,bill:B(.14,.09,.056,'#eab42c',{hook:.06,cere:'#e8c23a'}),
 body(p){p.set('#4a3425').mix('#7a5d44',p.scal(12,28,.68)*.7).mix('#2f2018',p.streak(12,28,.12)*.5).mix('#f7f5ee',p.T(.93,1.1));const h=1-sm(.37,.43,p.t+Math.abs(p.fx||0)*.05);p.mix('#f8f6ef',h).mix('#d9d4c6',h*p.streak(24,46,.13)*.5)},
 wing:wingDef('#46301f','#2c1f17','#6d523b',{ek:.35,ck:.7}),tail:tailDef('#f8f6ef','#cfcabc'),
 marks:['White head and tail (adult)','Massive yellow bill','Soars on flat, plank-like wings'],where:'Over the river, or a big riverbank poplar',like:['goshawk','raven','ghowl'],call:'s2900-2500:.09 _.04 s3100-2600:.09 _.04 s2900-2400:.09 _.04 s2700-2200:.09 _.04 s2500-2000:.1',tip:'The fierce scream in films belongs to a Red-tailed Hawk.'});
const OWL={owl:1,phi:80,rh:.18,rn:.205,rb:.22,hb:.34,tl:.2,tw:.12,ts:'round',wext:.06,ws:1,wc:.46,wt:'round',leg:.05,iris:'#ffce1f',er:.05,ea:.36,et:.052,hab:'branch',mode:'perch',claw:1,feathered:1,flush:7,legc:'#c5a982'};
S('ghowl','Great Horned Owl','Bubo virginianus',{...OWL,cm:55,n:2,rar:3,tufts:1,hab:'owl',bill:B(.06,.05,.036,'#26262a',{hook:.05}),
 body(p){p.set('#dccbb0').mix('#5a4330',p.A(.45,1.1)*p.T(.44,1)*p.bars(32,.42,.7)*.9).mix('#6d543d',p.A(0,.48,.05)*p.T(.16,1.1)).mix('#c9b08c',p.A(0,.48)*p.T(.16,1.1)*sm(.55,.75,vnoise(p.a*30,p.t*70))*.7).mix('#2e2219',p.A(0,.5)*p.T(.16,1.1)*p.streak(13,24,.14)*.8);
  p.mix('#33261c',p.A(.35,1.1)*p.T(.36,.47)*p.streak(12,20,.16)*.7).mix('#b8743c',p.T(-.1,.108)).mix('#8a5228',p.T(.03,.108)*p.A(.3,.7)*sm(.4,.7,vnoise(p.a*60,p.t*30))*.5).mix('#f3efe5',p.T(-.1,.07)*p.A(0,.22)).mix('#efe9dc',p.E(.36,.052,.17,.034)*.25).mix('#17120f',p.T(.108,.125,.004)*p.A(.18,.86)).mix('#fbf8f0',p.A(.72,1.1)*p.T(.13,.3)).mix('#241a14',p.E(.36,.052,.125,.03,.18)*.75)},
 wing(p){wingDef('#6b5239','#5c4632','#9d8262',{ek:.2,ck:.4})(p);p.mix('#2f231a',sm(.55,.75,.5+.5*Math.sin(p.u*34+p.n*2))*.75).mix('#d9c6a5',p.cov*sm(.72,.85,vnoise(p.u*30,p.w*24)))},tail:tailDef('#8c6f50','#5a4431',{bands:4,bc:'#3a2b20'}),
 marks:['Wide-set ear tufts','Orange facial disc','White throat, fine barring below','Huge yellow eyes'],where:'Tight against a spruce trunk, mid-height',like:['sawwhet','goshawk','coopers'],call:'s300-290:.28 _.1 s300-290:.12 _.05 s300-290:.12 _.25 s300-280:.45 _.25 s300-280:.45',tip:'Pairs begin hooting in midwinter and may nest by February.'});
S('sawwhet','Northern Saw-whet Owl','Aegolius acadicus',{...OWL,cm:20,n:1,rar:4,rh:.215,rn:.225,rb:.225,hb:.27,tl:.12,er:.056,hab:'lowspruce',flush:3.5,bill:B(.045,.036,.03,'#26262a',{hook:.032}),
 body(p){p.set('#f3ede2').mix('#9a5c36',p.A(.42,1.1)*p.T(.36,.98)*p.streak(13,15,.2)).mix('#7b5439',p.A(0,.47,.04)*p.T(.13,1.1)).mix('#f3ede2',p.A(0,.45)*p.T(.13,.3)*p.streak(30,40,.1)*.95).mix('#f6f1e7',p.A(.1,.45)*p.T(.5,.9)*p.spots(10,16,.2)*.9);
  p.mix('#b58a68',p.T(-.1,.115)).mix('#f8f5ee',p.T(-.1,.075)*p.A(0,.26)).mix('#8a5a3a',p.T(.06,.115)*p.streak(44,9,.16)*.7).mix('#f8f5ee',p.A(.6,1.1)*p.T(.02,.1)*.8).mix('#4a3122',p.T(.112,.128,.005)*p.A(.25,.8)).mix('#1c1512',p.E(.36,.052,.12,.032,.18)*.8)},
 wing(p){wingDef('#7a5339','#664430','#94694a',{ek:.3,ck:.3})(p);p.mix('#f5efe4',p.cov*p.spt*.9).mix('#f5efe4',(1-p.cov)*sm(.8,.9,.5+.5*Math.sin(p.f*24))*p.fe)},tail:tailDef('#6b4a34','#94694a',{bands:3,bc:'#efe8db',bk:.6}),
 marks:['Robin-sized, big round head, no tufts','Chestnut streaks on white','Fine white streaks on the crown'],where:'Roosting low in thick young spruce',like:['ghowl','boreal','creeper'],call:'s1100-1100:.13 _.3 s1100-1100:.13 _.3 s1100-1100:.13 _.3 s1100-1100:.13 _.3 s1100-1100:.13',tip:'Search near eye level. Keep your distance and keep it quiet.'});

/* ===== texture ============================================================= */
const TEX=(matchMedia('(pointer:coarse)').matches)?512:768;
function paintTexture(sp,F,TX=TEX){
  const W=TX,H=TX,d=new Uint8Array(W*H*4),p=new Paint(),bH=Math.floor(H*.984),hw=W>>1,seed=sp.cm*7.3;
  const put=(x,y,k)=>{const i=(y*W+x)*4;d[i]=clamp(p.r*k,0,255);d[i+1]=clamp(p.g*k,0,255);d[i+2]=clamp(p.b*k,0,255);d[i+3]=255-p.ir*200};
  for(let y=0;y<bH;y++)for(let x=0;x<hw;x++){const a=x/(hw-1),t=y/(bH-1),head=t<.36;p.ir=0;
    p.n=vnoise(a*26+seed,t*60)*2-1;const hn=vnoise(a*150,t*240+seed);p.a=a+p.n*.011+(hn-.5)*.012;p.t=t+(vnoise(a*60+9,t*70)-.5)*.007;
    p.fx=0;sp.body(p,F);p.a+=(hn-.5)*.03+p.n*.02;p.t+=(vnoise(a*22,t*19+seed)-.5)*.03;const e=head?p.scal(34,70,.62)*.07:p.scal(17,34,.66)*.13,q=1-e+(hn-.5)*.16+(vnoise(a*(head?240:130),t*30)-.5)*.13;put(x,y,q)}
  const wing=(y0,y1,open)=>{for(let y=y0;y<y1;y++)for(let x=hw;x<W;x++){const u=(x-hw)/(hw-1),w=(y-y0)/(y1-y0-1);p.ir=0;p.open=open;p.n=vnoise(u*20+seed,w*20)*2-1;
    p.u=u+p.n*.006;p.w=w;p.cov=1-sm(.41,.43,p.u);p.f=clamp((p.u-.42)/.58);const g=open?w*19:(w*.92+Math.max(0,u-.42)*.35)*9;p.fi=Math.floor(g);p.fr=g-p.fi;p.fe=sm(.8,.9,p.fr)*(1-p.cov);
    p.pri=open?sm(.5,.53,w):Math.max(sm(.66,.72,u),sm(.72,.76,w)*sm(.42,.46,u));p.a=w;p.t=u;p.scl=p.scal(open?16:9,14,.7);p.spt=p.spots(open?14:8,11,.2);sp.wing(p,F);
    const line=1-sm(0,.09,Math.min(p.fr,1-p.fr)),hn=vnoise(u*50,w*230);put(x,y,1-(p.cov>.5?p.scl*.24:line*.42)+(hn-.5)*.14-(1-sm(0,.03,Math.abs(p.u-.44)))*.25)}};
  const a=Math.floor(H*.328),b=Math.floor(H*.656);wing(0,a,0);wing(a,b,1);
  for(let y=b;y<bH;y++)for(let x=hw;x<W;x++){const v=(x-hw)/(hw-1),s=(y-b)/(bH-b-1)*2-1,g=(s+1)*6;p.ir=0;p.v=v;p.k=Math.abs(s);p.n=vnoise(v*20,s*9+seed)*2-1;p.fr=g-Math.floor(g);p.fe=sm(.8,.92,s<0?1-p.fr:p.fr);sp.tail(p,F);
    const line=1-sm(0,.08,Math.min(p.fr,1-p.fr)),sh=1-sm(.0,.05,Math.abs(p.fr-.5));put(x,y,1-line*.38-sh*.14+(vnoise(v*50,s*110)-.5)*.13)}
  d.fill(255,bH*W*4);const tx=new THREE.DataTexture(d,W,H,THREE.RGBAFormat);tx.encoding=THREE.sRGBEncoding;tx.magFilter=THREE.LinearFilter;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.generateMipmaps=true;tx.anisotropy=8;tx.needsUpdate=true;return tx}

/* ===== geometry ============================================================ */
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
class Geo{constructor(){this.p=[];this.uv=[];this.c=[];this.h=[];this.w=[];this.i=[];this.weld=[]}
  v(x,y,z,u=.75,v=.994,c=null,h=0,w=0){this.p.push(x,y,z);this.uv.push(u,v);c?this.c.push(c.r,c.g,c.b):this.c.push(1,1,1);this.h.push(h);this.w.push(w);return this.p.length/3-1}
  grid(n,m,f,flip){const s=this.p.length/3;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)f(i/n,j/m,i,j);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=s+i*(m+1)+j,b=a+1,c=a+m+1,d=c+1;flip?this.i.push(a,c,b,b,c,d):this.i.push(a,b,c,b,d,c)}return s}
  tube(pts,col,seg=8,h=0){ // pts: [x,y,z,ry,rz] ; col colour or fn(k,side)
    const N=pts.length,V=pts.map(q=>new THREE.Vector3(q[0],q[1],q[2]));const s=this.grid(N-1,seg,(k,g,i)=>{const q=pts[i],T=V[Math.min(i+1,N-1)].clone().sub(V[Math.max(i-1,0)]).normalize();let up=Math.abs(T.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);const Z=T.clone().cross(up).normalize(),Y=Z.clone().cross(T);const an=g*6.28318,c=Math.cos(an),sn=Math.sin(an);
      const cc=typeof col==='function'?col(k,c):col;this.v(q[0]+Y.x*c*q[3]+Z.x*sn*q[4],q[1]+Y.y*c*q[3]+Z.y*sn*q[4],q[2]+Y.z*c*q[3]+Z.z*sn*q[4],undefined,undefined,cc,h)});for(let i=0;i<N;i++)this.weld.push([s+i*(seg+1),s+i*(seg+1)+seg]);}
  ball(x,y,z,ax,r,colf,h=0,n=12,m=8){const A=new THREE.Vector3(...ax).normalize(),U=Math.abs(A.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),X=A.clone().cross(U).normalize(),Y=X.clone().cross(A);
    this.grid(m,n,(k,g)=>{const p=k*Math.PI,an=g*6.28318,s=Math.sin(p)*r,c=Math.cos(p)*r;this.v(x+A.x*c+X.x*Math.cos(an)*s+Y.x*Math.sin(an)*s,y+A.y*c+X.y*Math.cos(an)*s+Y.y*Math.sin(an)*s,z+A.z*c+X.z*Math.cos(an)*s+Y.z*Math.sin(an)*s,undefined,undefined,colf(k),h)})}
  done(scale){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p.map(v=>v*scale),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('aHead',new THREE.Float32BufferAttribute(this.h,1));g.setAttribute('aWing',new THREE.Float32BufferAttribute(this.w,1));g.setIndex(this.i);g.computeVertexNormals();
    const n=g.attributes.normal;for(const[a,b]of this.weld){const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}g.computeBoundingSphere();g.boundingSphere.radius*=1.6;return g}}

function rig(sp,pose){
  const fly=pose==='fly',ph=(fly?6:sp.phi)*Math.PI/180,dx=Math.cos(ph),dy=Math.sin(ph),{hb,rb,rh}=sp,rn=sp.rn??rh*.93,C=[0,0];
  const nl=sp.nl,N=[dx*hb*.78,dy*hb*.78+(fly?0:.1*rb)],Hc=[dx*(hb*.9+rh*.62)+(fly?nl*.95:nl*.3)+(sp.owl?.03:.015),dy*(hb*.9+rh*.62)+(fly?nl*.12:nl)+(fly?.02:.035*Math.cos(ph)+.01)];
  const back=[Hc[0]-rh*.45,Hc[1]-rh*.16-(nl?rh*.2:0)],nk=k=>[lerp(back[0],N[0],k),lerp(back[1],N[1],k)];
  const ax=(k,r,t,rz=r)=>[t,C[0]+dx*hb*k,C[1]+dy*hb*k,r,rz];
  const K=sp.owl?[[0,Hc[0]+rh*.86,Hc[1]-rh*.1,.004,.004],[.05,Hc[0]+rh*.83,Hc[1]-rh*.02,rh*.55,rh*.62],[.1,Hc[0]+rh*.62,Hc[1],rh*.82,rh*.93],[.18,Hc[0]+rh*.12,Hc[1],rh*.98,rh*1.1],[.28,Hc[0]-rh*.5,Hc[1]-rh*.18,rh*.9,rh*1.02]]
    :[[0,Hc[0]+rh*.98,Hc[1]-rh*.12,rh*.16,rh*.16],[.05,Hc[0]+rh*.8,Hc[1]-rh*.07,rh*.55,rh*.5],[.1,Hc[0]+rh*.45,Hc[1],rh*.87,rh*.8],[.17,Hc[0],Hc[1],rh,rh*.93],[.26,back[0],back[1],lerp(rh,rn,.35)*.97,lerp(rh,rn,.35)*.93]];
  K.push([.325,...nk(.38),lerp(rn,rb,.08)*1.02,rn*1.0],[.38,...nk(.75),sp.owl?rb*.93:lerp(rn,rb*.75,nl>.1?.35:.5),sp.owl?rb*.98:lerp(rn,rb*.75,nl>.1?.3:.45)]);
  K.push(ax(.74,rb*.76,.43),ax(.42,rb*.95,.52),ax(0,rb,.65),ax(-.45,rb*.82,.78),ax(-.82,rb*.5,.9),ax(-1.12,rb*.17,1,rb*.3));
  if(nl>.1){} 
  const n=K.length,key=t=>{const out=[0,0,0,0,0,0];let i=0;while(i<n-2&&t>K[i+1][0])i++;const A=K[i],D=K[i+1],h=D[0]-A[0],u=clamp((t-A[0])/h);for(let c=1;c<5;c++){const sl=(D[c]-A[c])/h,m0=i?((A[c]-K[i-1][c])/(A[0]-K[i-1][0])+sl)/2:sl,m1=i<n-2?((K[i+2][c]-D[c])/(K[i+2][0]-D[0])+sl)/2:sl,u2=u*u,u3=u2*u;
      out[c-1]=(2*u3-3*u2+1)*A[c]+(u3-2*u2+u)*h*m0+(-2*u3+3*u2)*D[c]+(u3-u2)*h*m1}return out};
  const frame=t=>{const e=.012,a=key(clamp(t-e)),b=key(clamp(t+e)),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/l,-(b[0]-a[0])/l]};
  const surf=(th,t,k=1,add=0)=>{const q=key(t),f=frame(t),c=Math.cos(th),s=Math.sin(th);let ry=(c<0&&sp.swim?.78:1)*Math.max(q[2],.002)*k+add,rz=Math.max(q[3],.002)*k+add,bx=0;
    if(sp.crest&&c>0){const g=Math.exp(-(((t-sp.ct)/sp.cw)**2))*c**5;ry+=sp.crest*g;bx=-(sp.cback||0)*g*g}if(sp.beard&&c<0)ry+=sp.beard*Math.exp(-(((t-.3)/.07)**2))*c*c;
    if(sp.brow){const g=Math.exp(-(((t-.13)/.05)**2))*Math.exp(-(((Math.abs(th)/Math.PI-.31)/.06)**2));ry+=.012*g;rz+=.02*g}
    return[q[0]+f[0]*c*ry+bx,q[1]+f[1]*c*ry,s*rz]};
  return{K,key,frame,surf,dx,dy,Hc,C}}

function buildBird(sp,pose,F){ // pose: perch | cling | swim | fly
  const G=new Geo(),R=rig(sp,pose),{surf,dx,dy,Hc}=R,{hb,rb,rh}=sp,fly=pose==='fly',hw=t=>1-sm(sp.nl>.1?.3:.27,.43,t);
  const N=64,M=44,s0=G.grid(N,M,(k,g)=>{const t=k<.5?k*.86*1:.43+(k-.5)*1.14,th=(g*2-1)*Math.PI,q=surf(th,t);G.v(q[0],q[1],q[2],Math.abs(g*2-1)*.496+.001,t*.98+.001,null,hw(t))},true);for(let i=0;i<=N;i++)G.weld.push([s0+i*(M+1),s0+i*(M+1)+M]);
  // eyes
  const ea=(sp.ea??.42)*Math.PI,et=sp.et??.15,iris=lin(sp.iris),blk=lin('#050507'),wh=new THREE.Color(1.6,1.6,1.6);
  for(const s of[1,-1]){const q=surf(ea*s,et),a=surf(ea*s+.12,et),b=surf(ea*s-.12,et),c=surf(ea*s,et+.015),d=surf(ea*s,et-.015),n=new THREE.Vector3(a[0]-b[0],a[1]-b[1],a[2]-b[2]).cross(new THREE.Vector3(c[0]-d[0],c[1]-d[1],c[2]-d[2])).normalize();
    if(n.z*s<0&&!sp.owl)n.negate();if(sp.owl&&n.x<0)n.negate();const r=sp.er,o=sp.owl?-.72:-.4,e=[q[0]+n.x*r*o,q[1]+n.y*r*o,q[2]+n.z*r*o],dark=sp.iris==='#1a100a';
    G.ball(...e,[n.x,n.y,n.z],r,k=>k<(dark?.1:sp.owl?.2:.17)?blk:k<.36?iris:blk,1,18,22);
    const hl=n.clone().multiplyScalar(r*.74).add(new THREE.Vector3(r*.22,r*.5,0));G.ball(e[0]+hl.x,e[1]+hl.y,e[2]+hl.z,[0,1,0],r*.17,()=>wh,1,8,6)}
  // bill
  const b=F&&sp.billF||sp.bill,bc=lin(F&&sp.id==='mallard'?'#c9762c':b.c),bt=b.tip?lin(b.tip):null,bd=b.band?lin(b.band):null,ce=b.cere?lin(b.cere):null,x0=Hc[0]+rh*(sp.owl?.84:.86),y0=Hc[1]-rh*(sp.owl?.16:.12),n=12;
  const col=(k,c)=>{let q=bc;if(ce&&k<.3)q=ce;if(bt&&k>(b.duck?.78:.72))q=bt;if(bd&&k>.62&&k<=.78)q=bd;if(b.nail&&k>.93)q=lin(b.nail);const m=c<-.2?.72:1;return new THREE.Color(q.r*m,q.g*m,q.b*m)};
  const mand=(up,z=0)=>{const P=[];for(let i=0;i<=n;i++){const k=i/n;let h,w,y;if(b.duck){h=b.h*(1-.72*sm(0,.8,k))*(k>.96?.5:1);w=b.w*(.8+.35*sm(.4,.85,k))*(k>.9?Math.sqrt(Math.max(.03,1-((k-.9)/.1)**2)):1);y=-b.h*.55*sm(0,.7,k)+(up?0:-h*.35)}else{const e=b.hook?1-k**2.4:b.h>.045?1-k**1.5:1-k**1.15;h=b.h*e*.62+.0016;w=b.w*e*.7+.0014;y=(up?b.h*.18:-b.h*.3)-(b.curve||0)*k*k*(b.cross&&!up?-1.1:1)+(b.up||0)*k-(b.hook&&up?b.hook*k**4:0);if(!up){h*=.62;w*=.92}}
      let kk=k*(up?1:b.cross?.98:b.hook?.72:.95);P.push([x0+b.len*kk-(sp.owl?b.len*.35*k*k:0),y0+y-(sp.owl?k*b.len*.7:0),z*k**3,h,w])}G.tube(P,col,14,1)};
  mand(1,b.cross?.012:0);mand(0,b.cross?-.012:0);
  if(!sp.owl&&!b.duck){const dk=lin('#0a0a0c');for(const s of[1,-1])G.ball(x0+b.len*.24,y0+b.h*.38,s*b.w*.5,[0,0,s],b.h*.1,()=>dk,1,6,5)}
  if(sp.tufts)for(const s of[1,-1])for(let i=0;i<11;i++){const j=i%4-1.5,w=Math.floor(i/4),q=surf(s*(.2+j*.022)*Math.PI,.115+w*.02),L=1-Math.abs(j)*.16-w*.17;G.tube([[q[0],q[1]-.025,q[2],.02,.022],[q[0]-.012,q[1]+.045*L,q[2]+s*(.018+j*.005),.017,.02],[q[0]-.03,q[1]+.1*L,q[2]+s*(.04+j*.006),.01,.012],[q[0]-.05,q[1]+.145*L,q[2]+s*(.056+j*.007),.001,.001]],(k=>c=>c<.35?lin('#8d6a49'):lin(k%3?'#4b3526':'#2c2018'))(i),8,1)}
  // tail
  const e=R.key(1),ta=(fly?4:pose==='cling'?sp.phi+9:sp.phi*(sp.owl?1:.92)-(sp.swim?14:0))*Math.PI/180,tx=-Math.cos(ta),ty=-Math.sin(ta),fan=fly?2.1:1,tw=sp.tw*fan,TN=6,TM=60;
  const tl=k=>{const f=k*6-Math.floor(k*6-1e-6),rnd=1-.045*(Math.abs(f-.5)*2)**2.5;return sp.tl*rnd*(sp.ts==='wedge'?1-.42*k**1.4:sp.ts==='round'?1-.14*k*k:sp.ts==='notch'?.9+.1*sm(0,.8,k):1-.03*k)};
  G.grid(TM,TN,(g,k)=>{const s=g*2-1,L=tl(Math.abs(s))*k+.05*(k-1)*1,wd=tw*(fly?.35+.65*k:.55+.45*k)*s,ar=-(s*s)*tw*.35;G.v(e[0]+tx*L-ty*ar*-1,e[1]+ty*L+ar*Math.abs(tx)+rb*.04,wd,.503+.494*k,.6575+.324*g)});
  const nz=dy*-1,nx=dx; // axis normal (dorsal) = (-dy,dx)
  if(!fly){ // folded wings
    const te=1+sp.wext,ks=hb*2.6,rm=rb*.3;
    for(const s of[1,-1])G.grid(30,18,(u,w)=>{const t=lerp(.45,te,u),q=R.key(Math.min(t,1)),ex=Math.max(0,t-1)*ks,cx=q[0]-dx*ex,cy=q[1]-dy*ex,edge=Math.min(w*6,(1-w)*5,u*7,1),a0=lerp(.2,.05,sm(0,.45,u))+sm(.6,1,u)*.17,a1=.44+.2*sm(0,.28,u)-.3*sm(.45,1,u)*(sp.swim?1.25:1),th=lerp(a0,a1,w)*Math.PI*s*(sp.swim?.92:1);
        const rr=Math.max(q[2],rm*(1-.5*sm(.8,1,u)))*(.97+.085*Math.sqrt(edge))+.004,rz=Math.max(q[3],rm*(1-.5*sm(.8,1,u)))*(.97+.085*Math.sqrt(edge))+.004,c=Math.cos(th),sn=Math.sin(th);G.v(cx-dy*c*rr,cy+dx*c*rr,sn*rz,.503+.494*u,.001+.326*w)},s<0);
    if(!sp.swim){const lc=lin(sp.legc),cl=lin('#121214'),fc=lin(sp.feathered?sp.legc:'#777'),tr=sp.cm>40?.017:.0125,tl2=sp.cm>40?.085:.07;
      for(const s of[1,-1]){const z=s*rb*.42;
        if(pose==='cling'){const hx=rb*.55,fx=rb+.075,fy=.05+s*.035;G.tube([[hx,-.03,z,.035,.035],[lerp(hx,fx,.6),fy-.05,z*1.2,.014,.014],[fx,fy,z*1.3,.011,.011]],lc,7);
          for(let i=0;i<(sp.toes||4);i++){const an=[.9,2,-.7,-2.2][i],a=Math.cos(an)*0+Math.sin(an)*.065,c=Math.cos(an)*.05*s;G.tube([[fx,fy,z*1.3,.009,.009],[fx+.008,fy+a*.6,z*1.3+c*.7,.008,.008],[fx+.006,fy+a,z*1.3+c,.006,.006]],lc,6);G.tube([[fx+.006,fy+a,z*1.3+c,.006,.006],[fx+.022,fy+a*1.25,z*1.3+c*1.15,.001,.001]],cl,5)}}
        else{const fy=-rb*.92-sp.leg,fx=.02+(1-dx)*.05,hy=-rb*.62;G.tube([[fx-.06*dx,hy,z,.055,.05],[fx-.045,hy-(sp.leg+rb*.3)*.4,z,.026,.026]],lin(sp.feathered||sp.claw?(sp.id==='eagle'?'#3d2a1d':'#d9cdb8'):(sp.id==='crow'||sp.id==='raven'||sp.id==='magpie')?'#141419':'#a29a8e'),9);G.tube([[fx-.045,hy-(sp.leg+rb*.3)*.35,z,tr,tr],[fx,fy+.012,z,tr*.9,tr*.9]],lc,8);
          for(let i=0;i<4;i++){const an=[0,.55,-.55,Math.PI][i],L=tl2*(i===3?.7:1),c=Math.cos(an),d=Math.sin(an);G.tube([[fx,fy+.012,z,tr*.9,tr*.9],[fx+c*L*.6,fy+.013,z+d*L*.6,tr*.8,tr*.8],[fx+c*L,fy+.004,z+d*L,tr*.6,tr*.6]],lc,6);G.tube([[fx+c*L,fy+.004,z+d*L,tr*.6,tr*.6],[fx+c*L*(sp.claw?1.4:1.22),fy-.014,z+d*L*(sp.claw?1.4:1.22),.001,.001]],cl,5)}}}}
  }else{ // open wings
    const X0=hb*.62,Y0=rb*.5+dy*hb*.4,Z0=rb*.55,Ws=sp.ws,Wc=sp.wc,ty=sp.wt,lead=s=>X0+Wc*.3*Math.sin(Math.min(1,s/.85)*Math.PI*.85)-(ty==='point'?Wc*1.05*s**2.2:Wc*.35*s**3),
      ch=s=>ty==='point'?Wc*(1.05-.93*s**1.7):ty==='finger'?Wc*(1+.1*Math.sin(s*5)-.05*s):Wc*1.05*Math.sqrt(Math.max(.012,1-((Math.max(s,.3)-.3)/.71)**2.4)),lim=ty==='finger'?.7:1;
    for(const s of[1,-1]){G.grid(76,8,(g,c)=>{const q=g*lim,f=q*19-Math.floor(q*19),sc=1-.05*(Math.abs(f-.5)*2)**2*(c>.6?1:0),z=q*Ws;G.v(lead(q)-c*ch(q)*sc,Y0+.05*Math.sin(c*2.6)*Wc-.02*c,s*(Z0+z),.503+.494*c,.329+.326*q,null,0,s*Math.max(.001,q))},s>0);
      if(ty==='finger')for(let i=0;i<7;i++){const k=i/6,an=lerp(-.05,1.25,k),L=Wc*lerp(.82,.92,Math.sin(k*3)),bx=lead(.68)-ch(.68)*k*.62,bz=Ws*lerp(.69,.66,k);G.grid(8,2,(u,w)=>{const wd=(w-.5)*Wc*.13*(1-.35*u)*(u>.85?Math.sqrt(Math.max(0,1-((u-.85)/.15)**2)):1),dz=Math.cos(an),dxx=-Math.sin(an),z=bz+dz*L*u+dxx*-wd,x=bx+dxx*L*u+dz*wd-u*u*.03;G.v(x,Y0+.02+.05*u*u+w*.006,s*(Z0+z),.503+.494*(.46+.54*u),.329+.326*((13+i+.05+w*.9)/19.2),null,0,s*z/Ws)},s<0)}}
  }
  const len=2*hb+rh*1.4+sp.nl*.9+sp.tl*.85+sp.bill.len,scale=(.06+.0142*sp.cm)/len;
  // origin at the feet / waterline / trunk contact
  let ox=0,oy=0;if(!fly){if(pose==='cling')ox=-(rb+.085);else if(sp.swim)oy=rb*.38;else oy=rb*.92+sp.leg}
  for(let i=0;i<G.p.length;i+=3){G.p[i]+=ox;G.p[i+1]+=oy}
  const g=G.done(scale);g.userData={scale,pivot:new THREE.Vector3((lerp(Hc[0],dx*hb*.78,.6)+ox)*scale,(lerp(Hc[1],dy*hb*.78,.6)+oy)*scale,0),eye:new THREE.Vector3((Hc[0]+ox)*scale,(Hc[1]+oy)*scale,0),mid:new THREE.Vector3(ox*scale,oy*scale,0),shoulder:new THREE.Vector2((rb*.5+dy*hb*.4)*scale,rb*.55*scale),size:len*scale};return g}

function birdMaterial(tex){const m=new THREE.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.78,metalness:0,side:THREE.DoubleSide,envMapIntensity:.55});
  const U=m.userData.u={uHead:{value:new THREE.Vector2()},uPivot:{value:new THREE.Vector3()},uFlap:{value:0},uSh:{value:new THREE.Vector2()},uRim:{value:new THREE.Color(.5,.35,.4)}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='attribute float aHead,aWing;uniform vec2 uHead,uSh;uniform vec3 uPivot;uniform float uFlap;\nvec3 rY(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}vec3 rZ(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}vec3 rX(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n float hA=uHead.x*aHead,hB=uHead.y*aHead,wA=-sign(aWing)*uFlap*(.55+.75*abs(aWing));if(aHead>0.)objectNormal=rY(rZ(objectNormal,hB),hA);if(aWing!=0.)objectNormal=rX(objectNormal,wA);')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n if(aHead>0.)transformed=rY(rZ(transformed-uPivot,hB),hA)+uPivot;if(aWing!=0.){vec3 sh=vec3(0.,uSh.x,sign(aWing)*uSh.y);transformed=rX(transformed-sh,wA)+sh;}');
    s.fragmentShader='uniform vec3 uRim;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      float ir=clamp((1.-diffuseColor.a)*1.275,0.,1.);diffuseColor.a=1.;float fr=1.-abs(dot(normalize(vViewPosition),normal));
      vec3 irc=.55+.55*cos(6.2831*(fr*1.05+normal.y*.28+vec3(.02,.36,.66)));irc=mix(vec3(.16,.26,.85),irc,smoothstep(.007,.022,dot(diffuseColor.rgb,vec3(.33))));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.75+irc*(.05+dot(diffuseColor.rgb,vec3(.5))),ir*.62);roughnessFactor=mix(roughnessFactor,.36,ir);`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=uRim*pow(fr,3.)*.22*(.25+smoothstep(0.,.12,dot(diffuseColor.rgb,vec3(.33))));')};
  m.customProgramCacheKey=()=>'bird';return m}
const BANK={};
function birdAssets(id,F){const k=id+(F?'F':'');if(BANK[k])return BANK[k];const sp=SP[id];const pose=sp.mode==='cling'?'cling':'perch';return BANK[k]={tex:paintTexture(sp,F),perch:buildBird(sp,pose,F),fly:buildBird(sp,'fly',F)}}
class BirdMesh extends THREE.Mesh{constructor(id,F){const A=birdAssets(id,F);super(A.perch,birdMaterial(A.tex));this.A=A;this.sid=id;this.pose('perch');this.castShadow=true}
  pose(p){this.geometry=this.A[p];this.poseName=p;const u=this.material.userData.u,d=this.geometry.userData;u.uPivot.value.copy(d.pivot);u.uSh.value.copy(d.shoulder);if(p==='perch')u.uFlap.value=0;else u.uHead.value.set(0,0)}}
const IDS=Object.keys(SP);
