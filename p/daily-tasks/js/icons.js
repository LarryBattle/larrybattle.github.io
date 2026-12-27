// Every drawing in the app. Pure functions that return SVG text, no state.
//   icon(name)       -> a 64x64 picture. Add one by adding a line to ICONS.
//   kidFig(look)     -> the child. look = { pj, neat, mucky, asleep, sleepy, bag }
// Tiny drawing helpers: p=path c=circle rr=rounded rect ln=line. Capitals are colours.
const k='#16264d',p=(d,f,s='')=>`<path d="${d}" fill="${f}" ${s}/>`,c=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,rr=(x,y,w,h,r,f,s='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${s}/>`,ln=(d,w=4,s=k)=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const W='#fff',R='#f0533f',Y='#ffc21a',B='#3f8cf0',G='#5dbb63',V='#9b6be0',L='#d8e6ff';
export const ICONS={
sun:c(32,32,15,Y)+ln('M32 5v7M32 52v7M5 32h7M52 32h7M13 13l5 5M46 46l5 5M51 13l-5 5M18 46l-5 5',5,Y),
med:rr(19,6,26,11,3,W,`stroke="${k}" stroke-width="3"`)+rr(15,17,34,41,7,'#ff9d3c')+rr(15,28,34,20,0,W)+ln('M32 32v12M26 38h12',5,R),
brush:`<g transform="rotate(-38 32 32)">`+rr(2,29,60,8,4,B)+rr(42,17,18,13,2,W,`stroke="${B}" stroke-width="2"`)+rr(42,12,18,6,3,'#6fe0c5')+`</g>`,
comb:`<g transform="rotate(-40 32 32)">`+rr(2,28,30,9,4,V)+rr(27,18,34,28,13,V)+rr(32,23,24,18,8,'#e6d6ff')+ln('M37 28v8M44 27v10M51 28v8',2.5)+`</g>`,
tube:p('M18 8h28l-5 38H23Z',Y)+rr(23,46,18,11,3,R)+c(32,26,8,W)+c(32,26,4.5,'#ff9d3c'),
shirt:p('M22 8L4 19l7 13 6-3v28h30V29l6 3 7-13L42 8c-3 7-17 7-20 0Z',R)+ln('M25 34h14M25 42h14',4,W),
basket:p('M14 22c0-12 14-14 18-6 6-8 20-2 17 6Z',B)+p('M8 22h48l-6 35H14Z','#e6a95c')+ln('M12 33h40M14 44h36M25 24v32M39 24v32',2.5,'#a86b28'),
spray:rr(17,27,28,31,7,'#54c3e8')+rr(25,14,11,14,2,W,`stroke="${k}" stroke-width="2"`)+p('M20 5h22v10H20l-4 8h-6l5-10Z',R)+ln('M50 5l8-2M50 10h9M50 15l8 3',3,'#54c3e8'),
cal:rr(7,11,50,46,6,W,`stroke="${k}" stroke-width="3"`)+p('M7 17q0-6 6-6h38q6 0 6 6v8H7Z',R)+ln('M20 6v9M44 6v9')+c(20,36,3,L)+c(32,36,3,L)+c(44,36,3,L)+c(20,48,3,L)+c(33,47,7,Y),
door:rr(13,5,38,54,3,'#b5703a')+rr(20,12,24,17,2,'#d8925a')+rr(20,34,24,18,2,'#d8925a')+c(44,32,3.5,Y),
bag:ln('M24 14c0-11 16-11 16 0',5)+rr(11,13,42,46,14,R)+rr(17,35,30,18,6,'#ff8c6e')+ln('M17 41h30',3,W)+rr(29,39,6,8,2,Y),
book:p('M4 13q14-7 28 1 14-8 28-1v42q-14-6-28 1-14-7-28-1Z',B)+p('M9 14q12-4 21 2v35q-10-5-21-2ZM55 14q-12-4-21 2v35q10-5 21-2Z',W)+ln('M14 24h10M14 32h10M40 24h10M40 32h10',3,L),
abc:rr(3,28,28,28,5,R)+rr(33,28,28,28,5,B)+rr(18,3,28,26,5,Y)+`<g fill="#fff" font-family="Arial,sans-serif" font-weight="800" font-size="20" text-anchor="middle"><text x="32" y="23" fill="${k}">A</text><text x="17" y="49">B</text><text x="47" y="49">C</text></g>`,
math:rr(5,5,54,54,9,V)+ln('M13 20h14M20 13v14M38 20h14M14 38l12 12M26 38L14 50M38 41h14M38 49h14',5,W),
pencil:`<g transform="rotate(45 32 32)">`+rr(24,2,16,10,3,'#ff8fa6')+rr(24,11,16,34,0,Y)+p('M24 45h16l-8 16Z','#ffe3b8')+p('M29 55h6l-3 6Z',k)+`</g>`,
paper:rr(11,4,42,56,5,W,`stroke="${k}" stroke-width="3"`)+ln('M19 16h26M19 26h26',3,L)+ln('M20 42l8 8 16-17',6,G),
lamp:ln('M20 54L30 32 24 16',5)+p('M18 4l24 10-12 17q-16-4-12-27Z',Y)+rr(8,52,28,7,3,B)+rr(42,44,14,15,3,R)+ln('M46 44l-1-12M52 44l3-10',3.5,G),
plate:c(32,32,26,W)+`<circle cx="32" cy="32" r="26" fill="none" stroke="${B}" stroke-width="4"/>`+c(32,32,15,L),
vac:ln('M50 5L40 36',5)+p('M24 34h22l4 18H14q0-14 10-18Z',G)+rr(5,51,38,8,4,k)+c(48,53,7,k)+c(48,53,3,W),
alarm:c(15,14,9,R)+c(49,14,9,R)+ln('M17 50l-6 9M47 50l6 9',5)+c(32,34,23,R)+c(32,34,17,W)+ln('M32 23v11l8 5'),
bath:c(20,20,7,L)+c(33,15,9,L)+c(45,21,7,L)+p('M4 28h56q0 24-16 25H20Q4 52 4 28Z',B)+ln('M18 54v5M46 54v5',5)+ln('M4 28h56',5,W),
pj:p('M22 8L6 18l5 12 6-3v30h30V27l6 3 5-12L42 8 32 20Z',V)+`<g fill="${Y}">${[[25,30],[39,30],[32,39],[25,49],[39,49]].map(a=>c(a[0],a[1],3,Y)).join('')}</g>`,
hand:p('M16 34V17a4 4 0 0 1 8 0v-6a4 4 0 0 1 8 0v0a4 4 0 0 1 8 0v7a4 4 0 0 1 8 0v24q0 18-17 18-12 0-17-12L7 38q2-7 9-4Z','#e9a878')+ln('M20 16v2M28 10v2M36 10v2M44 17v2',4,'#ffe6d8')+c(54,46,5,L)+c(49,56,4,L),
moon:p('M42 5A28 28 0 1 0 59 42 24 24 0 0 1 42 5Z',Y)+c(52,16,3,Y)+c(58,27,2,Y),
cup:ln('M22 6q-4 5 0 9M33 6q-4 5 0 9',3,'#a9adc0')+ln('M44 27h7q8 0 8 8t-8 8h-7',5,R)+p('M8 21h38v24q0 13-13 13H21Q8 58 8 45Z',R),
ball:c(32,32,26,W)+ln('M32 6v52M6 32h52M13 14q19 18 0 36M51 14q-19 18 0 36',3.5,R)+`<circle cx="32" cy="32" r="26" fill="none" stroke="${k}" stroke-width="3"/>`,
paw:`<g fill="#b5703a"><ellipse cx="32" cy="43" rx="16" ry="14"/><ellipse cx="12" cy="29" rx="6" ry="9"/><ellipse cx="25" cy="16" rx="6" ry="9"/><ellipse cx="40" cy="16" rx="6" ry="9"/><ellipse cx="53" cy="29" rx="6" ry="9"/></g>`,
note:c(17,49,9,V)+c(48,43,9,V)+ln('M26 49V14L57 8v35',5,V)+ln('M26 23l31-6',5,V),
apple:p('M32 20c-7-7-24-4-24 14 0 14 9 25 17 25 3 0 5-2 7-2s4 2 7 2c8 0 17-11 17-25 0-18-17-21-24-14Z',R)+ln('M32 19q0-8 5-13',4)+p('M36 13q4-10 15-9-2 10-15 9Z',G),
water:p('M14 8h36l-5 50H19Z',L)+p('M16.500 26h31l-3 30h-25Z','#54c3e8'),
cart:p('M14 16h44l-6 26H20Z',B)+ln('M4 8h8l9 34h30',4)+c(24,53,5,k)+c(47,53,5,k),
phone:rr(16,3,32,58,7,k)+rr(20,10,24,40,2,'#54c3e8')+c(32,55,2.500,W),
shoe:p('M5 24q12 6 18-6l20 16q16 2 16 14H5Z',R)+rr(3,46,58,8,4,W,`stroke="${k}" stroke-width="2.500"`)+ln('M28 27l5-5M35 33l5-5',3,W),
bus:rr(4,14,56,34,7,'#ffb400')+rr(10,20,12,11,2,L)+rr(26,20,12,11,2,L)+rr(42,20,12,15,2,L)+ln('M4 38h56',3)+c(18,49,7,k)+c(46,49,7,k)+c(18,49,2.500,W)+c(46,49,2.500,W),
coin:c(32,32,26,Y)+`<circle cx="32" cy="32" r="19" fill="none" stroke="#c98a00" stroke-width="3"/>`+ln('M39 24q-7-6-13 0-4 7 6 8t7 8q-6 7-14 0M32 16v32',4,'#8a5c00'),
heart:p('M32 57C8 40 4 28 8 19c5-11 19-10 24 1 5-11 19-12 24-1 4 9 0 21-24 38Z',R)+ln('M17 20q-4 3-3 9',4,W),
baby:c(32,34,23,'#e9a878')+c(9,35,5,'#e9a878')+c(55,35,5,'#e9a878')+c(23,34,3,k)+c(41,34,3,k)+ln('M25 44q7 6 14 0',3)+ln('M32 11q-8-2-4-7 7-2 7 5',4,'#5a3a28')+c(17,42,3.500,'#ee8f78')+c(47,42,3.500,'#ee8f78'),
leaf:p('M16 38h32l-4 21H20Z','#c9713f')+ln('M32 38V18',4,'#3f8f45')+p('M32 26Q12 26 11 9 31 8 32 26Z',G)+p('M32 20Q34 4 53 4 53 21 32 20Z',G),
laptop:rr(10,10,44,32,4,k)+rr(14,14,36,24,1,'#54c3e8')+p('M3 46h58l-4 8H7Z','#a9b3c6')+ln('M22 22h14M22 29h20',3,W),
people:c(21,21,11,'#d9935f')+c(44,23,10,'#e9a878')+p('M3 56q0-22 18-22t18 22Z',B)+p('M36 56q1-20-4-19 5-3 12-3 17 0 17 22Z',R),
pan:rr(4,28,40,20,6,'#4a5375')+ln('M44 34h16',7)+p('M8 28q2-9 9-8 3-8 11-4 8 0 8 8 4 0 4 4Z',Y),
broom:ln('M46 5L32 34',5,'#b5703a')+p('M20 34l22 10-8 17Q14 56 8 48q10-3 12-14Z',Y)+ln('M20 34l22 10',5,R)+ln('M22 47l-5 6M30 50l-3 8',3,'#c98a00'),
chat:p('M8 8h48q4 0 4 4v28q0 4-4 4H32L18 58V44H8q-4 0-4-4V12q0-4 4-4Z',B)+c(20,26,4,W)+c(32,26,4,W)+c(44,26,4,W),
lock:ln('M20 30V20q0-12 12-12t12 12v10',6,'#8b95ab')+rr(11,28,42,31,6,Y)+c(32,41,5,k)+rr(30,42,4,10,1,k),
star:p('M32 4l8.5 18.5L61 25 46 39l4 20.500-18-10.500-18 10.500 4-20.500L3 25l20.500-2.500Z',Y)};
export const icon=n=>`<svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[n]||ICONS.star}</svg>`;
/* The child in the mirror. Each finished step changes how they look. */
export const kidFig=(o,small)=>{const skin='#d9935f',hair='#3a2230',top=o.pj?V:'#f0533f';return `<svg viewBox="${small?'50 14 140 190':'20 10 200 300'}" role="img" aria-label="${o.asleep?'A sleeping child':o.pj?'A child in pajamas':'A child in day clothes'}">`+
(o.bag?rr(66,168,108,92,26,'#2f6fd0'):'')+
(small?'':rr(88,250,26,62,10,o.pj?V:'#2d3f7a')+rr(126,250,26,62,10,o.pj?V:'#2d3f7a'))+
ln('M84 186Q62 210 60 244M156 186Q178 210 180 244',20,top)+c(59,250,11,skin)+c(181,250,11,skin)+
p('M82 176q38-20 76 0l6 92H76Z',top)+(o.pj?[[98,196],[122,206],[144,194],[102,230],[132,238]].map(a=>c(a[0],a[1],5,Y)).join(''):rr(76,206,88,14,0,W))+
(o.bag?ln('M96 172v62M144 172v62',9,'#2f6fd0'):'')+rr(108,150,24,28,8,'#c27f4e')+
(o.neat?c(120,38,21,hair)+rr(104,52,32,9,4,Y):p('M66 100Q46 84 58 62L44 50Q66 52 72 42L72 20Q88 38 98 34L112 14Q118 32 130 32L152 18Q150 38 162 44L188 42Q176 58 182 72L196 88Q182 92 174 104Z',hair))+
c(66,112,9,skin)+c(174,112,9,skin)+`<ellipse cx="120" cy="108" rx="54" ry="52" fill="${skin}"/>`+p('M66 104Q62 54 120 54T174 104Q160 82 128 80 96 104 66 104Z',hair)+
(o.asleep||o.sleepy?ln('M90 112q9 7 18 0M132 112q9 7 18 0',4.5):c(99,111,6.5,k)+c(141,111,6.5,k)+c(101,109,2,W)+c(143,109,2,W))+
c(86,128,8,'#ee8f78')+c(154,128,8,'#ee8f78')+(o.sleepy?`<ellipse cx="120" cy="136" rx="8" ry="9" fill="${k}"/>`:o.asleep?ln('M112 134q8 5 16 0',4):p('M104 130h32q-3 17-16 17t-16-17Z',W,`stroke="${k}" stroke-width="3" stroke-linejoin="round"`))+
(o.mucky?c(146,142,6,'#7a5230')+c(155,136,3.500,'#7a5230')+c(94,139,4,'#7a5230'):'')+`</svg>`};

