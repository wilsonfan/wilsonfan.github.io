// Flatten an illustration's paper (texture, vignette, uneven tone) to one exact colour,
// so it matches the card behind it (--art-bg). Node built-ins only; 8-bit RGB/RGBA PNGs.
// usage: node tools/flatten.js in.png out.png [#rrggbb] [dark|light]
//   dark  (default, #181614): paper is the darkest tone, for images/dark/
//   light (pass #faf8f2):     paper is the brightest tone, for images/
const fs=require('fs'),zlib=require('zlib');
const [inp,out,tHex='#181614',mode='dark']=process.argv.slice(2); // mode light: paper is the brightest tone
function decode(b){let p=8,w,h,ct,idat=[];
 while(p<b.length){const len=b.readUInt32BE(p),t=b.toString('ascii',p+4,p+8),d=b.slice(p+8,p+8+len);
  if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9];if(d[8]!==8||d[12])throw new Error('unsupported png');}
  if(t==='IDAT')idat.push(d);p+=12+len;}
 const bpp={2:3,6:4}[ct];if(!bpp)throw new Error('colour type '+ct);
 const raw=zlib.inflateSync(Buffer.concat(idat)),st=w*bpp,o=Buffer.alloc(h*st);
 for(let y=0;y<h;y++){const ft=raw[y*(st+1)],r=y*(st+1)+1;
  for(let x=0;x<st;x++){const a=x>=bpp?o[y*st+x-bpp]:0,u=y?o[(y-1)*st+x]:0,c=(y&&x>=bpp)?o[(y-1)*st+x-bpp]:0;let v=raw[r+x];
   if(ft===1)v+=a;else if(ft===2)v+=u;else if(ft===3)v+=(a+u)>>1;else if(ft===4){const q=a+u-c,pa=Math.abs(q-a),pb=Math.abs(q-u),pc=Math.abs(q-c);v+=(pa<=pb&&pa<=pc)?a:(pb<=pc?u:c);}
   o[y*st+x]=v&255;}}
 return {w,h,bpp,px:o};}
const crcT=new Int32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c;});
const crc=b=>{let c=-1;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return (c^-1)>>>0;};
function chunk(t,d){const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);}
function encode(w,h,rgb){const st=w*3,raw=Buffer.alloc(h*(st+1));for(let y=0;y<h;y++)rgb.copy(raw,y*(st+1)+1,y*st,(y+1)*st);
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);}
const {w,h,bpp,px}=decode(fs.readFileSync(inp));
const T=[1,3,5].map(i=>parseInt(tHex.substr(i,2),16));
const lum=i=>0.2126*px[i]+0.7152*px[i+1]+0.0722*px[i+2];
// Paper brightness: 98th percentile luminance of a 48px band around the edge (vignette included).
const band=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<48||y<48||x>=w-48||y>=h-48)band.push(lum((y*w+x)*bpp));
band.sort((a,b)=>a-b);const hi=band[Math.floor(band.length*0.98)]+14,lo=band[Math.floor(band.length*0.02)]-10,ramp=26; // fully flat within 14 (dark) / 10 (light) of the paper, fading out over the next 26
const rgb=Buffer.alloc(w*h*3);
for(let n=0;n<w*h;n++){const i=n*bpp,L=lum(i);let t=mode==='light'?(L-(lo-ramp))/ramp:(hi+ramp-L)/ramp;t=t<0?0:t>1?1:t;const k=t*t*(3-2*t);
 for(let c=0;c<3;c++)rgb[n*3+c]=Math.round(px[i+c]*(1-k)+T[c]*k);}
// Gemini leaves a lighter strip or a grey corner smudge at some edges: force a frame to the target.
const F=mode==='light'?36:6;
for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<F||y<F||x>=w-F||y>=h-F)for(let c=0;c<3;c++)rgb[(y*w+x)*3+c]=T[c];
fs.writeFileSync(out,encode(w,h,rgb));
// self-check: every edge pixel is now exactly the target
for(const n of [0,w-1,(h-1)*w,h*w-1,6*w+6])for(let c=0;c<3;c++)if(Math.abs(rgb[n*3+c]-T[c])>2)throw new Error('edge not flattened at '+n);
console.log(out.split('/').pop(),mode==='light'?'paper>='+lo.toFixed(0):'paper<='+hi.toFixed(0));
