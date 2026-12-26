(()=>{// 虎通機身設計系統：色彩與紋樣。紋樣都來自標誌
// 方孔點陣（銅錢孔）、45 度斜紋（虎紋）、放射刻度（錢緣）、V 形條紋（虎背）
const C={night:'#17120F',ink:'#241917',line:'#3A2E28',bone:'#E9DFCC',slate:'#8FA6C4',deep:'#49658B',mute:'#A39482',ok:'#17673F',danger:'#B0164A'};
let uid=0;
const clip=(x,y,w,h,body,r=0)=>{const id='c'+(++uid);return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;};
const rect=(x,y,w,h,f,o=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" fill-opacity="${o}"/>`;
const tab=(x,y,w,h,r,f)=>`<path d="M${x} ${y+h}V${y+r}a${r} ${r} 0 0 1 ${r} ${-r}H${x+w-r}a${r} ${r} 0 0 1 ${r} ${r}V${y+h}Z" fill="${f}"/>`;
const disc=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const ring=(x,y,r,c,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const dia=(x,y,d,f)=>`<path d="M${x} ${y-d}l${d} ${d}l${-d} ${d}l${-d} ${-d}Z" fill="${f}"/>`;
const coin=(x,y,r,f,hole)=>disc(x,y,r,f)+dia(x,y,r*.56,hole);
const hatch=(x,y,w,h,c,gap=7,sw=2.4)=>{let d='';for(let i=-h;i<w+h;i+=gap)d+=`M${x+i} ${y+h}L${x+i+h} ${y}`;return clip(x,y,w,h,`<path d="${d}" stroke="${c}" stroke-width="${sw}" fill="none"/>`);};
const dots=(x,y,w,h,p,c,size=()=>1.6)=>{let s='';for(let j=0;j*p<=h;j++)for(let i=0;i*p<=w;i++){const a=x+i*p,b=y+j*p,d=size(a,b);if(d>.2)s+=dia(a,b,d,c);}return s;};
const ticks=(cx,cy,r1,r2,n,c,w=2,from=0,to=360,major=0,r3=r2)=>{let d='';for(let i=0;i<n;i++){const a=(from+(to-from)*i/n-90)*Math.PI/180,o=major&&i%major==0?r3:r2;d+=`M${(cx+r1*Math.cos(a)).toFixed(2)} ${(cy+r1*Math.sin(a)).toFixed(2)}L${(cx+o*Math.cos(a)).toFixed(2)} ${(cy+o*Math.sin(a)).toFixed(2)}`;}return `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;};
const chevrons=(x,y,w,n,gap,c,sw=6)=>{let d='';for(let i=0;i<n;i++){const t=y+i*gap;d+=`M${x} ${t+w/2}L${x+w/2} ${t}L${x+w} ${t+w/2}`;}return `<path d="${d}" stroke="${c}" stroke-width="${sw}" fill="none"/>`;};
const sector=(cx,cy,r,a0,a1,f)=>{const p=a=>[cx+r*Math.cos((a-90)*Math.PI/180),cy+r*Math.sin((a-90)*Math.PI/180)];const [x0,y0]=p(a0),[x1,y1]=p(a1);return `<path d="M${cx} ${cy}L${x0} ${y0}A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1} ${y1}Z" fill="${f}"/>`;};
const text=(x,y,s,size,f,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${f}" text-anchor="${anchor}">${s}</text>`;

const G={"person":"<path d=\"M7.5 6.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M3 23V19a6 6 0 0 1 6 -6H15a6 6 0 0 1 6 6V23Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","people":"<path d=\"M4.8 7a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M1 23V18.5a5.5 5.5 0 0 1 5.5 -5.5H11.5a5.5 5.5 0 0 1 5.5 5.5V23Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M15.5 8.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M19 14h.5a4 4 0 0 1 4 4V23H19Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","addUser":"<path d=\"M4.8 7a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M1 23V18.5a5.5 5.5 0 0 1 5.5 -5.5H11.5a5.5 5.5 0 0 1 5.5 5.5V23Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M18 2h3v10h-3ZM14.5 5.5h10v3h-10Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","viewUser":"<path d=\"M2 8V2H8M16 2H22V8M22 16V22H16M8 22H2V16\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M8.8 9a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M6.5 19.5V17a3.5 3.5 0 0 1 3.5 -3.5H14a3.5 3.5 0 0 1 3.5 3.5V19.5Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","visitor":"<path d=\"M7.5 6.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M3 23V19a6 6 0 0 1 6 -6H15a6 6 0 0 1 6 6V23ZM12 15.4L14.6 18L12 20.6L9.4 18Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","calDay":"<path d=\"M3 21.5V7a3 3 0 0 1 3-3H18a3 3 0 0 1 3 3V21.5Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M6.5 1h3v5h-3ZM14.5 1h3v5h-3Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M3 8.5h18v2.5h-18Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M7 14h4v4h-4Z\" fill=\"$C\" fill-rule=\"evenodd\"/>","calWeek":"<path d=\"M3 21.5V7a3 3 0 0 1 3-3H18a3 3 0 0 1 3 3V21.5Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M6.5 1h3v5h-3ZM14.5 1h3v5h-3Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M3 8.5h18v2.5h-18Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M6 14h3v4h-3ZM10.5 14h3v4h-3ZM15 14h3v4h-3Z\" fill=\"$C\" fill-rule=\"evenodd\"/>","attend":"<path d=\"M3 21.5V7a3 3 0 0 1 3-3H18a3 3 0 0 1 3 3V21.5Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M6.5 1h3v5h-3ZM14.5 1h3v5h-3Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M3 8.5h18v2.5h-18Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M7 15.5L10.5 19L17 12.5\" fill=\"none\" stroke=\"$C\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","chart":"<path d=\"M2 14h5.5v9h-5.5ZM9.25 9h5.5v14h-5.5ZM16.5 3h5.5v20h-5.5Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","gear":"<rect x=\"10\" y=\"1\" width=\"4\" height=\"5\" fill=\"$B\" transform=\"rotate(0 12 12)\"/><rect x=\"10\" y=\"1\" width=\"4\" height=\"5\" fill=\"$B\" transform=\"rotate(45 12 12)\"/><rect x=\"10\" y=\"1\" width=\"4\" height=\"5\" fill=\"$B\" transform=\"rotate(90 12 12)\"/><rect x=\"10\" y=\"1\" width=\"4\" height=\"5\" fill=\"$B\" transform=\"rotate(135 12 12)\"/><rect x=\"10\" y=\"1\" width=\"4\" height=\"5\" fill=\"$B\" transform=\"rotate(180 12 12)\"/><rect x=\"10\" y=\"1\" width=\"4\" height=\"5\" fill=\"$B\" transform=\"rotate(225 12 12)\"/><rect x=\"10\" y=\"1\" width=\"4\" height=\"5\" fill=\"$B\" transform=\"rotate(270 12 12)\"/><rect x=\"10\" y=\"1\" width=\"4\" height=\"5\" fill=\"$B\" transform=\"rotate(315 12 12)\"/><path d=\"M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM12 8.4L15.6 12L12 15.6L8.4 12Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","door":"<path d=\"M4 23V5a4 4 0 0 1 4 -4H16a4 4 0 0 1 4 4V23ZM12.4 13a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","doorOpen":"<path d=\"M6 23V4a2 2 0 0 1 2-2H18a2 2 0 0 1 2 2V23\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M6 2L14 6V23H6Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","data":"<path d=\"M3 8V5a3 3 0 0 1 3 -3H18a3 3 0 0 1 3 3V8ZM3 10h18v5.5h-18ZM3 17.5h18v5.5h-18Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M17 11.5L18.5 13L17 14.5L15.5 13ZM17 18.5L18.5 20L17 21.5L15.5 20Z\" fill=\"$C\" fill-rule=\"evenodd\"/>","radio":"<path d=\"M7.4 12a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0ZM12 9.424L14.576 12L12 14.576L9.424 12Z\" fill=\"$C\" fill-rule=\"evenodd\"/><path d=\"M6.5 5a10 10 0 0 0 0 14\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M17.5 5a10 10 0 0 1 0 14\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","glass":"<path d=\"M16 16L23 23\" fill=\"none\" stroke=\"$B\" stroke-width=\"4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2.5 10a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M10 6.8L13.2 10L10 13.2L6.8 10Z\" fill=\"$C\" fill-rule=\"evenodd\"/>","bell":"<path d=\"M5 18V10a7 7 0 0 1 7 -7H12a7 7 0 0 1 7 7V18Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M1.5 18h21v3h-21ZM10.5 0.5h3v3h-3Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M10.1 22a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0Z\" fill=\"$C\" fill-rule=\"evenodd\"/>","palm":"<path d=\"M4 23V14a2 2 0 0 1 2 -2H17a2 2 0 0 1 2 2V23Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M4 13V5.7a1.7 1.7 0 0 1 1.7 -1.7H5.7a1.7 1.7 0 0 1 1.7 1.7V13ZM8.2 13V2.7a1.7 1.7 0 0 1 1.7 -1.7H9.9a1.7 1.7 0 0 1 1.7 1.7V13ZM12.4 13V3.7a1.7 1.7 0 0 1 1.7 -1.7H14.100000000000001a1.7 1.7 0 0 1 1.7 1.7V13ZM16.6 13V5.2a1.2 1.2 0 0 1 1.2 -1.2H17.8a1.2 1.2 0 0 1 1.2 1.2V13Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M18 14L21.5 10.5L23.5 12.5L18 18Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","finger":"<path d=\"M3.5 23V12a8.5 8.5 0 0 1 17 0v11\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M8 23V12a4 4 0 0 1 8 0v11\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M12 11V23\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","key":"<path d=\"M1 8a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM8 5L11 8L8 11L5 8Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M12.5 12.5L22 22\" fill=\"none\" stroke=\"$B\" stroke-width=\"3.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M16 16L19.5 12.5M19.5 19.5L22.5 16.5\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","card":"<path d=\"M1 21V7a3 3 0 0 1 3-3H20a3 3 0 0 1 3 3V21ZM1 9h22v3h-22Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","rfid":"<path d=\"M1 22V9a3 3 0 0 1 3-3H15V22ZM1 10.5h14v2.5h-14Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M17.5 8a8 8 0 0 1 0 11\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M21 5a13 13 0 0 1 0 17\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","face":"<path d=\"M2 8V2H8M16 2H22V8M22 16V22H16M8 22H2V16\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M8.2 9.5a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M5.5 20V18.5a4 4 0 0 1 4 -4H14.5a4 4 0 0 1 4 4V20Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","viu":"<path d=\"M2 17V5a2 2 0 0 1 2-2H20a2 2 0 0 1 2 2V17Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M7 20h10v2.6h-10Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M9.7 8.5a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M8 15V14a2.5 2.5 0 0 1 2.5 -2.5H13.5a2.5 2.5 0 0 1 2.5 2.5V15Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","monitor":"<path d=\"M2 17V5a2 2 0 0 1 2-2H20a2 2 0 0 1 2 2V17Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M7 20h10v2.6h-10Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","eye":"<path d=\"M1 12L7 6H17L23 12L17 18H7ZM8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M12 10.1L13.9 12L12 13.9L10.1 12Z\" fill=\"$C\" fill-rule=\"evenodd\"/>","eyeOff":"<path d=\"M1 12L7 6H17L23 12L17 18H7ZM8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M12 10.1L13.9 12L12 13.9L10.1 12Z\" fill=\"$C\" fill-rule=\"evenodd\"/><path d=\"M3 21L21 3\" fill=\"none\" stroke=\"$D\" stroke-width=\"2.8\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","wifi1":"<path d=\"M9.2 19.5a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M6.5 13.5a8 8 0 0 1 11 0\" fill=\"none\" stroke=\"$M\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2.5 9a14 14 0 0 1 19 0\" fill=\"none\" stroke=\"$M\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","wifi2":"<path d=\"M9.2 19.5a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M6.5 13.5a8 8 0 0 1 11 0\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2.5 9a14 14 0 0 1 19 0\" fill=\"none\" stroke=\"$M\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","wifi3":"<path d=\"M9.2 19.5a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M6.5 13.5a8 8 0 0 1 11 0\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2.5 9a14 14 0 0 1 19 0\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","wifi":"<path d=\"M9.2 19.5a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M6.5 13.5a8 8 0 0 1 11 0\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2.5 9a14 14 0 0 1 19 0\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","wifiOff":"<path d=\"M9.2 19.5a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M6.5 13.5a8 8 0 0 1 11 0\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2.5 9a14 14 0 0 1 19 0\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M3 22L21 2\" fill=\"none\" stroke=\"$D\" stroke-width=\"2.8\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","lock":"<path d=\"M7 12V7a5 5 0 0 1 10 0V12\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M3 23V13a2 2 0 0 1 2 -2H19a2 2 0 0 1 2 2V23ZM12 14L15 17L12 20L9 17Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","phone":"<path d=\"M2 5L6 1L11 6L7 10ZM14 17L18 13L23 18L19 22Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M4.5 7.5A14 14 0 0 0 16.5 19.5\" fill=\"none\" stroke=\"$B\" stroke-width=\"3.5\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","phone2":"<path d=\"M2 5L6 1L11 6L7 10ZM14 17L18 13L23 18L19 22Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M4.5 7.5A14 14 0 0 0 16.5 19.5\" fill=\"none\" stroke=\"$B\" stroke-width=\"3.5\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M14 2a8 8 0 0 1 8 8\" fill=\"none\" stroke=\"$C\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","down":"<path d=\"M12 2V15\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M6 9.5L12 15.5L18 9.5\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2.5 15V21.5H21.5V15\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","up":"<path d=\"M12 16V3\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M6 9L12 3L18 9\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2.5 15V21.5H21.5V15\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","list":"<path d=\"M3.5 2.5L6 5L3.5 7.5L1 5ZM3.5 9.5L6 12L3.5 14.5L1 12ZM3.5 16.5L6 19L3.5 21.5L1 19ZM8 3.5h14v3h-14ZM8 10.5h14v3h-14ZM8 17.5h14v3h-14Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","org":"<path d=\"M8 8V3a2 2 0 0 1 2 -2H14a2 2 0 0 1 2 2V8ZM1 16h7v7h-7ZM16 16h7v7h-7ZM10.5 8h3v4h-3ZM3 11h18v2.5h-18ZM3 13h2.5v3h-2.5ZM18.5 13h2.5v3h-2.5Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","globe":"<path d=\"M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M2 10.75h20v2.5h-20Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","net":"<path d=\"M7.5 5.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0ZM12 2.9799999999999995L14.52 5.5L12 8.02L9.48 5.5Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M0.5 18.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0ZM5 15.98L7.5200000000000005 18.5L5 21.02L2.4799999999999995 18.5Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M14.5 18.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0ZM19 15.98L21.52 18.5L19 21.02L16.48 18.5Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M10 9.5L7 14.5M14 9.5L17 14.5\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","g4":"<path d=\"M8.5 3L2 13H11M8.5 3V21\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M22 5H16a3 3 0 0 0-3 3V21H22V12H17.5\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","cloud":"<path d=\"M1 21V16.5a4.5 4.5 0 0 1 4.5 -4.5H18.5a4.5 4.5 0 0 1 4.5 4.5V21Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M4.5 10a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/>","sat":"<g transform=\"rotate(45 12 12)\"><path d=\"M9 7.5h6v9h-6ZM0.5 9.5h6.5v5h-6.5ZM17 9.5h6.5v5h-6.5Z\" fill=\"$B\" fill-rule=\"evenodd\"/></g><path d=\"M3 15a6 6 0 0 0 6 6\" fill=\"none\" stroke=\"$C\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","ring":"<path d=\"M6 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM12 8.64L15.36 12L12 15.36L8.64 12Z\" fill=\"$C\" fill-rule=\"evenodd\"/><path d=\"M4 6a12 12 0 0 0 0 12\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M20 6a12 12 0 0 1 0 12\" fill=\"none\" stroke=\"$B\" stroke-width=\"3\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","quest":"<path d=\"M4 22V6a2 2 0 0 1 2-2H18a2 2 0 0 1 2 2V22Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M8 1.5h8v4.5h-8Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M8 13.5L11 16.5L16 11\" fill=\"none\" stroke=\"$C\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","chat":"<path d=\"M2 18V6a3 3 0 0 1 3-3H19a3 3 0 0 1 3 3V18H10L5 23V18Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M12 7.5L15 10.5L12 13.5L9 10.5Z\" fill=\"$C2\" fill-rule=\"evenodd\"/>","scan":"<path d=\"M2 8V2H8M16 2H22V8M22 16V22H16M8 22H2V16\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M6 6h5v5h-5ZM13 6h5v5h-5ZM6 13h5v5h-5Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M15.5 12.9L18.1 15.5L15.5 18.1L12.9 15.5Z\" fill=\"$C\" fill-rule=\"evenodd\"/>","camera":"<path d=\"M1 22V10a3 3 0 0 1 3 -3H20a3 3 0 0 1 3 3V22ZM7 14a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M8 3.5h8v3.5h-8Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M12 11.6L14.4 14L12 16.4L9.6 14Z\" fill=\"$C\" fill-rule=\"evenodd\"/>","pencil":"<g transform=\"rotate(45 12 12)\"><path d=\"M9 0h6v17h-6ZM9 18.5h6L12 24Z\" fill=\"$B\" fill-rule=\"evenodd\"/></g>","gt":"<path d=\"M7 3L16 12L7 21\" fill=\"none\" stroke=\"$B\" stroke-width=\"4.2\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","check":"<path d=\"M3 12.5L9.5 19L21 7.5\" fill=\"none\" stroke=\"$B\" stroke-width=\"3.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","cross":"<path d=\"M5 5L19 19M19 5L5 19\" fill=\"none\" stroke=\"$B\" stroke-width=\"3.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","ethOk":"<path d=\"M2 16V5a2 2 0 0 1 2-2H20a2 2 0 0 1 2 2V16Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M7 19.5h10v2.6h-10Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M7.5 9.5L10.5 12.5L16.5 6.5\" fill=\"none\" stroke=\"$C\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>","ethOff":"<path d=\"M2 16V5a2 2 0 0 1 2-2H20a2 2 0 0 1 2 2V16Z\" fill=\"none\" stroke=\"$B\" stroke-width=\"2.6\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/><path d=\"M7 19.5h10v2.6h-10Z\" fill=\"$B\" fill-rule=\"evenodd\"/><path d=\"M8 6L16 13M16 6L8 13\" fill=\"none\" stroke=\"$D\" stroke-width=\"2.4\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\"/>"};
const SETUP={
 "Advance": [
  "管理者總數",
  "二維碼",
  "設備自檢",
  "補光燈",
  "曝光補償",
  "防閃爍",
  "鏡頭影像校正",
  "掌靜脈",
  "1:N匹配閾值",
  "活體閾值",
  "攜帶口罩",
  "口罩閾值",
  "禁止人臉",
  "設備驗證模式",
  "紅外線影像預覽",
  "二維碼密碼"
 ],
 "General": [
  "時間選項",
  "語言",
  "語音",
  "播報姓名",
  "識別間隔時間",
  "待機時間",
  "休眠模式",
  "臉部喚醒秒",
  "顯示頭像",
  "識別距離",
  "活體檢測",
  "多人識別",
  "RFID類型"
 ],
 "BellTime": [
  "響鈴時間",
  "響鈴次數",
  "響鈴輸出",
  "響鈴風格"
 ],
 "Elevator": [
  "電梯控制",
  "樓層數",
  "起始樓層",
  "G樓層",
  "打開所有樓層",
  "關閉所有樓層",
  "打開選定樓層",
  "關閉所選樓層",
  "維護卡"
 ],
 "Intercom": [
  "對講組網",
  "主機IP",
  "純音頻",
  "視訊清晰度",
  "對講音量",
  "麥克風音量",
  "設備位置",
  "廣播呼叫"
 ],
 "ServerIP": [
  "進行傳送",
  "使用網域",
  "網域",
  "伺服器IP地址",
  "伺服器埠號",
  "伺服器頻率",
  "伺服器授權"
 ],
 "AppNotify": [
  "APP消息推送",
  "匯入 Token",
  "刪除 Token",
  "Notify Type"
 ],
 "BioToCard": [
  "生物資料存入CPU卡",
  "CPU卡金鑰",
  "生物驗證關閉",
  "寫卡後刪除人員",
  "寫卡刪除生物資料"
 ],
 "MachineIP": [
  "機號",
  "IP地址",
  "子網路遮罩",
  "閘道",
  "埠號",
  "通訊密碼",
  "伺服器IP地址",
  "伺服器埠號",
  "進行傳送"
 ],
 "Webserver": [
  "隱藏IP"
 ],
 "AttendRule": [
  "重複確認時間",
  "考勤記錄警告",
  "驗證失敗提示",
  "自助查詢記錄",
  "默認班次",
  "週末",
  "週末加班",
  "Excel密碼",
  "重複確認不開門",
  "問卷調查",
  "保存照片"
 ],
 "TimeOption": [
  "時間",
  "時間格式",
  "網路時間(NTP)",
  "時區",
  "日期格式",
  "夏令時",
  "夏令時開始",
  "夏令時結束",
  "重啟時間1",
  "重啟時間2",
  "重啟時間3"
 ],
 "EnrollOption": [
  "卡免註冊",
  "管理卡登記",
  "身份證自動註冊",
  "免人證比對",
  "訪客身份證不開鎖",
  "人臉重複檢查",
  "編號格式",
  "刷卡註冊人臉"
 ],
 "Questionnaire": [
  "上傳問卷",
  "刪除問卷",
  "啟用問卷",
  "臨時問卷RFID",
  "狀態切換卡",
  "事件計畫",
  "事件計畫1",
  "事件計畫2",
  "事件計畫3",
  "事件計畫4",
  "事件計畫5",
  "事件計畫6",
  "事件計畫7",
  "事件計畫8"
 ],
 "Advance_WxWork": [
  "設備自檢",
  "1:N匹配閾值",
  "活體閾值",
  "紅外曝光補償",
  "鏡頭影像校正",
  "掌靜脈"
 ],
 "General_WxWork": [
  "語言",
  "語音",
  "重複確認時間",
  "開門延時",
  "識別間隔時間",
  "待機時間",
  "休眠模式",
  "顯示頭像",
  "Sensor極性",
  "臉部喚醒秒",
  "識別距離",
  "活體檢測"
 ],
 "RT": [
  "進行傳送",
  "伺服器",
  "伺服器埠號"
 ],
 "Eth": [
  "DHCP",
  "IP地址",
  "子網路遮罩",
  "閘道",
  "DNS Server IP",
  "MAC碼"
 ],
 "Log": [
  "考勤記錄警告",
  "重複確認時間",
  "保存照片"
 ],
 "Comm": [
  "機號",
  "埠號",
  "串列傳輸速率",
  "RS485功能"
 ],
 "Door": [
  "開門延時",
  "Sensor極性",
  "Sensor延時",
  "陌生人開鎖",
  "同時確認數",
  "反潛回",
  "韋根輸出",
  "韋根格式",
  "卡號顯示格式",
  "卡號反轉",
  "韋根輸出反轉",
  "輸入警報",
  "誤按警報",
  "通行次數",
  "時段內打卡次數",
  "進出拒絕不保存記錄",
  "常開時段外禁入",
  "脅迫警報",
  "外部韋根抓拍",
  "警報輸出"
 ],
 "GPRS": [
  "APN",
  "UISTR_GPS",
  "IP地址",
  "MAC碼",
  "型號",
  "UISTR_IMEI"
 ]
};
const GROUPS={
 '人員':['用戶登記','用戶瀏覽','部門管理','登記選項','下載用戶訊息','上傳用戶訊息','取消管理權限','清除無活動用戶','生物資料存入CPU卡'],
 '通行規則':['門禁功能','天時段','週時段','門常開時段','訪客進出時段','開鎖組合定義','電梯控制'],
 '考勤':['考勤規則','編輯班次','響鈴','記錄查看','報表'],
 '資料':['匯出新進出記錄','匯出全部進出記錄','下載所有快照'],
 '連線':['通訊設置','伺服器設定','有線網路','WIFI','4G 網路','APP消息推送','視訊對講','嵌入式網頁伺服器','虎通後台'],
 '系統':['一般設定','進階設定','待機影像','記錄容量','設備訊息','設備重啟'],
};
const RISK=['刪除所有快照','清空所有人員資訊','清空所有進出記錄','清空資料庫','設定初始化'];
const ICON={'用戶登記':'addUser','用戶瀏覽':'viewUser','部門管理':'org','登記選項':'list','下載用戶訊息':'down','上傳用戶訊息':'up','取消管理權限':'key','清除無活動用戶':'person','生物資料存入CPU卡':'card','門禁功能':'door','天時段':'calDay','週時段':'calWeek','門常開時段':'doorOpen','訪客進出時段':'visitor','開鎖組合定義':'lock','電梯控制':'data','考勤規則':'attend','編輯班次':'calDay','響鈴':'bell','記錄查看':'list','報表':'chart','匯出新進出記錄':'up','匯出全部進出記錄':'up','下載所有快照':'camera','通訊設置':'radio','伺服器設定':'data','有線網路':'monitor','WIFI':'wifi','4G 網路':'g4','APP消息推送':'chat','視訊對講':'phone','嵌入式網頁伺服器':'globe','虎通後台':'cloud','一般設定':'gear','進階設定':'gear','待機影像':'camera','記錄容量':'chart','設備訊息':'glass','設備重啟':'ring'};
const ATTEND=[['重複確認時間','0秒'],['匯出班次表',''],['匯入班次表',''],['考勤記錄警告','1000'],['保存照片',0],['陌生人抓拍',0],['驗證失敗提示',0],['自助查詢記錄',1]];
const SYSTEM=[['時間選項',''],['語言','繁體中文'],['語音','8'],['播報姓名',1],['多人識別',1],['識別間隔時間','3秒'],['待機時間','60秒'],['休眠模式','15分']];
const CAP=[['管理者登記',2,10],['用戶登記',2,10000],['人臉',2,10000],['卡',0,10000],['密碼',0,10000],['新進出記錄',25,500000],['全部記錄',25,500000],['保存照片',0,50000]];
const PEOPLE=[['王小明','研發部',1],['陳美玲','行政部',0]];
const WHY=[['班次','3 號 08:00–17:00',0],['通行時段','週一至週五',1],['有效期間','至 2026-12-31',0],['剩餘次數','不限',0],['驗證方式','人臉',0]];
const ADJUST=[['靠近一點','face'],['看向鏡頭','eye'],['光線太亮','ring'],['往左一點','gt',180]];
// 文字取自韌體 FrmTalkCall；kind：wait 等待、talk 通話、end 結束
const CALL=[['連線中','正在呼叫管理室','wait'],['等待對方接聽','請稍候','wait'],['通話中','00:12','talk'],['對方正在通話中','可以稍後再試，或按門鈴','end'],['對方拒絕接聽','可以按門鈴通知現場人員','end'],['呼叫無人接聽','可以按門鈴通知現場人員','end'],['對方已掛機','通話結束','end'],['目前無法連線','門鈴走本機或內網，仍可使用','end']];
// 後台功能開關：關掉的項目在機身隱藏，版面自動重排。實機由後台同步，斷線時沿用最後一次設定
const OFF=new Set();
const on=k=>!OFF.has(k);
const groupItems=k=>GROUPS[k].filter(on);
const groupVisible=k=>on(k)&&(groupItems(k).length>0||k=='資料');
// 補齊韌體有、但第一版分組遺漏的項目
GROUPS['系統']=['一般設定','進階設定','時間選項','問卷調查','待機影像','記錄容量','設備訊息','設備自檢','人臉測試','鏡頭影像校正','現場救援','設備重啟'];
GROUPS['連線'].splice(1,0,'本機網路');
Object.assign(ICON,{'時間選項':'calDay','問卷調查':'quest','設備自檢':'attend','人臉測試':'face','鏡頭影像校正':'camera','現場救援':'key','本機網路':'net'});
// 細項對應：韌體 View 函式的欄位順序。分節只整理閱讀，不刪項目
const PAGE={'登記選項':'EnrollOption','生物資料存入CPU卡':'BioToCard','門禁功能':'Door','電梯控制':'Elevator','考勤規則':'AttendRule','響鈴':'BellTime','通訊設置':'Comm','本機網路':'MachineIP','伺服器設定':'ServerIP','有線網路':'Eth','4G 網路':'GPRS','APP消息推送':'AppNotify','視訊對講':'Intercom','嵌入式網頁伺服器':'Webserver','一般設定':'General','進階設定':'Advance','時間選項':'TimeOption','問卷調查':'Questionnaire'};
const SECTION={'Door':{'開門延時':'開門','陌生人開鎖':'通行規則','韋根輸出':'韋根','輸入警報':'警報'},'General':{'時間選項':'基本','識別間隔時間':'辨識','RFID類型':'讀卡'},'Advance':{'管理者總數':'管理','補光燈':'影像','1:N匹配閾值':'比對'},'TimeOption':{'時間':'時間','夏令時':'夏令時','重啟時間1':'定時重啟'},'Elevator':{'電梯控制':'設定','打開所有樓層':'操作'}};
const TOGGLE=/播報姓名|多人識別|顯示頭像|活體檢測|攜帶口罩|禁止人臉|補光燈|防閃爍|純音頻|廣播呼叫|使用網域|進行傳送|DHCP|隱藏IP|卡號反轉|韋根輸出反轉|輸入警報|誤按警報|脅迫警報|警報輸出|反潛回|常開時段外禁入|進出拒絕不保存記錄|外部韋根抓拍|陌生人開鎖|保存照片|驗證失敗提示|自助查詢記錄|重複確認不開門|問卷調查|卡免註冊|身份證自動註冊|免人證比對|訪客身份證不開鎖|人臉重複檢查|刷卡註冊人臉|電梯控制|APP消息推送|生物驗證關閉|寫卡後刪除人員|寫卡刪除生物資料|啟用問卷|夏令時$|網路時間|對講組網|紅外線影像預覽/;
const ACTION=/打開所有樓層|關閉所有樓層|打開選定樓層|關閉所選樓層|匯入 Token|刪除 Token|上傳問卷|刪除問卷|設備自檢|鏡頭影像校正|管理卡登記/;
const SYSINFO=[['公司','虎通'],['型號','虎通門禁'],['序列號','示意'],['機號','1'],['IP地址','示意'],['MAC碼','示意'],['韌體版本','示意'],['出廠日期','示意']];
// 必要項目不開放遠端關閉：避免連不回後台，也確保現場救援永遠找得到
const PROTECT=new Set(['系統','現場救援','連線','本機網路','伺服器設定','有線網路','WIFI','虎通後台']);
// 選項文字取自韌體；本機沒有指紋，含指紋的模式依機器能力隱藏
const VERIFY=['任意','純人臉','純刷卡','純密碼','純掌靜脈','人臉+密碼','卡+人臉','人臉+卡/密碼','掌靜脈+臉部','卡+掌靜脈','掌靜脈+密碼'];
const OPTS={'個人驗證模式':VERIFY,'設備驗證模式':VERIFY,'權限':['用戶','管理員','超級用戶'],'識別距離':['近','中','遠'],'視訊清晰度':['LD:360P','SD:480P','HD:720P'],'週末':['雙休','週日休','週五休','週末半全','伊斯蘭教周末'],'編號格式':['9位數','18位數','30字符'],'卡號顯示格式':['十進制','十六進制'],'RFID類型':['ISO14443-A','CPU卡'],'響鈴輸出':['NO','NC']};
const TEXTF=/姓名|名稱|網域|Token|APN|設備位置|WIFI密碼|部門|用戶資料|Excel密碼/;
const DATEF=/^(開始|結束|生日|夏令時開始|夏令時結束|時間)$/;
// 通行失敗的原因與下一步，文字沿用韌體語意
const FAILS=[['查無此用戶','請洽管理員'],['不在通行時段','請洽管理員'],['用戶禁止','請洽管理員'],['設備禁用','請洽管理員'],['該用戶未註冊人臉','請改用卡片或密碼'],['照片太模糊，無法比對','請再試一次'],['容量不足','請洽管理員'],['資料庫損毀','請洽管理員']];

// 工具與通行畫面
const paint=(s,b,c=b)=>s.replaceAll('$C2',C.ink).replaceAll('$B',b).replaceAll('$C',c).replaceAll('$D','#FF6E91').replaceAll('$M',C.line);
const ico=(n,size,b,c)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paint(G[n]||G.list,b,c)}</svg>`;
const gt=(c='#A39482')=>`<svg class="gt" viewBox="0 0 8 12"><path d="M1 1l5 5-5 5" fill="none" stroke="${c}" stroke-width="2"/></svg>`;
const top=(t,back=true)=>`<div class="top">${back?`<button class="back" data-a="back" aria-label="返回"><svg width="12" height="18" viewBox="0 0 12 18"><path d="M10 1L2 9l8 8" fill="none" stroke="${C.bone}" stroke-width="3"/></svg></button>`:''}<h1>${t}</h1></div>`;
const svgFull=b=>`<svg width="272" height="480" viewBox="0 0 272 480" style="position:absolute;left:0;top:0">${b}</svg>`;
const finder=`<path d="M30 118V98H50M222 98H242V118M242 352V372H222M50 372H30V352" fill="none" stroke="${C.bone}" stroke-width="3"/>`;
const status=`<div style="position:absolute;left:12px;right:12px;top:10px;display:flex;justify-content:space-between;font-size:15px"><span>07:39</span><span style="display:flex;align-items:center;gap:5px;font-size:13px">${ico('wifiOff',16,C.bone,C.bone)}離線</span></div>`;
const rb=(g,a,label,c=C.bone)=>`<button class="rb" data-a="${a}" aria-label="${label}" style="display:flex;align-items:center;justify-content:center">${ico(g,24,c,c)}</button>`;
const pill=(t,a,g,cls='')=>{const dark=cls.includes('dark')||cls.includes('risk'),c=dark?C.bone:C.ink;return `<button class="pill ${cls}" data-a="${a}">${g?`<span style="display:flex">${ico(g,22,c,dark?c:C.deep)}</span>`:''}<span>${t}</span></button>`;};
const arrow=`<svg width="20" height="14" viewBox="0 0 20 14" style="position:relative"><path d="M0 7H17M11 1l6 6-6 6" fill="none" stroke="${C.ink}" stroke-width="2.6"/></svg>`;
const dual=(g,t,a,cls)=>`<button class="dual ${cls}" data-a="${a}">${ico(g,24,cls=='p'?C.ink:C.bone,cls=='p'?C.deep:C.slate)}<span>${t}</span></button>`;
const dock=()=>`<div class="dockbar act">${rb('gear','go:admin','設定')}${on('門鈴')?dual('bell','門鈴','go:ring','p'):''}${on('呼叫管理員')?dual('phone2','呼叫管理員','go:callpick',on('門鈴')?'o':'p'):''}</div>`;
const V={};
V.idle=()=>`<div class="s">${svgFull(ticks(136,216,110,120,120,C.line,1.6)+ticks(136,216,110,124,120,C.bone,2,0,126,10,130)+disc(136,216,96,C.ink))}<div style="position:absolute;left:0;right:0;top:158px;text-align:center"><div style="font-size:15px;color:${C.mute}">11 月 4 日 週三</div><div style="font-size:56px;font-weight:300;line-height:1.3">07:39</div></div><div style="position:absolute;left:0;right:0;bottom:40px;text-align:center;color:${C.mute};font-size:14px">靠近即可辨識</div></div>`;
V.cam=()=>`<div class="s"><div class="cam"></div>${svgFull(finder)}${status}${dock()}</div>`;
V.adjust=i=>{const [t,g,turn=0]=ADJUST[+i||0];return `<div class="s"><div class="cam"></div>${svgFull(finder)}${status}<button data-a="adjust" style="position:absolute;left:8px;right:8px;bottom:8px;background:${C.bone};color:${C.ink};border-radius:6px;padding:14px 16px;display:flex;align-items:center;gap:14px"><span style="display:flex;transform:rotate(${turn}deg)">${ico(g,34,C.ink,C.deep)}</span><span style="font-size:24px;font-weight:500">${t}</span></button></div>`;};
const result=(bg,mark,title,sub)=>`<div class="s" style="background:${bg}">${svgFull(ticks(136,186,98,108,72,C.bone,2,0,360,6,114)+disc(136,186,86,C.bone)+`<g transform="translate(76 126) scale(5)">${paint(G[mark],bg)}</g>`)}<div style="position:absolute;left:20px;right:20px;top:330px;text-align:center"><div style="font-size:30px;font-weight:500;line-height:1.3">${title}</div><div style="font-size:18px;margin-top:6px">${sub}</div></div></div>`;
V.ok=()=>result(C.ok,'check','王小明','已通過 07:39');
V.fail=i=>{const [a,b]=FAILS[i===''||i==null?1:+i];return `<button class="tapzone" style="bottom:0;z-index:2" data-a="nextfail" aria-label="切換失敗原因"></button>`+result(C.danger,'cross',a,b);};
const waves=(c)=>[60,88,116].map((r,i)=>ring(136,152,r,i?C.line:C.slate,2)).join('')+disc(136,152,42,C.bone)+`<g transform="translate(112 128) scale(2)">${paint(G[c],C.ink,C.deep)}</g>`;
V.ring=()=>`<div class="s">${svgFull(waves('bell'))}<div class="mid"><b>已按門鈴</b><span>請在門口稍候</span></div></div>`;
V.call=i=>{i=+i;const [t,d0,k]=CALL[i],bell=on('門鈴'),d=!bell&&d0.includes('門鈴')?'請稍後再試':d0,retry=i==7?(bell?pill('改按門鈴','go:ring','bell'):''):pill('再試一次','go:call:0');
 const foot=k=='end'?pill('返回','tocam','','dark')+retry:pill(k=='talk'?'掛斷':'取消呼叫','tocam','','dark');
 return `<div class="s"><button class="tapzone" data-a="callnext" aria-label="切換狀態">${svgFull(waves('phone2'))}<div class="mid"><b>${t}</b><span>${d}</span></div></button><div class="dockbar act">${foot}</div></div>`;};
V.admin=()=>`<div class="s"><div class="cam"></div>${svgFull(finder+ticks(136,235,118,124,72,C.slate,1.6,-40,40)+ticks(136,235,118,124,72,C.slate,1.6,140,220))}<button class="tapzone" data-a="go:home" aria-label="模擬辨識成功"></button><div style="position:absolute;left:0;right:0;top:16px;text-align:center;font-size:20px;pointer-events:none">管理者確認</div><div class="hintchip" style="pointer-events:none">請管理員看鏡頭</div><div class="dockbar act"><button class="rb" data-a="back" aria-label="返回"><svg width="12" height="18" viewBox="0 0 12 18"><path d="M10 1L2 9l8 8" fill="none" stroke="${C.bone}" stroke-width="3"/></svg></button>${pill('改用密碼','go:pin','key')}</div></div>`;
const keys=act=>`<div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-a="key">${n}</button>`).join('')}<button class="del" data-a="key">刪除</button><button data-a="key">0</button><button class="go" data-a="${act}">確定</button></div>`;
V.pin=()=>`<div class="s">${top('輸入密碼')}<div class="pins">${[1,1,1,0,0,0].map(x=>`<i class="${x?'on':''}"></i>`).join('')}</div>${keys('go:home')}</div>`;

// 管理畫面
const tileArt={
 '人員':(w,h)=>rect(0,0,w,h,C.slate)+dots(8,8,w-16,h-16,7,C.ink,x=>Math.max(0,2.8-x/70))+disc(196,30,19,C.ink)+tab(152,56,88,44,30,C.ink)+chevrons(14,10,34,3,14,C.ink,5),
 '通行規則':(w,h)=>rect(0,0,w,h,C.ink)+hatch(0,0,w,h,C.line,6,2)+tab(40,8,46,h-8,20,C.bone)+disc(73,42,5,C.deep),
 '考勤':(w,h)=>rect(0,0,w,h,C.ink)+ticks(62,36,24,28,48,C.bone,1.3,0,360,4,32)+sector(62,36,20,0,135,C.slate)+`<path d="M62 36V20M62 36L74 47" stroke="${C.bone}" stroke-width="3"/>`,
 '資料':(w,h)=>rect(0,0,w,h,C.bone)+rect(14,38,18,h-38,C.ink)+hatch(38,26,18,h-26,C.ink,5,1.7)+rect(62,12,18,h-12,C.deep)+rect(86,32,18,h-32,C.ink),
 '連線':(w,h)=>rect(0,0,w,h,C.deep)+[22,38,54,70,86].map(r=>ring(0,h,r,C.bone,6)).join('')+coin(100,20,11,C.bone,C.deep),
 '系統':(w,h)=>rect(0,0,w,h,C.ink)+dots(90,8,w-130,h-14,6,C.deep,x=>Math.max(.4,(x-90)/70))+coin(w-30,h/2,16,C.bone,C.ink),
};
const LAY={'人員':['w',116,'2 人'],'通行規則':['',100,''],'考勤':['',100,''],'資料':['',100,'25 筆'],'連線':['',100,'離線'],'系統':['w',58,'']};
const tile=k=>{const [c,h,st]=LAY[k],w=c?256:124,band=k=='系統'?0:27;return `<button class="tile ${c}" style="height:${h}px" data-a="go:g:${k}"><svg width="${w}" height="${h-band}" viewBox="0 0 ${w} ${h-band}">${clip(0,0,w,h-band,tileArt[k](w,h-band))}</svg><span class="lb">${k}</span>${st?`<span class="st">${st}</span>`:''}</button>`;};
V.home=()=>`<div class="s">${top('管理')}<div class="bento">${Object.keys(GROUPS).filter(groupVisible).map(tile).join('')}</div><div class="status" style="margin-top:auto"><span>本機運作中</span><span>07:39</span></div></div>`;
const itemRow=(t,a)=>`<button class="row" data-a="${a}"><span class="ic">${ico(ICON[t]||'list',18,C.slate,C.slate)}</span><span class="t">${t}${t=='虎通後台'?'<span class="d">尚未連線</span>':''}</span>${gt()}</button>`;
const route=t=>{const M={'用戶登記':'go:add:0','用戶瀏覽':'go:users','部門管理':'go:dept','下載用戶訊息':'go:usb:下載用戶訊息','上傳用戶訊息':'go:usb:上傳用戶訊息','取消管理權限':'go:danger:取消管理權限','清除無活動用戶':'go:danger:清除無活動用戶','天時段':'go:zones:天時段','週時段':'go:week:週時段','門常開時段':'go:week:門常開時段','訪客進出時段':'go:week:訪客進出時段','開鎖組合定義':'go:group','編輯班次':'go:shift','記錄查看':'go:logs','報表':'go:usb:考勤表輸出','匯出新進出記錄':'go:usb:匯出新進出記錄','匯出全部進出記錄':'go:usb:匯出全部進出記錄','下載所有快照':'go:usb:下載所有快照','WIFI':'go:wifi','虎通後台':'go:hub','待機影像':'go:video','記錄容量':'go:cap','設備訊息':'go:info','設備自檢':'go:selftest','人臉測試':'go:job:人臉測試','鏡頭影像校正':'go:job:鏡頭影像校正','現場救援':'go:rescue','設備重啟':'go:reboot'};return M[t]||(PAGE[t]?'go:set:'+t:'go:leaf:'+t);};
V.g=k=>`<div class="s">${top(k)}<div class="body">${groupItems(k).map(t=>itemRow(t,route(t))).join('')}${k=='資料'&&RISK.some(on)?`<div class="cap risk">危險區，無法復原</div>`+RISK.filter(on).map(t=>`<button class="row risk" data-a="go:danger:${t}"><span class="t">${t}</span>${gt('#FF6E91')}</button>`).join(''):''}</div></div>`;
V.users=()=>`<div class="s">${top('用戶瀏覽')}<div class="body"><div class="field"><label>搜尋姓名或編號</label><div></div></div>${PEOPLE.map(([n,d,ok],i)=>`<button class="row" data-a="go:why:${i}"><span class="ic">${n[0]}</span><span class="t">${n}<span class="d">${d}</span></span><span class="v" style="color:${ok?C.slate:'#FF6E91'}">${ok?'可通行':'不可通行'}</span>${gt()}</button>`).join('')}</div></div>`;
V.why=i=>{const [n,,ok]=PEOPLE[+i];return `<div class="s">${top(n)}<div class="body"><div class="verdict ${ok?'yes':'no'}"><b>${ok?'目前可以通行':'目前不能通行'}</b><span>${ok?'所有條件都符合':'今天不在通行時段'}</span></div>${WHY.map(([a,v,x])=>`<div class="row ${x&&!ok?'hit':''}"><span class="t">${a}</span><span class="v">${v}</span></div>`).join('')}<button class="row" data-a="go:logs"><span class="t">最近紀錄</span>${gt()}</button></div><div class="act"><button class="pill dark" data-a="go:user:${n}"><span>編輯用戶</span></button></div></div>`;};
const STEP=[['基本資料',`<div class="field"><label>姓名</label><div>陳美玲</div></div><div class="field"><label>編號</label><div>1003</div></div><div class="field"><label>部門</label><div>行政部</div></div><div class="field"><label>權限</label><div>一般用戶</div></div>`],['登記人臉',`<div style="position:relative;flex:1;min-height:232px;overflow:hidden;border-radius:6px"><div class="cam"></div><svg width="256" height="232" viewBox="0 0 256 232" style="position:absolute;left:0;top:0"><path d="M38 44V24H58M198 24H218V44M218 188V208H198M58 208H38V188" fill="none" stroke="${C.bone}" stroke-width="3"/></svg></div><div style="text-align:center;padding:6px;font-size:15px">請看鏡頭，自動拍攝</div>`],['卡或掌紋',`<button class="row" data-a="go:encard"><span class="ic">${ico('card',18,C.slate)}</span><span class="t">感應卡片</span>${gt()}</button><button class="row" data-a="go:enpalm"><span class="ic">${ico('palm',18,C.slate)}</span><span class="t">登記掌紋</span>${gt()}</button><div class="sub" style="padding-top:8px">可略過，之後再補。</div>`],['完成',`<div class="verdict yes"><b>已儲存到本機</b><span>陳美玲可以開始使用</span></div><div class="row"><span class="t">人臉</span><span class="v">已登記</span></div><div class="row"><span class="t">卡片</span><span class="v">未登記</span></div>`]];
const wizard=(title,list,i,next,label,back,skip)=>`<div class="s">${top(title,back)}<div class="steps">${list.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div><div class="body"><div class="lead">${list[i][0]}</div>${list[i][1]}</div><div class="act">${skip?pill('略過',next,'','dark'):''}<button class="pill" data-a="${next}"><span>${label}</span>${label.includes('下一步')?arrow:''}</button></div></div>`;
V.add=i=>{i=+i;return wizard('新增人員',STEP,i,i<3?'go:add:'+(i+1):'home',i==3?'完成':'下一步',true,i==2);};
const FIRST=[['選擇語言','<button class="row"><span class="t">繁體中文</span><span class="v">已選</span></button><button class="row"><span class="t">English</span></button>'],['確認時間','<div class="field"><label>日期</label><div>2026-11-04</div></div><div class="field"><label>時間</label><div>07:39</div></div>'],['設定網路','<button class="row"><span class="t">有線網路</span></button><button class="row"><span class="t">WIFI</span></button><div class="sub" style="padding-top:8px">可略過，斷網也能正常使用。</div>'],['建立管理員','<div class="field"><label>管理員姓名</label><div>現場管理員</div></div><div class="field"><label>驗證方式</label><div>人臉與密碼</div></div>']];
V.first=i=>{i=+i;return wizard('開通設定',FIRST,i,i<3?'go:first:'+(i+1):'go:cam',i<3?'下一步':'開始使用',false,i==2);};

// 細項頁模板：欄位由韌體抽出的 SETUP 資料產生，數值為示意
const flat=(t,d='')=>`<div class="row"><span class="t">${t}</span>${d?`<span class="v">${d}</span>`:''}</div>`;
const go1=(t,a,d='')=>`<button class="row" data-a="${a}"><span class="t">${t}</span>${d?`<span class="v">${d}</span>`:''}${gt()}</button>`;
const page=(t,b,f='')=>`<div class="s">${top(t)}<div class="body">${b}</div>${f?`<div class="act">${f}</div>`:''}</div>`;
const field=(t,sec)=>{const o=sec&&sec[t]?`<div class="cap">${sec[t]}</div>`:'';
 if(t=='管理卡登記')return o+go1(t,'go:admincard');if(t=='打開選定樓層'||t=='關閉所選樓層')return o+go1(t,'go:floors:'+t);if(t=='二維碼')return o+go1(t,'go:qr');
 if(ACTION.test(t))return o+`<button class="row" data-a="go:job:${t}"><span class="t">${t}</span>${gt()}</button>`;
 if(TOGGLE.test(t))return o+`<button class="row" data-a="tog"><span class="t">${t}</span><span class="tog"></span></button>`;
 return o+`<button class="row" data-a="go:edit:${t}"><span class="t">${t}</span>${gt()}</button>`;};
V.set=t=>{const id=PAGE[t],sec=SECTION[id];return page(t,SETUP[id].filter(x=>!x.startsWith('UISTR')).map(x=>field(x,sec)).join(''));};
V.edit=t=>OPTS[t]?V.pick(t):DATEF.test(t)?V.date(t):TEXTF.test(t)?V.text(t):V.num(t);
V.pick=t=>page(t,OPTS[t].map((o,i)=>`<button class="row opt ${i?'':'on'}" data-a="pick"><span class="t">${o}</span><i></i></button>`).join(''),pill('取消','back','','dark')+pill('儲存','back'));
V.num=t=>`<div class="s">${top(t)}<div class="body" style="flex:1"><div class="field"><label>${t}</label><div></div></div></div>${keys('back')}</div>`;
V.text=t=>`<div class="s">${top(t)}<div class="body" style="flex:1"><div class="field"><label>${t}</label><div></div></div></div><div class="kbd">${'QWERTYUIOPASDFGHJKL'.split('').map(k=>`<button data-a="key">${k}</button>`).join('')}<button data-a="key">刪</button>${'ZXCVBNM'.split('').map(k=>`<button data-a="key">${k}</button>`).join('')}<button class="w2" data-a="key">中/英</button><button data-a="key">.</button><button class="w2" data-a="key">符號</button><button class="w6" data-a="key">空白</button><button class="w2 ok" data-a="back">確定</button></div></div>`;
V.date=t=>page(t,`<div class="dt">${[['年','2026'],['月','11'],['日','04'],['時','07'],['分','39'],['秒','00']].map(([a,b])=>`<div>${b}<small>${a}</small></div>`).join('')}</div>`,pill('取消','back','','dark')+pill('儲存','back'));
V.job=t=>page(t,`<div class="lead">${t}</div><div class="sub">會立即執行，完成後顯示結果。</div>`,pill('取消','back','','dark')+pill('開始','go:done:'+t));
V.done=t=>page(t,`<div class="verdict yes"><b>已完成</b><span>${t}</span></div>`,pill('完成','home'));
V.usb=t=>page(t,`<div class="lead">${t}</div><div class="sub">請插入 USB，傳輸時請勿拔除，也不要斷電。</div><div class="row"><span class="t">USB 裝置</span><span class="v">未偵測到</span></div>`,pill('取消','back','','dark')+pill('開始','go:done:'+t));
V.zones=t=>page(t,[1,2,3,4,5,6].map(n=>go1(`時段 ${n}`,'go:zone:'+t,n==1?'08:00–18:00':'未設定')).join(''));
V.zone=t=>page(t,`<div class="field"><label>開始</label><div>08:00</div></div><div class="field"><label>結束</label><div>18:00</div></div>`,pill('取消','back','','dark')+pill('儲存','back'));
V.week=t=>page(t,['週日','週一','週二','週三','週四','週五','週六'].map((d,i)=>go1(d,'go:zone:'+d,i&&i<6?'時段 1':'否')).join(''));
V.shift=()=>page('編輯班次',[1,2,3,4,5,6,7,8].map(n=>go1(`班次 ${n}`,'go:zone:班次 '+n,n==1?'08:00–17:00':'未設定')).join(''));
V.logs=()=>`<div class="s">${top('記錄查看')}${seg(['進出記錄','訪客','視訊對講'])}<div class="body"><div class="field"><label>編號</label><div></div></div><div class="field"><label>期間</label><div>2026-11-01 至 11-04</div></div><div class="cap">最近</div>${[['07:39','王小明','人臉'],['07:21','陳美玲','卡']].map(([a,b,c])=>go1(`${a}　${b}`,'go:logimg',c)).join('')}</div></div>`;
V.dept=()=>page('部門管理',['研發部','行政部'].map(d=>go1(d,'go:edit:'+d)).join(''),pill('新增部門','go:edit:部門名稱'));
V.group=()=>page('開鎖組合定義',[1,2,3,4,5].map(n=>go1(`組合 ${n}`,'go:edit:組合 '+n,n==1?'群組 1':'未設定')).join(''));
V.wifi=()=>page('WIFI',`<div class="cap">已連接</div>${go1('Office','go:edit:WIFI 設定','已連接')}<div class="cap">選取網絡</div>${go1('Guest','go:edit:WIFI密碼')}${go1('Lab','go:edit:WIFI密碼')}${go1('WIFI 初始化','go:job:WIFI 初始化')}`);
V.info=()=>`<div class="s">${top('系統訊息')}${seg(['記錄容量','設備訊息'],1)}<div class="body">${SYSINFO.map(([a,b])=>flat(a,b)).join('')}</div><div class="act">${pill('檢查更新','go:job:檢查更新')}</div></div>`;
V.video=()=>page('待機影像',`<div class="sub" style="padding-top:8px">MP4 影片，透過 USB 匯入。</div>${go1('匯入待機影像(MP4)','go:usb:匯入待機影像(MP4)')}<button class="row risk" data-a="go:danger:清空待機影像(MP4)"><span class="t">清空待機影像(MP4)</span>${gt('#FF6E91')}</button>`);
V.hub=()=>page('虎通後台',`<div class="verdict" style="background:#2E2420"><b>尚未連線</b><span>機身不需要後台也能完整運作</span></div>${flat('狀態','未啟用')}`,pill('返回','back','','dark'));
V.rescue=()=>page('現場救援',`<div class="verdict no"><b>僅限現場管理員</b><span>恢復被後台關閉的功能</span></div><div class="sub" style="padding-top:8px">後台設定錯誤時使用，操作會留下紀錄。</div>`,pill('取消','back','','dark')+pill('恢復全部功能','rescue','','risk'));
V.selftest=()=>page('設備自檢',`<div class="cap">測試項目</div>${go1('相機測試','go:camtest')}${go1('觸控測試','go:tptest')}${go1('自動偵測','go:job:自動偵測')}<div class="cap">目前狀態</div>${['相機','補光燈','讀卡','喇叭','網路'].map(t=>flat(t,'正常')).join('')}`);
V.reboot=()=>page('設備重啟',`<div class="lead">確定要重啟嗎？</div><div class="sub">門禁約 1 分鐘無法使用。</div>`,pill('取消','back','','dark')+pill('重啟','home'));
const USERF={'基本':['編號','權限','密碼','卡','重錄人臉','掌靜脈'],'通行':['個人驗證模式','時段','週時段','組','通行次數','開始','結束'],'其他':['生日','樓層授權','直達樓層','用戶資料']};
V.user=n=>page(n,Object.entries(USERF).map(([c,a])=>`<div class="cap">${c}</div>`+a.map(t=>go1(t,({'密碼':'go:enpass','卡':'go:encard','掌靜脈':'go:enpalm','重錄人臉':'go:add:1','樓層授權':'go:floors:樓層授權','直達樓層':'go:floors:直達樓層'})[t]||'go:edit:'+t,t=='權限'?'用戶':'')).join('')).join('')+`<div class="cap risk">危險區</div><button class="row risk" data-a="go:danger:刪除用戶 ${n}"><span class="t">刪除用戶</span>${gt('#FF6E91')}</button>`);

// 其餘韌體畫面：登記、樓層、二維碼、多重驗證、問卷與訊息
const scan=(title,msg,g)=>`<div class="s">${top(title)}<div class="body" style="align-items:center;justify-content:center;gap:12px;text-align:center">${ico(g,96,C.bone,C.slate)}<div class="lead" style="margin:0">${msg}</div></div><div class="act">${pill('取消','back','','dark')}</div></div>`;
V.encard=()=>scan('卡','請感應卡片','card');
V.enpalm=()=>scan('掌靜脈','手掌對準鏡頭','palm');
V.enpass=()=>`<div class="s">${top('密碼')}<div class="pins">${[1,1,0,0,0,0].map(x=>`<i class="${x?'on':''}"></i>`).join('')}</div><div style="text-align:center;color:${C.mute};font-size:14px;padding-bottom:8px">再輸入一次以確認</div>${keys('back')}</div>`;
V.admincard=()=>page('管理卡登記',[1,2,3].map(n=>go1(`管理卡 ${n}`,'go:encard',n==1?'已登記':'未登記')).join(''));
V.floors=t=>`<div class="s">${top(t||'樓層授權')}<div class="body"><div class="floors">${Array.from({length:16},(_,i)=>`<button class="${i<3?'on':''}" data-a="floor">${i+1}F</button>`).join('')}</div></div><div class="act">${pill('全選','tog2','','dark')}${pill('設定OK','back')}</div></div>`;
V.qr=()=>{let b='';for(let y=0;y<11;y++)for(let x=0;x<11;x++){if((x*7+y*5+x*y)%3==0||((x<3||x>7)&&y<3)||(x<3&&y>7))b+=`<rect x="${x*16}" y="${y*16}" width="16" height="16"/>`;}return page('二維碼',`<div class="qr"><svg viewBox="0 0 176 176" fill="${C.ink}">${b}</svg></div><div class="sub" style="text-align:center">請用手機掃描</div>`,pill('關閉','back','','dark'));};
V.second=()=>`<div class="s">${top('王小明')}<div class="steps"><i class="on"></i><i></i></div><div class="body"><div class="lead">人臉已確認</div><div class="sub">請再輸入密碼完成驗證。</div></div><div class="pins" style="flex:none;padding:6px 0 16px">${[1,0,0,0,0,0].map(x=>`<i class="${x?'on':''}"></i>`).join('')}</div>${keys('go:ok')}</div>`;
V.visitor=()=>page('訪客',`<div class="sub" style="padding-top:8px">輸入受訪房號或電話。</div><div class="field"><label>輸入房間號</label><div></div></div>`,pill('取消','back','','dark')+pill('下一步','go:qr'));
V.quest=()=>page('問卷調查',`<div class="lead">您今天身體狀況是否正常？</div><button class="row opt on" data-a="pick"><span class="t">是</span><i></i></button><button class="row opt" data-a="pick"><span class="t">否</span><i></i></button>`,pill('設定OK','back'));
V.gym=()=>`<div class="s" style="background:${C.ok}">${svgFull(ticks(136,150,70,78,60,C.bone,2)+disc(136,150,60,C.bone)+`<g transform="translate(100 114) scale(3)">${paint(G.check,C.ok)}</g>`)}<div class="mid" style="top:250px"><b>歡迎</b><span style="color:#fff">開始時間 07:39<br>結束時間 21:00</span></div></div>`;
V.profile=()=>page('王小明',`${flat('編號','1001')}${flat('部門','研發部')}${flat('出勤','07:39')}`,pill('關閉','back','','dark'));
V.msg=()=>`<div class="s">${V.cam()}<div style="position:absolute;inset:0;background:rgba(23,18,15,.72)"></div><div style="position:absolute;left:12px;right:12px;top:150px;background:${C.ink};border:1px solid ${C.line};border-radius:6px;padding:16px"><div style="font-size:18px;font-weight:700;margin-bottom:6px">保存?</div><div style="color:${C.mute};font-size:14px;margin-bottom:12px">設定已變更。</div><div style="display:flex;gap:8px">${pill('否-退出','back','','dark')}${pill('OK','back')}</div></div></div>`;
V.cal=()=>`<div class="s">${V.cam()}<div class="hintchip">鏡頭影像校正</div></div>`;
V.camera=()=>V.cal();
// 對講分機多於一台時才出現；韌體 FrmVISelection 由呼叫鍵開啟
V.callpick=()=>page('選擇呼叫對象',[['管理室','viu'],['保全室','viu'],['一樓櫃台','viu']].map(([t,g])=>`<button class="row" data-a="go:call:0"><span class="ic">${ico(g,20,C.slate,C.slate)}</span><span class="t">${t}</span>${gt()}</button>`).join(''));
V.logimg=()=>page('王小明',`<div style="position:relative;height:210px;overflow:hidden;border-radius:6px;margin:4px 0 8px"><div class="cam"></div></div>${flat('時間','2026-11-04 07:39')}${flat('方式','人臉')}${flat('結果','通過')}`);
V.tptest=()=>`<div class="s">${svgFull(Array.from({length:6},(_,i)=>`<path d="M${i*54.4} 0V480" stroke="${C.line}"/>`).join('')+Array.from({length:10},(_,i)=>`<path d="M0 ${i*53.3}H272" stroke="${C.line}"/>`).join('')+disc(136,240,20,C.slate))}<div class="hintchip" style="top:16px">點擊畫面測試觸控</div><div class="dockbar act">${pill('結束測試','back','','dark')}</div></div>`;
V.camtest=()=>`<div class="s"><div class="cam"></div>${svgFull(finder)}<div class="hintchip" style="top:16px">相機測試</div><div class="dockbar act">${pill('結束測試','back','','dark')}</div></div>`;

// 表單、資料、危險確認與導覽
const setRow=([t,v])=>`<button class="row"><span class="t">${t}</span>${typeof v=='number'?`<span class="tog ${v?'on':''}"></span>`:(v?`<span class="v">${v}</span>`:'')+gt()}</button>`;
const seg=(a,sel=0)=>`<div class="seg">${a.map((t,i)=>`<button class="${i==sel?'on':''}"${a[0]=='記錄容量'?` data-a="go:${i?'info':'cap'}"`:''}>${t}</button>`).join('')}</div>`;
V.form=k=>k=='考勤設置'?`<div class="s">${top(k)}${seg(['考勤規則','編輯班次','響鈴','記錄查看'])}<div class="body">${ATTEND.map(setRow).join('')}</div></div>`:`<div class="s">${top(k)}${seg(['一般設定','進階設定'])}<div class="body">${SYSTEM.map(setRow).join('')}</div></div>`;
const meter=(u,n)=>{const on=u?Math.max(1,Math.round(11*Math.sqrt(u/n))):0;return `<div class="dots">${Array.from({length:11},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</div>`;};
V.cap=()=>`<div class="s">${top('系統訊息')}${seg(['記錄容量','設備訊息'])}<div class="body"><div class="metric">${CAP.map(([t,u,n])=>`<div class="m"><small>${t}</small><b>${u}</b><em>/ ${n}</em>${meter(u,n)}</div>`).join('')}</div></div></div>`;
V.danger=t=>`<div class="s">${top('確認')}<div class="body"><div class="verdict no"><b>${t}</b><span>這個動作無法復原</span></div><div class="sub" style="padding-top:8px">建議先到「資料」匯出需要保留的記錄。</div></div><div class="act">${pill('取消','back','','dark')}<button class="pill risk" data-hold="1"><i class="fill"></i><span>按住 3 秒</span></button></div></div>`;
V.leaf=t=>`<div class="s">${top(t)}<div class="body"><div class="sub" style="padding-top:12px">這頁的欄位依原廠內容，下一批逐項完成。</div></div></div>`;
const flagRow=k=>PROTECT.has(k)?`<div class="row"><span class="t">${k}</span><span class="v" style="color:${C.mute}">必要，不可關閉</span></div>`:`<button class="row" data-a="flag:${k}"><span class="t">${k}</span><span class="tog ${on(k)?'on':''}"></span></button>`;
V.flags=()=>`<div class="s"><div class="top"><h1>後台功能開關（模擬）</h1></div><div class="body"><div class="cap">通行</div>${['門鈴','呼叫管理員'].map(flagRow).join('')}${Object.keys(GROUPS).map(k=>`<div class="cap">${k}</div>${flagRow(k)}${[...GROUPS[k],...(k=='資料'?RISK:[])].map(flagRow).join('')}`).join('')}</div></div>`;
const NOTE={flags:'這頁模擬我們的後台。連線與現場救援等必要項目不能遠端關閉。',idle:'省電、不干擾，只放時間。',adjust:'點提示可切換其他狀況。畫面和語音說同一句話。',ok:'看形狀就懂，走動中也看得到。',fail:'告訴對方原因和下一步。',home:'六組功能依任務分類，每組顯示現況。',why:'五個條件放同一頁，標出不符合的項目。',danger:'確認要實際按住 3 秒，放開就取消。',admin:'原型操作：點相機畫面模擬辨識成功。實機會自動進入。',ring:'門鈴走本機或內網，不受外網影響，幾秒後自動回到通行畫面。',call:'原型操作：點畫面可切換各種通話狀態。失敗時都給下一步。',cam:'門鈴和呼叫管理員分開，只放通行需要的東西。',add:'步驟按鈕固定在下方，第三步可略過。',cap:'用量一眼可比，數字仍完整顯示。'};
const CH={'待機':'idle','通行':'cam','調整':'adjust:0','第二步':'second','通過':'ok','失敗':'fail:0','訪客':'visitor','問卷':'quest','管理':'home','開通':'first:0','後台':'flags'};
const $st=document.getElementById('stage'),$c=document.getElementById('c'),$n=document.getElementById('n'),$f=document.getElementById('frame');
let failI=0,stack=[],adj=0,callState=0,auto;
const show=key=>{clearTimeout(auto);const [n,...r]=key.split(':');if(n=='call')callState=+r[0];$st.innerHTML=V[n](r.join(':'));$n.textContent=NOTE[n]||'';if(n=='ring')auto=setTimeout(()=>{stack.pop();show(stack[stack.length-1]||'cam');},3000);};
const go=k=>{stack.push(k);show(k);};
const fit=()=>{const w=Math.min(388,$f.parentElement.clientWidth),s=w/272;$st.style.transform=`scale(${s})`;$f.style.width=w+'px';$f.style.height=480*s+'px';};
$st.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a=='back'){stack.pop();show(stack[stack.length-1]||'cam');}
 else if(a=='tocam'){stack=['cam'];show('cam');}
 else if(a=='tog2'){$st.querySelectorAll('.floors button').forEach(x=>x.classList.add('on'));}
 else if(a=='pick'){b.parentElement.querySelectorAll('.opt').forEach(x=>x.classList.toggle('on',x==b));}
 else if(a=='floor'){b.classList.toggle('on');}
 else if(a=='nextfail'){failI=(failI+1)%FAILS.length;show('fail:'+failI);}
 else if(a=='tog'){b.querySelector('.tog').classList.toggle('on');}
 else if(a=='rescue'){OFF.clear();stack=['home'];show('home');}
 else if(a=='home'){stack=['home'];show('home');}
 else if(a.startsWith('flag:')){const k=a.slice(5),y=$st.querySelector('.body').scrollTop;OFF.has(k)?OFF.delete(k):OFF.add(k);show('flags');$st.querySelector('.body').scrollTop=y;}
 else if(a=='callnext'){callState=(callState+1)%CALL.length;stack[stack.length-1]='call:'+callState;show('call:'+callState);}
 else if(a=='adjust'){adj=(adj+1)%ADJUST.length;show('adjust:'+adj);}
 else if(a!='key')go(a.slice(3));});
$c.innerHTML=Object.keys(CH).map(k=>`<button>${k}</button>`).join('');
$c.addEventListener('click',e=>{if(!e.target.matches('button'))return;stack=[];go(CH[e.target.textContent]);[...$c.children].forEach(b=>b.classList.toggle('on',b==e.target));});
let timer;
const release=()=>{clearTimeout(timer);$st.querySelector('.hold')?.classList.remove('hold');};
$st.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-hold]');if(!b)return;b.classList.add('hold');timer=setTimeout(()=>{stack.pop();show(stack[stack.length-1]);},3000);});
$st.addEventListener('pointerup',release);$st.addEventListener('pointerleave',release);$st.addEventListener('pointercancel',release);
addEventListener('resize',fit);fit();go('cam');

})();