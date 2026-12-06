const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./dist-D4gPLdkx.js","./index-BDRkGoOP.js","./index-BzOOzGu6.js","./dist-ByBFeMNe.js","./index-BxJUhrpG.js","./dist-DwAoQol2.js","./dist-amRLyOvT.js","./index-BttH-zv2.js","./dist-BC8PLG0P.js","./dist-B0uEjtna.js","./dist-DI_jn8v5.js","./ImportDialog-Cir2cgJl.js","./index-FQ9AlBIJ.js","./monaco-DcmB4LhJ.js","./monaco-GL-q52Lm.css","./dexie-5xeyjWdG.js","./index-CsybK7re.css","./FilePicker-CZqy8JGg.js","./jszip-FnZ4P8Vj.js","./AssetsDialog-BfkbULfu.js","./NewProjectDialog-X2IjdTfu.js","./ProjectsDialog-B1_-fhyM.js","./SettingsDialog-CuaEDhqg.js","./ShortcutsDialog-B0l1oazr.js"])))=>i.map(i=>d[i]);
var rs=Object.defineProperty;var ns=(e,t,r)=>t in e?rs(e,t,{enumerable:!0,configurable:!0,writable:!0,value:r}):e[t]=r;var Me=(e,t,r)=>ns(e,typeof t!="symbol"?t+"":t,r);import{_ as we,W as ss,a as as,b as is,c as os,d as cs,l as St,e as He,U as wn,M as Or}from"./monaco-DcmB4LhJ.js";import{r as g,j as o,R as $r,P as ls}from"./index-FQ9AlBIJ.js";import{D as ds}from"./dexie-5xeyjWdG.js";import{J as us}from"./jszip-FnZ4P8Vj.js";function ot(e,t,r){return Math.min(r,Math.max(t,e))}function Dr({orientation:e,value:t,min:r,max:n,onChange:s,label:a,step:i=16}){const[c,d]=g.useState(!1),l=g.useRef(!1),u=g.useRef({position:0,value:t}),f=h=>{if(h.button===0){h.preventDefault(),l.current=!0,u.current={position:e==="horizontal"?h.clientY:h.clientX,value:t},d(!0);try{h.currentTarget.setPointerCapture(h.pointerId)}catch{}}},p=h=>{if(!l.current)return;if(e==="horizontal"){const M=u.current.position-h.clientY;s(ot(u.current.value+M,r,n));return}const w=h.currentTarget.parentElement;if(!w)return;const _=w.getBoundingClientRect().width;if(_<=0)return;const I=(h.clientX-u.current.position)/_;s(ot(Number((u.current.value+I).toFixed(4)),r,n))},m=h=>{l.current=!1;try{h.currentTarget.hasPointerCapture(h.pointerId)&&h.currentTarget.releasePointerCapture(h.pointerId)}catch{}d(!1)};return o.jsx("div",{className:`split-handle${e==="horizontal"?" split-handle--horizontal":""}${c?" is-dragging":""}`,role:"separator",tabIndex:0,"aria-label":a,"aria-orientation":e,"aria-valuemin":r,"aria-valuemax":n,"aria-valuenow":Number(t.toFixed(3)),onPointerDown:f,onPointerMove:p,onPointerUp:m,onPointerCancel:m,onDoubleClick:()=>s(e==="vertical"?.5:190),onKeyDown:h=>{if(e==="vertical"){h.key==="ArrowLeft"?(h.preventDefault(),s(ot(Number((t-.02).toFixed(4)),r,n))):h.key==="ArrowRight"?(h.preventDefault(),s(ot(Number((t+.02).toFixed(4)),r,n))):h.key==="Home"?(h.preventDefault(),s(r)):h.key==="End"&&(h.preventDefault(),s(n));return}h.key==="ArrowUp"?(h.preventDefault(),s(ot(t+i,r,n))):h.key==="ArrowDown"&&(h.preventDefault(),s(ot(t-i,r,n)))}})}/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ps=e=>e.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase(),kn=(...e)=>e.filter((t,r,n)=>!!t&&t.trim()!==""&&n.indexOf(t)===r).join(" ").trim();/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var fs={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const hs=g.forwardRef(({color:e="currentColor",size:t=24,strokeWidth:r=2,absoluteStrokeWidth:n,className:s="",children:a,iconNode:i,...c},d)=>g.createElement("svg",{ref:d,...fs,width:t,height:t,stroke:e,strokeWidth:n?Number(r)*24/Number(t):r,className:kn("lucide",s),...c},[...i.map(([l,u])=>g.createElement(l,u)),...Array.isArray(a)?a:[a]]));/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const H=(e,t)=>{const r=g.forwardRef(({className:n,...s},a)=>g.createElement(hs,{ref:a,iconNode:t,className:kn(`lucide-${ps(e)}`,n),...s}));return r.displayName=`${e}`,r};/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ms=H("ArrowDownToLine",[["path",{d:"M12 17V3",key:"1cwfxf"}],["path",{d:"m6 11 6 6 6-6",key:"12ii2o"}],["path",{d:"M19 21H5",key:"150jfl"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const gs=H("ArrowLeft",[["path",{d:"m12 19-7-7 7-7",key:"1l729n"}],["path",{d:"M19 12H5",key:"x3x0zl"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vs=H("ArrowRight",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ys=H("ArrowUpFromLine",[["path",{d:"m18 9-6-6-6 6",key:"kcunyi"}],["path",{d:"M12 3v14",key:"7cf3v8"}],["path",{d:"M5 21h14",key:"11awu3"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xn=H("BookOpen",[["path",{d:"M12 7v14",key:"1akyts"}],["path",{d:"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",key:"ruj8y"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const bs=H("Braces",[["path",{d:"M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1",key:"ezmyqa"}],["path",{d:"M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1",key:"e1hn23"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ws=H("Bug",[["path",{d:"m8 2 1.88 1.88",key:"fmnt4t"}],["path",{d:"M14.12 3.88 16 2",key:"qol33r"}],["path",{d:"M9 7.13v-1a3.003 3.003 0 1 1 6 0v1",key:"d7y7pr"}],["path",{d:"M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6",key:"xs1cw7"}],["path",{d:"M12 20v-9",key:"1qisl0"}],["path",{d:"M6.53 9C4.6 8.8 3 7.1 3 5",key:"32zzws"}],["path",{d:"M6 13H2",key:"82j7cp"}],["path",{d:"M3 21c0-2.1 1.7-3.9 3.8-4",key:"4p0ekp"}],["path",{d:"M20.97 5c0 2.1-1.6 3.8-3.5 4",key:"18gb23"}],["path",{d:"M22 13h-4",key:"1jl80f"}],["path",{d:"M17.2 17c2.1.1 3.8 1.9 3.8 4",key:"k3fwyw"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const tt=H("Check",[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mt=H("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ks=H("ChevronLeft",[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xs=H("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const jn=H("CircleAlert",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Er=H("CircleCheck",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _r=H("CircleX",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m15 9-6 6",key:"1uzhvr"}],["path",{d:"m9 9 6 6",key:"z0biqf"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Wr=H("ClipboardCopy",[["rect",{width:"8",height:"4",x:"8",y:"2",rx:"1",ry:"1",key:"tgr4d6"}],["path",{d:"M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2",key:"4jdomd"}],["path",{d:"M16 4h2a2 2 0 0 1 2 2v4",key:"3hqy98"}],["path",{d:"M21 14H11",key:"1bme5i"}],["path",{d:"m15 10-4 4 4 4",key:"5dvupr"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const js=H("Clock",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["polyline",{points:"12 6 12 12 16 14",key:"68esgv"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ss=H("CodeXml",[["path",{d:"m18 16 4-4-4-4",key:"1inbqp"}],["path",{d:"m6 8-4 4 4 4",key:"15zrgr"}],["path",{d:"m14.5 4-5 16",key:"e7oirm"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ur=H("Copy",[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ps=H("Ellipsis",[["circle",{cx:"12",cy:"12",r:"1",key:"41hilf"}],["circle",{cx:"19",cy:"12",r:"1",key:"1wjl8i"}],["circle",{cx:"5",cy:"12",r:"1",key:"1pcz8c"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Sn=H("FileCode2",[["path",{d:"M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",key:"1pf5j1"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"m5 12-3 3 3 3",key:"oke12k"}],["path",{d:"m9 18 3-3-3-3",key:"112psh"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const As=H("FileJson",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1",key:"1oajmo"}],["path",{d:"M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1",key:"mpwhp6"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const zr=H("FilePlus2",[["path",{d:"M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",key:"1pf5j1"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M3 15h6",key:"4e2qda"}],["path",{d:"M6 12v6",key:"1u72j0"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Pn=H("FileText",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Es=H("FolderKanban",[["path",{d:"M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z",key:"1fr9dc"}],["path",{d:"M8 10v4",key:"tgpxqk"}],["path",{d:"M12 10v2",key:"hh53o1"}],["path",{d:"M16 10v6",key:"1d6xys"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _s=H("FolderOpen",[["path",{d:"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",key:"usdka0"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Is=H("FolderPlus",[["path",{d:"M12 10v6",key:"1bos4e"}],["path",{d:"M9 13h6",key:"1uhe8q"}],["path",{d:"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",key:"1kt360"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Cs=H("Globe",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",key:"13o1zl"}],["path",{d:"M2 12h20",key:"9i4pu4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ns=H("Hash",[["line",{x1:"4",x2:"20",y1:"9",y2:"9",key:"4lhtct"}],["line",{x1:"4",x2:"20",y1:"15",y2:"15",key:"vyu0kd"}],["line",{x1:"10",x2:"8",y1:"3",y2:"21",key:"1ggp8o"}],["line",{x1:"16",x2:"14",y1:"3",y2:"21",key:"weycgp"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Rs=H("House",[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"1d0kgt"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ms=H("Image",[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ir=H("Info",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const An=H("Keyboard",[["path",{d:"M10 8h.01",key:"1r9ogq"}],["path",{d:"M12 12h.01",key:"1mp3jc"}],["path",{d:"M14 8h.01",key:"1primd"}],["path",{d:"M16 12h.01",key:"1l6xoz"}],["path",{d:"M18 8h.01",key:"emo2bl"}],["path",{d:"M6 8h.01",key:"x9i8wu"}],["path",{d:"M7 16h10",key:"wp8him"}],["path",{d:"M8 12h.01",key:"czm47f"}],["rect",{width:"20",height:"16",x:"2",y:"4",rx:"2",key:"18n3k1"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ts=H("LoaderCircle",[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56",key:"13zald"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Fs=H("Maximize2",[["polyline",{points:"15 3 21 3 21 9",key:"mznyad"}],["polyline",{points:"9 21 3 21 3 15",key:"1avn1i"}],["line",{x1:"21",x2:"14",y1:"3",y2:"10",key:"ota7mn"}],["line",{x1:"3",x2:"10",y1:"21",y2:"14",key:"1atl0r"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Bt=H("MessageSquare",[["path",{d:"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",key:"1lielz"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ls=H("Minimize2",[["polyline",{points:"4 14 10 14 10 20",key:"11kfnr"}],["polyline",{points:"20 10 14 10 14 4",key:"rlmsce"}],["line",{x1:"14",x2:"21",y1:"10",y2:"3",key:"o5lafz"}],["line",{x1:"3",x2:"10",y1:"21",y2:"14",key:"1atl0r"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Os=H("Monitor",[["rect",{width:"20",height:"14",x:"2",y:"3",rx:"2",key:"48i651"}],["line",{x1:"8",x2:"16",y1:"21",y2:"21",key:"1svkeh"}],["line",{x1:"12",x2:"12",y1:"17",y2:"21",key:"vw1qmm"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $s=H("Moon",[["path",{d:"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z",key:"a7tn18"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ds=H("PanelBottom",[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M3 15h18",key:"5xshup"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ws=H("PanelRight",[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M15 3v18",key:"14nvp0"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Hr=H("Pencil",[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Jt=H("Plus",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const zs=H("RefreshCw",[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",key:"v9h5vc"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",key:"3uifl3"}],["path",{d:"M8 16H3v5",key:"1cv678"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qr=H("RotateCcw",[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Hs=H("Save",[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",key:"1c8476"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",key:"1ydtos"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7",key:"t51u73"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qs=H("Settings",[["path",{d:"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",key:"1qme2f"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const En=H("SlidersHorizontal",[["line",{x1:"21",x2:"14",y1:"4",y2:"4",key:"obuewd"}],["line",{x1:"10",x2:"3",y1:"4",y2:"4",key:"1q6298"}],["line",{x1:"21",x2:"12",y1:"12",y2:"12",key:"1iu8h1"}],["line",{x1:"8",x2:"3",y1:"12",y2:"12",key:"ntss68"}],["line",{x1:"21",x2:"16",y1:"20",y2:"20",key:"14d8ph"}],["line",{x1:"12",x2:"3",y1:"20",y2:"20",key:"m0wm8r"}],["line",{x1:"14",x2:"14",y1:"2",y2:"6",key:"14e1ph"}],["line",{x1:"8",x2:"8",y1:"10",y2:"14",key:"1i6ji0"}],["line",{x1:"16",x2:"16",y1:"18",y2:"22",key:"1lctlv"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Us=H("Smartphone",[["rect",{width:"14",height:"20",x:"5",y:"2",rx:"2",ry:"2",key:"1yt0o3"}],["path",{d:"M12 18h.01",key:"mhygvu"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _n=H("SquareTerminal",[["path",{d:"m7 11 2-2-2-2",key:"1lz0vl"}],["path",{d:"M11 13h4",key:"1p7l4v"}],["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Yt=H("Star",[["path",{d:"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",key:"r04s7s"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Bs=H("Sun",[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M12 2v2",key:"tus03m"}],["path",{d:"M12 20v2",key:"1lh1kg"}],["path",{d:"m4.93 4.93 1.41 1.41",key:"149t6j"}],["path",{d:"m17.66 17.66 1.41 1.41",key:"ptbguv"}],["path",{d:"M2 12h2",key:"1t8f8n"}],["path",{d:"M20 12h2",key:"1q8mjw"}],["path",{d:"m6.34 17.66-1.41 1.41",key:"1m8zz5"}],["path",{d:"m19.07 4.93-1.41 1.41",key:"1shlcs"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Vs=H("Tablet",[["rect",{width:"16",height:"20",x:"4",y:"2",rx:"2",ry:"2",key:"76otgf"}],["line",{x1:"12",x2:"12.01",y1:"18",y2:"18",key:"1dp563"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const In=H("Terminal",[["polyline",{points:"4 17 10 11 4 5",key:"akl6gq"}],["line",{x1:"12",x2:"20",y1:"19",y2:"19",key:"q2wloq"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const pr=H("Trash2",[["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",key:"4alrt4"}],["path",{d:"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",key:"v07s0e"}],["line",{x1:"10",x2:"10",y1:"11",y2:"17",key:"1uufr5"}],["line",{x1:"14",x2:"14",y1:"11",y2:"17",key:"xtxkd"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const gt=H("TriangleAlert",[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",key:"wmoenq"}],["path",{d:"M12 9v4",key:"juzpu7"}],["path",{d:"M12 17h.01",key:"p32p05"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Cn=H("X",[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]),It=[{id:"desktop-1920",label:"Desktop — 1920 × 1080",kind:"desktop",width:1920,height:1080},{id:"desktop-1440",label:"Desktop — 1440 × 900",kind:"desktop",width:1440,height:900},{id:"desktop-1280",label:"Desktop — 1280 × 720",kind:"desktop",width:1280,height:720},{id:"tablet-1024",label:"Tablet — 1024 × 768",kind:"tablet",width:1024,height:768},{id:"tablet-768",label:"Tablet — 768 × 1024",kind:"tablet",width:768,height:1024},{id:"tablet-820",label:"Tablet — 820 × 1180",kind:"tablet",width:820,height:1180},{id:"mobile-360",label:"Mobile — 360 × 800",kind:"mobile",width:360,height:800},{id:"mobile-390",label:"Mobile — 390 × 844",kind:"mobile",width:390,height:844},{id:"mobile-412",label:"Mobile — 412 × 915",kind:"mobile",width:412,height:915},{id:"mobile-430",label:"Mobile — 430 × 932",kind:"mobile",width:430,height:932}],Zt=It[2],be={minWidth:240,maxWidth:2560,minHeight:240,maxHeight:1600},Uo={min:150,max:1500,step:50},fr="1.1.0",vt={html:"HTML",css:"CSS",javascript:"JavaScript",json:"JSON",markdown:"Markdown"},Ur={html:"var(--html-color)",css:"var(--css-color)",javascript:"var(--javascript-color)",json:"var(--javascript-color)",markdown:"var(--css-color)"},Ks={html:"html",css:"css",javascript:"javascript",json:"json",markdown:"markdown"},Bo={image:"Image",svg:"SVG",font:"Font",video:"Video",audio:"Audio"},Br=e=>{let t;const r=new Set,n=(l,u)=>{const f=typeof l=="function"?l(t):l;if(!Object.is(f,t)){const p=t;t=u??(typeof f!="object"||f===null)?f:Object.assign({},t,f),r.forEach(m=>m(t,p))}},s=()=>t,c={setState:n,getState:s,getInitialState:()=>d,subscribe:l=>(r.add(l),()=>r.delete(l))},d=t=e(n,s,c);return c},Gs=e=>e?Br(e):Br,Xs=e=>e;function Js(e,t=Xs){const r=$r.useSyncExternalStore(e.subscribe,()=>t(e.getState()),()=>t(e.getInitialState()));return $r.useDebugValue(r),r}const Vr=e=>{const t=Gs(e),r=n=>Js(t,n);return Object.assign(r,t),r},kt=e=>e?Vr(e):Vr;function Mt(e){const t=new Set,r=[];for(const n of e)t.has(n.id)||(t.add(n.id),r.push(n));return r}const he=kt()(e=>({staticProblems:[],runtimeProblems:[],markdownProblems:[],setStaticProblems:t=>e({staticProblems:Mt(t)}),setRuntimeProblems:t=>e({runtimeProblems:Mt(t)}),addRuntimeProblem:t=>e(r=>({runtimeProblems:Mt([...r.runtimeProblems,t])})),clearRuntimeProblems:()=>e({runtimeProblems:[]}),setMarkdownProblems:t=>e({markdownProblems:Mt(t)}),clearMarkdownProblems:()=>e({markdownProblems:[]})})),Nn=e=>e.staticProblems.filter(t=>t.severity==="error").length+e.runtimeProblems.filter(t=>t.severity==="error").length+e.markdownProblems.filter(t=>t.severity==="error").length,Rn=e=>e.staticProblems.filter(t=>t.severity==="warning").length+e.runtimeProblems.filter(t=>t.severity==="warning").length+e.markdownProblems.filter(t=>t.severity==="warning").length,pt=kt()(e=>({position:{line:1,column:1},navigation:null,mobileCursor:{},setPosition:t=>e({position:t}),requestNavigation:(t,r,n=1)=>e(s=>({navigation:{file:t,line:Math.max(1,Math.round(r)),column:Math.max(1,Math.round(n)),nonce:(s.navigation?.nonce??0)+1}})),setMobileCursor:(t,r)=>e(n=>({mobileCursor:{...n.mobileCursor,[t]:r},position:r}))}));function Mn(e,t){let r;try{r=e()}catch{return}return{getItem:s=>{var a;const i=d=>d===null?null:JSON.parse(d,void 0),c=(a=r.getItem(s))!=null?a:null;return c instanceof Promise?c.then(i):i(c)},setItem:(s,a)=>r.setItem(s,JSON.stringify(a,void 0)),removeItem:s=>r.removeItem(s)}}const hr=e=>t=>{try{const r=e(t);return r instanceof Promise?r:{then(n){return hr(n)(r)},catch(n){return this}}}catch(r){return{then(n){return this},catch(n){return hr(n)(r)}}}},Ys=(e,t)=>(r,n,s)=>{let a={storage:Mn(()=>localStorage),partialize:w=>w,version:0,merge:(w,_)=>({..._,...w}),...t},i=!1;const c=new Set,d=new Set;let l=a.storage;if(!l)return e((...w)=>{console.warn(`[zustand persist middleware] Unable to update item '${a.name}', the given storage is currently unavailable.`),r(...w)},n,s);const u=()=>{const w=a.partialize({...n()});return l.setItem(a.name,{state:w,version:a.version})},f=s.setState;s.setState=(w,_)=>{f(w,_),u()};const p=e((...w)=>{r(...w),u()},n,s);s.getInitialState=()=>p;let m;const h=()=>{var w,_;if(!l)return;i=!1,c.forEach(M=>{var P;return M((P=n())!=null?P:p)});const I=((_=a.onRehydrateStorage)==null?void 0:_.call(a,(w=n())!=null?w:p))||void 0;return hr(l.getItem.bind(l))(a.name).then(M=>{if(M)if(typeof M.version=="number"&&M.version!==a.version){if(a.migrate){const P=a.migrate(M.state,M.version);return P instanceof Promise?P.then(x=>[!0,x]):[!0,P]}console.error("State loaded from storage couldn't be migrated since no migrate function was provided")}else return[!1,M.state];return[!1,void 0]}).then(M=>{var P;const[x,v]=M;if(m=a.merge(v,(P=n())!=null?P:p),r(m,!0),x)return u()}).then(()=>{I?.(m,void 0),m=n(),i=!0,d.forEach(M=>M(m))}).catch(M=>{I?.(void 0,M)})};return s.persist={setOptions:w=>{a={...a,...w},w.storage&&(l=w.storage)},clearStorage:()=>{l?.removeItem(a.name)},getOptions:()=>a,rehydrate:()=>h(),hasHydrated:()=>i,onHydrate:w=>(c.add(w),()=>{c.delete(w)}),onFinishHydration:w=>(d.add(w),()=>{d.delete(w)})},a.skipHydration||h(),m||p},Zs=Ys,Qs=[{value:"jetbrains",label:"JetBrains Mono"},{value:"cascadia",label:"Cascadia Code"},{value:"consolas",label:"Consolas"},{value:"monospace",label:"System Monospace"}],Kr={jetbrains:'"JetBrains Mono", "Cascadia Code", Consolas, monospace',cascadia:'"Cascadia Code", "JetBrains Mono", Consolas, monospace',consolas:'Consolas, "Cascadia Code", "Courier New", monospace',monospace:"ui-monospace, SFMono-Regular, Menlo, Monaco, monospace"},se={theme:"dark",activeFile:"",fontSize:13,fontFamily:"jetbrains",tabSize:2,wordWrap:!0,lineNumbers:!0,minimap:!1,autoCloseBrackets:!0,autoIndent:!0,autoPreview:!0,previewDebounce:320,previewPresetId:Zt.id,previewWidth:Zt.width,previewHeight:Zt.height,fitPreview:!0,splitRatio:.5,panelHeight:190,panelOpen:!0,previewOpen:!0,panelTab:"console",consoleAutoScroll:!0,consolePreserveLogs:!1,mobileView:"editor"},ea=["console","problems","terminal"];function ct(e,t,r){return Math.min(r,Math.max(t,e))}function Qe(e){return typeof e=="number"&&Number.isFinite(e)?e:null}function Fe(e,t){return typeof e=="boolean"?e:t}function Gr(e){const t=e&&typeof e=="object"?e:{},r=It.find(_=>_.id===t.previewPresetId),n=Qe(t.previewWidth),s=Qe(t.previewHeight),a=Qe(t.splitRatio),i=Qe(t.panelHeight),c=Qe(t.previewDebounce),d=Qe(t.fontSize),l=Qe(t.tabSize),u=t.theme==="light"||t.theme==="dark"?t.theme:"dark",f=typeof t.activeFile=="string"&&t.activeFile.length>0?t.activeFile:"",p=ea.includes(t.panelTab)?t.panelTab:"console",m=Qs.some(_=>_.value===t.fontFamily)?t.fontFamily:"jetbrains",h=Fe(t.previewOpen,se.previewOpen),w=h&&t.mobileView==="preview"?"preview":"editor";return{theme:u,activeFile:f,fontSize:d!==null?ct(Math.round(d),10,24):se.fontSize,fontFamily:m,tabSize:l!==null&&[2,4,8].includes(Math.round(l))?Math.round(l):se.tabSize,wordWrap:Fe(t.wordWrap,se.wordWrap),lineNumbers:Fe(t.lineNumbers,se.lineNumbers),minimap:Fe(t.minimap,se.minimap),autoCloseBrackets:Fe(t.autoCloseBrackets,se.autoCloseBrackets),autoIndent:Fe(t.autoIndent,se.autoIndent),autoPreview:!0,previewDebounce:c!==null?ct(Math.round(c),150,1500):se.previewDebounce,previewPresetId:r?r.id:"custom",previewWidth:n!==null?ct(Math.round(n),240,2560):se.previewWidth,previewHeight:s!==null?ct(Math.round(s),240,1600):se.previewHeight,fitPreview:Fe(t.fitPreview,se.fitPreview),splitRatio:a!==null?ct(a,.25,.75):se.splitRatio,panelHeight:i!==null?ct(Math.round(i),120,520):se.panelHeight,panelOpen:Fe(t.panelOpen,se.panelOpen),previewOpen:h,panelTab:p,consoleAutoScroll:Fe(t.consoleAutoScroll,se.consoleAutoScroll),consolePreserveLogs:Fe(t.consolePreserveLogs,se.consolePreserveLogs),mobileView:w}}const Le=(()=>{try{if(typeof window>"u"||!window.localStorage)return null;const e="__cc_probe__";return window.localStorage.setItem(e,"1"),window.localStorage.removeItem(e),window.localStorage}catch{return null}})(),ta={getItem:e=>{try{return Le?.getItem(e)??null}catch{return null}},setItem:(e,t)=>{try{Le?.setItem(e,t)}catch{}},removeItem:e=>{try{Le?.removeItem(e)}catch{}}},ra={splitRatio:se.splitRatio,panelHeight:se.panelHeight,panelOpen:se.panelOpen,previewOpen:se.previewOpen,panelTab:se.panelTab,fitPreview:se.fitPreview},G=kt()(Zs(e=>({...se,update:t=>e(r=>({...r,...Gr({...r,...t})})),resetLayout:()=>e(t=>({...t,...ra})),resetPreferences:()=>e(t=>({...t,...se}))}),{name:"code-compiler:preferences:v1",version:1,storage:Mn(()=>ta),partialize:e=>{const{update:t,resetLayout:r,resetPreferences:n,...s}=e;return s},merge:(e,t)=>({...t,...Gr({...t,...e})})})),na=[".html",".htm",".css",".js",".mjs",".json",".md",".markdown"],sa=[".svg",".png",".jpg",".jpeg",".webp",".avif",".gif",".ico",".woff",".woff2",".ttf",".otf",".mp4",".webm",".mp3",".wav",".ogg",".m4a"],Vo=[...na,...sa],aa={".html":"html",".htm":"html",".css":"css",".js":"javascript",".mjs":"javascript",".json":"json",".md":"markdown",".markdown":"markdown"},ia={".svg":{category:"svg",mimeType:"image/svg+xml"},".png":{category:"image",mimeType:"image/png"},".jpg":{category:"image",mimeType:"image/jpeg"},".jpeg":{category:"image",mimeType:"image/jpeg"},".webp":{category:"image",mimeType:"image/webp"},".avif":{category:"image",mimeType:"image/avif"},".gif":{category:"image",mimeType:"image/gif"},".ico":{category:"image",mimeType:"image/x-icon"},".woff":{category:"font",mimeType:"font/woff"},".woff2":{category:"font",mimeType:"font/woff2"},".ttf":{category:"font",mimeType:"font/ttf"},".otf":{category:"font",mimeType:"font/otf"},".mp4":{category:"video",mimeType:"video/mp4"},".webm":{category:"video",mimeType:"video/webm"},".mp3":{category:"audio",mimeType:"audio/mpeg"},".wav":{category:"audio",mimeType:"audio/wav"},".ogg":{category:"audio",mimeType:"audio/ogg"},".m4a":{category:"audio",mimeType:"audio/mp4"}};class oe extends Error{constructor(t){super(t),this.name="ProjectPathError"}}const Tn=/[<>:"|?*]/;function Fn(e){for(let t=0;t<e.length;t+=1)if(e.charCodeAt(t)<=31)return!0;return!1}function Pe(e){if(typeof e!="string")throw new oe("A file path is required.");const t=e.trim().replace(/\\/g,"/");if(!t)throw new oe("A file path is required.");if(Fn(t)||Tn.test(t))throw new oe("The file path contains characters that are not allowed.");if(/^[a-z]:/i.test(t)||t.startsWith("/"))throw new oe("Absolute paths are not allowed.");if(t.endsWith("/"))throw new oe("A file name is required.");const r=[];for(const n of t.split("/"))if(!(!n||n===".")){if(n==="..")throw new oe("Parent folder references are not allowed.");r.push(n)}if(r.length===0)throw new oe("A file path is required.");return r.join("/")}function rt(e){const t=Ae(e),r=t.lastIndexOf(".");return r<=0?"":t.slice(r).toLowerCase()}function et(e){return aa[rt(e)]??null}function Xr(e){return ia[rt(e)]??null}function Ae(e){const t=e.replace(/\\/g,"/");return t.slice(t.lastIndexOf("/")+1)}function Cr(e){const t=e.replace(/\\/g,"/"),r=t.lastIndexOf("/");return r===-1?"":t.slice(0,r)}function mr(e,t){return e?t?`${e.replace(/\/+$/,"")}/${t.replace(/^\/+/,"")}`:e:t}function oa(e,t){if(!t(e))return e;const r=Cr(e),n=Ae(e),s=n.lastIndexOf("."),a=s>0?n.slice(0,s):n,i=s>0?n.slice(s):"";for(let c=2;c<1e4;c+=1){const d=mr(r,`${a}-${c}${i}`);if(!t(d))return d}throw new oe("Could not find an available file name.")}function ca(e){return e.split("/").map(t=>{if(!t)return"";try{return decodeURIComponent(t)}catch{return t}}).join("/")}function Ye(e,t){const r=e.trim();if(!r)return{kind:"empty"};if(r.startsWith("#"))return{kind:"fragment",hash:r};if(/^data:/i.test(r))return{kind:"data",url:r};if(/^blob:/i.test(r))return{kind:"blob",url:r};if(/^(?:javascript|vbscript):/i.test(r))return{kind:"unsafe",url:r};if(/^(?:https?:|mailto:|tel:|sms:|about:|\/\/)/i.test(r))return{kind:"external",url:r};if(/^[a-z][a-z0-9+.-]*:/i.test(r))return{kind:"unsafe",url:r};const n=r.indexOf("#"),s=n>=0?r.slice(n):"",a=n>=0?r.slice(0,n):r,i=a.indexOf("?"),c=i>=0?a.slice(i):"",d=(i>=0?a.slice(0,i):a).replace(/\\/g,"/");if(!d)return{kind:"local",path:t,query:c,hash:s,isDirectory:!1,isRoot:!1};const l=d==="/",u=d.endsWith("/"),f=ca(d),p=f.startsWith("/")?[]:Cr(t).split("/").filter(Boolean);for(const h of f.split("/"))if(!(!h||h==="."))if(h===".."){if(p.length===0)return{kind:"escaping",raw:r};p.pop()}else{if(Fn(h)||Tn.test(h))return{kind:"unsafe",url:r};p.push(h)}const m=p.join("/");return{kind:"local",path:m,query:c,hash:s,isDirectory:u||m==="",isRoot:l}}function Be(e,t){const r=Ye(e,t);return r.kind!=="local"?null:r.path.length>0?r.path:null}function Nr(e,t){const r=Ye(e,t);return r.kind!=="local"?null:{path:r.path,query:r.query,hash:r.hash,isDirectory:r.isDirectory}}const la=`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Code Compiler Demo</title>
  </head>
  <body>
    <main class="demo">
      <header class="demo__header">
        <p class="demo__eyebrow">Code Compiler</p>
        <h1>Build something small.</h1>
        <p class="demo__lede">
          Edit the project files. The preview updates as you type.
        </p>
      </header>

      <section class="counter" aria-labelledby="counter-label">
        <h2 id="counter-label">Interaction test</h2>
        <p class="counter__value" id="count" aria-live="polite">0</p>
        <div class="counter__actions">
          <button id="decrement" type="button">Decrease</button>
          <button id="increment" type="button">Increase</button>
        </div>
      </section>

      <p class="demo__hint">Resize the preview to test the responsive layout.</p>
    </main>

    <link rel="stylesheet" href="style.css" />
    <script src="script.js"><\/script>
  </body>
</html>
`,da=`:root {
  color-scheme: light;
  --surface: #f7f6f2;
  --panel: #ffffff;
  --ink: #242522;
  --muted: #6b6c66;
  --line: #d9d7cf;
  --accent: #9a6b2f;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  font-family: Inter, "Segoe UI", system-ui, sans-serif;
  color: var(--ink);
  background: var(--surface);
}

.demo {
  width: min(760px, 100%);
  margin: 0 auto;
  padding: clamp(24px, 6vw, 72px) clamp(18px, 4vw, 40px);
}

.demo__header {
  max-width: 520px;
}

.demo__eyebrow {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
}

h1 {
  margin: 0;
  font-size: clamp(28px, 6vw, 44px);
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.demo__lede {
  margin: 16px 0 0;
  font-size: 16px;
  line-height: 1.6;
  color: var(--muted);
}

.counter {
  margin-top: clamp(28px, 6vw, 48px);
  padding: 22px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--panel);
}

.counter h2 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.counter__value {
  margin: 12px 0 18px;
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 48px;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.counter__actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

button {
  min-height: 34px;
  padding: 6px 14px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: transparent;
  color: var(--ink);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

button:hover {
  border-color: var(--accent);
  color: var(--accent);
}

button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.demo__hint {
  margin-top: 20px;
  font-size: 12px;
  color: var(--muted);
}

@media (max-width: 560px) {
  .counter__value {
    font-size: 38px;
  }
}
`,ua=`const countOutput = document.querySelector("#count");
const incrementButton = document.querySelector("#increment");
const decrementButton = document.querySelector("#decrement");

let count = 0;

function render() {
  if (countOutput) {
    countOutput.textContent = String(count);
  }
}

incrementButton?.addEventListener("click", () => {
  count += 1;
  render();
  console.log("Count:", count);
});

decrementButton?.addEventListener("click", () => {
  count -= 1;
  render();
  console.log("Count:", count);
});

console.log("Code Compiler demo ready.");
`;let Jr=0;function ce(e="id"){return Jr+=1,`${e}-${Date.now().toString(36)}-${Jr.toString(36)}`}function pa(){return typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`cc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`}const Oe="default",$e=3,ee={html:"html",css:"css",js:"js"},lt={html:"index.html",css:"style.css",js:"script.js"};function Pt(e,t,r,n=Date.now()){const s=Pe(e),a=r??et(s);if(!a)throw new oe(`Unsupported file extension: ${rt(s)||"none"}.`);return{id:ce("file"),name:Ae(s),path:s,language:a,content:t,revision:1,createdAt:n,updatedAt:n}}function dt(e=Date.now(),t=Oe){const r={[ee.html]:{id:ee.html,name:lt.html,path:lt.html,language:"html",content:la,revision:1,createdAt:e,updatedAt:e},[ee.css]:{id:ee.css,name:lt.css,path:lt.css,language:"css",content:da,revision:1,createdAt:e,updatedAt:e},[ee.js]:{id:ee.js,name:lt.js,path:lt.js,language:"javascript",content:ua,revision:1,createdAt:e,updatedAt:e}};return{id:t,schemaVersion:$e,files:r,fileOrder:[ee.html,ee.css,ee.js],activeFileId:ee.html,entryFileId:ee.html,activeWebsitePageId:ee.html,updatedAt:e}}function _t(e=Date.now(),t=Oe){return{id:t,schemaVersion:$e,files:{},fileOrder:[],activeFileId:null,entryFileId:null,activeWebsitePageId:null,updatedAt:e}}function fa(e,t,r,n=Date.now(),s,a=Oe){const i=dt(n,a);return i.files[ee.html]={...i.files[ee.html],content:e},i.files[ee.css]={...i.files[ee.css],content:t},i.files[ee.js]={...i.files[ee.js],content:r},s&&i.files[s]&&(i.activeFileId=s),i}function gr(e){const t={};for(const r of e.fileOrder){const n=e.files[r];n&&(t[r]={...n})}for(const r of Object.values(e.files))t[r.id]||(t[r.id]={...r});return{id:e.id||Oe,schemaVersion:e.schemaVersion||$e,files:t,fileOrder:[...e.fileOrder],activeFileId:e.activeFileId,entryFileId:e.entryFileId,activeWebsitePageId:e.activeWebsitePageId,updatedAt:e.updatedAt}}function st(e){const t=new Set,r=[];for(const n of e.fileOrder){const s=e.files[n];!s||t.has(n)||(t.add(n),r.push(s))}for(const n of Object.values(e.files))t.has(n.id)||r.push(n);return r}function ha(e,t){return t?e.files[t]??null:null}function Ge(e,t){const r=t.replace(/\\/g,"/");for(const n of Object.values(e.files))if(n.path===r)return n;return null}function ma(e,t){const r=t.replace(/\\/g,"/");for(const n of Object.values(e))if(n.path===r)return n;return null}function $t(e,t,r){return!!(Ge(e,t)!==null||r&&ma(r,t)!==null)}function ut(e,t,r){return oa(t,n=>$t(e,n,r))}function vr(e){const t=e.filter(s=>s.language==="html");if(t.length===0)return null;const r=t.find(s=>s.path.toLowerCase()==="index.html");if(r)return r.id;const n=t.find(s=>s.path.toLowerCase()==="index.htm");return n?n.id:t[0].id}function ga(e){return st(e).filter(t=>t.language==="html")}function va(e,t,r){const n=Nr(t,r);if(!n)return null;const s=new Map;for(const u of Object.values(e.files))u.language==="html"&&s.set(u.path,u);if(!n.path)return{file:s.get("index.html")??s.get("index.htm")??(e.entryFileId?s.get(e.files[e.entryFileId]?.path??""):void 0)??null,requestedPath:"index.html",query:n.query,hash:n.hash};const a=s.get(n.path);if(a)return{file:a,requestedPath:n.path,query:n.query,hash:n.hash};const i=mr(n.path,"index.html"),c=mr(n.path,"index.htm"),d=`${n.path}/`,l=Object.values(e.files).some(u=>u.path.startsWith(d));if(n.isDirectory||l){const u=s.get(i)??s.get(c)??null;if(u)return{file:u,requestedPath:u.path,query:n.query,hash:n.hash}}return{file:null,requestedPath:n.isDirectory?i:n.path,query:n.query,hash:n.hash}}function ya(e){for(const t of Object.values(e.files))if(t.language==="html"&&(t.path==="404.html"||t.path==="404.htm"))return t;return null}function Rr(e){return st(e).length===3&&!!e.files[ee.html]&&!!e.files[ee.css]&&!!e.files[ee.js]}function Ke(e){const t=st({id:e.id||Oe,schemaVersion:e.schemaVersion||$e,files:e.files,fileOrder:e.fileOrder,activeFileId:e.activeFileId,entryFileId:e.entryFileId,activeWebsitePageId:e.activeWebsitePageId??null,updatedAt:e.updatedAt??Date.now()});if(t.length===0)return{id:e.id||Oe,schemaVersion:e.schemaVersion||$e,files:{},fileOrder:[],activeFileId:null,entryFileId:null,activeWebsitePageId:null,updatedAt:e.updatedAt??Date.now()};const r=new Set(t.map(p=>p.id)),n=t.map(p=>p.id),s=e.activeFileId&&r.has(e.activeFileId)?e.activeFileId:n[0],a=e.entryFileId?e.files[e.entryFileId]:void 0,i=a&&a.language==="html"&&r.has(a.id)?a.id:vr(t),c=e.activeWebsitePageId?e.files[e.activeWebsitePageId]:void 0,d=c&&c.language==="html"&&r.has(c.id)?c.id:i,l=e.id||Oe,u=e.schemaVersion||$e,f=e.updatedAt??Date.now();return l===e.id&&u===e.schemaVersion&&n.length===e.fileOrder.length&&n.every((p,m)=>e.fileOrder[m]===p)&&s===e.activeFileId&&i===e.entryFileId&&d===e.activeWebsitePageId?e:{id:l,schemaVersion:u,files:{...e.files},fileOrder:n,activeFileId:s,entryFileId:i,activeWebsitePageId:d,updatedAt:f}}const ba=new TextEncoder;function Je(e){let t=0;for(const r of Object.values(e.files))t+=ba.encode(r.content).length;return t}function yt(e){let t=0;for(const r of e)t+=Math.max(0,r.byteSize||0);return t}const wa="__CC_ASSET__:",Yr=12;function ka(e){const t=e.indexOf("#");return t<0?{base:e,fragment:""}:{base:e.slice(0,t),fragment:e.slice(t)}}function yr(e){const t=e.trim();return t.startsWith('"')&&t.endsWith('"')||t.startsWith("'")&&t.endsWith("'")?t.slice(1,-1):t}function Qt(e){return e.replace(/\\/g,"\\\\").replace(/"/g,'\\"')}function Ln(e,t,r,n,s){const a=yr(e),i=Ye(a,t);if(i.kind==="empty"||i.kind==="fragment"||i.kind==="external"||i.kind==="data"||i.kind==="blob")return{replacement:`url("${Qt(a)}")`,tokenized:!1};if(i.kind==="unsafe"||i.kind==="escaping"||!i.path)return s.push({referencingFile:t,missingPath:a}),{replacement:'url("data:,")',tokenized:!1};const{fragment:c}=ka(a),d=i.path;return r.has(d)?(n.add(d),{replacement:`url("${wa}${Qt(d)}${Qt(c)}")`,tokenized:!0}):(s.push({referencingFile:t,missingPath:d}),{replacement:'url("data:,")',tokenized:!1})}function Rt(e,t){const r=e[t];let n=t+1;for(;n<e.length;){const s=e[n];if(s==="\\"){n+=2;continue}if(s===r)return{end:n+1,value:e.slice(t,n+1)};n+=1}return{end:e.length,value:e.slice(t)}}function Mr(e,t){let r=t+1,n=1;for(;r<e.length;){const s=e[r];if(s==='"'||s==="'"){r=Rt(e,r).end;continue}if(s==="/"&&e[r+1]==="*"){const a=e.indexOf("*/",r+2);r=a===-1?e.length:a+2;continue}if(s==="(")n+=1;else if(s===")"&&(n-=1,n===0))return{end:r+1,inner:e.slice(t+1,r)};r+=1}return{end:e.length,inner:e.slice(t+1)}}function Ct(e,t,r){const n=new Set,s=[];let a=!1,i="",c=0;for(;c<e.length;){const d=e[c];if(d==="/"&&e[c+1]==="*"){const l=e.indexOf("*/",c+2),u=l===-1?e.length:l+2;i+=e.slice(c,u),c=u;continue}if(d==='"'||d==="'"){const l=Rt(e,c);i+=l.value,c=l.end;continue}if((d==="u"||d==="U")&&e.slice(c,c+4).toLowerCase()==="url("&&(c===0||!/[a-z0-9_-]/i.test(e[c-1]??""))){const l=Mr(e,c+3),u=Ln(l.inner,t,r,n,s);u.tokenized&&(a=!0),i+=u.replacement,c=l.end;continue}i+=d,c+=1}return{css:i,hasAssetTokens:a,referencedAssets:[...n],missingResources:s}}function xa(e){const t=e.slice(7).trim();if(!t)return null;if(t.toLowerCase().startsWith("url(")){const r=Mr(t,3),n=yr(r.inner),s=t.slice(r.end).replace(/;$/,"").trim();return{href:n,media:s}}if(t.startsWith('"')||t.startsWith("'")){const r=Rt(t,0),n=yr(r.value),s=t.slice(r.end).replace(/;$/,"").trim();return{href:n,media:s}}return null}function On(e,t,r,n,s,a,i,c,d,l){let u=!1,f="",p=0;for(;p<e.length;){const m=e[p];if(m==="/"&&e[p+1]==="*"){const h=e.indexOf("*/",p+2),w=h===-1?e.length:h+2;f+=e.slice(p,w),p=w;continue}if(m==='"'||m==="'"){const h=Rt(e,p);f+=h.value,p=h.end;continue}if(m==="@"&&e.slice(p,p+7).toLowerCase()==="@import"&&/\s/.test(e[p+7]??"")){let h=p+7;for(;h<e.length;){const I=e[h];if(I==='"'||I==="'"){h=Rt(e,h).end;continue}if(I==="/"&&e[h+1]==="*"){const M=e.indexOf("*/",h+2);h=M===-1?e.length:M+2;continue}if(I===";"||I==="{"){I===";"&&(h+=1);break}h+=1}const w=e.slice(p,h),_=xa(w);if(_){if(Ye(_.href,t).kind==="external"){f+=w,p=h;continue}const M=Be(_.href,t);if(!M){d.push({referencingFile:t,missingPath:_.href}),p=h;continue}if(s.has(M)){l.push(`Circular CSS @import detected: ${M} (from ${t}).`),p=h;continue}if(a>=Yr){l.push(`Maximum CSS @import depth (${Yr}) exceeded at ${M}.`),p=h;continue}const P=r.get(M);if(!P||P.language!=="css"){d.push({referencingFile:t,missingPath:M}),p=h;continue}c.add(P.id),s.add(M);const x=On(P.content,P.path,r,n,s,a+1,i,c,d,l);s.delete(M),x.hasAssetTokens&&(u=!0),_.media?f+=`@media ${_.media} {
${x.css}
}
`:f+=`${x.css}
`,p=h;continue}}if((m==="u"||m==="U")&&e.slice(p,p+4).toLowerCase()==="url("&&(p===0||!/[a-z0-9_-]/i.test(e[p-1]??""))){const h=Mr(e,p+3),w=Ln(h.inner,t,n,i,d);w.tokenized&&(u=!0),f+=w.replacement,p=h.end;continue}f+=m,p+=1}return{css:f,hasAssetTokens:u}}function br(e,t,r){const n=new Set,s=new Set([e.id]),a=[],i=[],c=new Set([e.path]),d=On(e.content,e.path,t,r,c,0,n,s,a,i);return{css:d.css,hasAssetTokens:d.hasAssetTokens,referencedAssets:[...n],dependencyFileIds:[...s],missingResources:a,warnings:i}}const Zr=/(?:^|[;\n\r{}])\s*(?:import(?:\s+[\s\S]*?\s+from\s*|\s*)|export\s+(?:\*(?:\s+as\s+[$\w]+)?|\{[^}]*\})\s+from\s*)(['"])([^'"]+)\1/gm;function $n(e){const t=[];let r;for(Zr.lastIndex=0;(r=Zr.exec(e))!==null;){const n=r[0],s=r[1],a=r[2],i=`${s}${a}${s}`,c=n.lastIndexOf(i);if(c===-1)continue;const d=r.index+c+1,l=d+a.length;t.push({start:d,end:l,specifier:a})}return t}function Tr(e,t){const r=new Set,n=new Set,s=[],a=new Set,i=[],c=[];function d(l){if(r.has(l.path))return;if(n.has(l.path)){c.push(`Circular ES module import detected at ${l.path}.`);return}n.add(l.path),a.add(l.id);const u=$n(l.content),f=[];for(const p of u){const m=Ye(p.specifier,l.path);if(m.kind==="external"||m.kind==="data"||m.kind==="blob")continue;const h=Be(p.specifier,l.path);if(!h){i.push({referencingFile:l.path,missingPath:p.specifier});continue}const w=t.get(h);if(!w||w.language!=="javascript"){i.push({referencingFile:l.path,missingPath:h});continue}d(w),f.push({start:p.start,end:p.end,resolvedPath:w.path})}n.delete(l.path),r.add(l.path),s.push({fileId:l.id,path:l.path,code:`${l.content}
//# sourceURL=${l.path}`,rewrites:f})}return d(e),{modules:s,dependencyFileIds:[...a],missingModules:i,warnings:c}}function ja(e,t,r){const n=$n(e),s=[],a=new Map,i=new Set,c=[],d=[];for(const l of n){const u=Ye(l.specifier,t);if(u.kind==="external"||u.kind==="data"||u.kind==="blob")continue;const f=Be(l.specifier,t);if(!f){c.push({referencingFile:t,missingPath:l.specifier});continue}const p=r.get(f);if(!p||p.language!=="javascript"){c.push({referencingFile:t,missingPath:f});continue}const m=Tr(p,r);for(const h of m.modules)a.has(h.path)||a.set(h.path,h);for(const h of m.dependencyFileIds)i.add(h);c.push(...m.missingModules),d.push(...m.warnings),s.push({start:l.start,end:l.end,resolvedPath:p.path})}return{rewrites:s,modules:[...a.values()],dependencyFileIds:[...i],missingModules:c,warnings:d}}const Sa="style.css",Qr="script.js";function Pa(e){const t=new Map;for(const r of Object.values(e.files))t.set(r.path,r);return t}function en(e){return/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(e.trim())}function wr(e,t){const r=new RegExp(`\\b${t}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,"i").exec(e);return r?r[1]??r[2]??null:null}function Aa(e){return wr(e,"type")}function Ea(e,t,r){const n=[],s=[],a=new Set,i=new Set,c=new Set;return{html:e.replace(/<link\b[^>]*>/gi,u=>{if(!/\brel\s*=\s*(?:"[^"]*\bstylesheet\b[^"]*"|'[^']*\bstylesheet\b[^']*')/i.test(u))return u;const f=wr(u,"href");if(!f||en(f))return u;const p=Be(f,t),m=p?r.get(p):null;return!m||m.language!=="css"?(p&&c.add(p),u):(a.has(m.id)||(a.add(m.id),n.push(m)),`<link rel="stylesheet" href="${Sa}">`)}).replace(/<script\b([^>]*)>/gi,u=>{const f=wr(u,"src");if(!f||en(f))return u;const p=Be(f,t),m=p?r.get(p):null;if(!m||m.language!=="javascript")return p&&c.add(p),u;i.has(m.id)||(i.add(m.id),s.push(m));const h=Aa(u);return h?`<script type="${h.replace(/"/g,"")}" src="${Qr}">`:`<script src="${Qr}">`}),styleFiles:n,scriptFiles:s,missingReferences:[...c]}}function _a(e,t={}){const r=st(e),n=Pa(e),s=new Set(Object.values(t).map(x=>x.path)),a=e.activeWebsitePageId??e.entryFileId,i=a?e.files[a]:void 0,c=e.entryFileId?e.files[e.entryFileId]:void 0,d=i?.language==="html"?i:c?.language==="html"?c:r.find(x=>x.language==="html")??null,l=[...r.filter(x=>x.language==="json").map(x=>`${x.id}:${x.revision}`),...Object.values(t).sort((x,v)=>x.path.localeCompare(v.path)).map(x=>`${x.id}:${x.path}:${x.revision}`)].join("|");if(!d)return{sources:{html:"",css:"",js:""},entryFileId:null,activeWebsitePageId:null,activeWebsitePagePath:null,scriptFileId:null,styleFileIds:[],scriptFileIds:[],stylesheets:[],missingReferences:[],unsupportedNotices:r.length>0?["No HTML entry page in workspace."]:[],dataSignature:l};const u=Ea(d.content,d.path,n),f=Rr(e),p=u.styleFiles.length>0?u.styleFiles:f&&e.files[ee.css]?[e.files[ee.css]]:[],m=u.scriptFiles.length>0?u.scriptFiles:f&&e.files[ee.js]?[e.files[ee.js]]:[],h=new Set,w=new Set(u.missingReferences),_=[];for(const x of p){const v=br(x,n,s);for(const E of v.dependencyFileIds)h.add(E);for(const E of v.missingResources)w.add(E.missingPath);_.push({entryFileId:x.id,path:x.path,dependencyFileIds:v.dependencyFileIds,css:v.css,hasAssetTokens:v.hasAssetTokens})}const I=new Set,M=[];for(const x of m){const v=Tr(x,n);for(const E of v.dependencyFileIds)I.add(E);for(const E of v.missingModules)w.add(E.missingPath);for(const E of v.modules)M.push(E.code)}const P=[];if(w.size>0){const x=[...w];P.push(`Unresolved local reference${x.length===1?"":"s"}: ${x.slice(0,4).join(", ")}${x.length>4?"…":""}.`)}return{sources:{html:d.content,css:_.map(x=>x.css).join(`

`),js:M.join(`

`)},entryFileId:e.entryFileId,activeWebsitePageId:d.id,activeWebsitePagePath:d.path,scriptFileId:m[0]?.id??null,styleFileIds:[...h],scriptFileIds:[...I],stylesheets:_,missingReferences:[...w],unsupportedNotices:P,dataSignature:l}}const Ia="code-compiler",xt="default",Ca=1,Ht=2,qe=3,Na=new TextEncoder;function Ra(e){if(!Array.isArray(e.files))return 0;let t=0;for(const r of e.files)r&&typeof r.content=="string"&&(t+=Na.encode(r.content).length);return t}function Ma(e){const t=Array.isArray(e.files)?e.files:[];return t.length===0?"Empty Workspace":t.length===3&&t.some(r=>r.path==="index.html")&&t.some(r=>r.path==="style.css")&&t.some(r=>r.path==="script.js")?"Starter Project":"Saved Project"}function tn(e,t=Date.now()){if(typeof e.html!="string"||typeof e.css!="string"||typeof e.js!="string")return null;const r=typeof e.updatedAt=="number"?e.updatedAt:t;return{id:typeof e.id=="string"&&e.id.length>0?e.id:xt,schemaVersion:Ht,updatedAt:r,fileOrder:["html","css","js"],activeFileId:"html",entryFileId:"html",activeWebsitePageId:"html",files:[{id:"html",name:"index.html",path:"index.html",language:"html",content:e.html,revision:1,createdAt:r,updatedAt:r},{id:"css",name:"style.css",path:"style.css",language:"css",content:e.css,revision:1,createdAt:r,updatedAt:r},{id:"js",name:"script.js",path:"script.js",language:"javascript",content:e.js,revision:1,createdAt:r,updatedAt:r}]}}function Fr(e,t=Date.now()){const r=typeof e.id=="string"&&e.id.length>0?e.id:xt,n=typeof e.updatedAt=="number"?e.updatedAt:t,s=Array.isArray(e.files)?e.files:[],a=s.reduce((i,c)=>typeof c?.createdAt=="number"&&c.createdAt<i?c.createdAt:i,n);return{id:r,name:Ma(e),createdAt:a,updatedAt:n,lastOpenedAt:n,fileCount:s.length,assetCount:0,estimatedByteSize:Ra(e),schemaVersion:qe}}class Ta extends ds{constructor(){super(Ia);Me(this,"projects");Me(this,"workspaces");Me(this,"assets");this.version(1).stores({workspaces:"id, updatedAt"}),this.version(2).stores({workspaces:"id, updatedAt"}).upgrade(async r=>{await r.table("workspaces").toCollection().modify(s=>{if(s.schemaVersion===Ht&&Array.isArray(s.files))return;const a=tn(s);a&&(s.files=a.files,s.fileOrder=a.fileOrder,s.activeFileId=a.activeFileId,s.entryFileId=a.entryFileId,s.activeWebsitePageId=a.activeWebsitePageId,s.schemaVersion=Ht,s.updatedAt=a.updatedAt,delete s.html,delete s.css,delete s.js)})}),this.version(3).stores({projects:"id, name, updatedAt, lastOpenedAt",workspaces:"id, updatedAt",assets:"id, projectId, [projectId+path]"}).upgrade(async r=>{const n=r.table("workspaces"),s=r.table("projects"),a=await n.toArray(),i=Date.now();for(const c of a){let d=c;if(Array.isArray(d.files))d.schemaVersion!==qe&&(d={...d,schemaVersion:qe},await n.put(d));else{const u=tn(d,i);if(!u)continue;d={...u,schemaVersion:qe},await n.put(d)}await s.get(d.id)||await s.put(Fr(d,i))}}),this.on("versionchange",()=>{this.close(),Nt===this&&(Nt=null)})}}let Nt=null;function ve(){try{return typeof indexedDB<"u"&&indexedDB!==null}catch{return!1}}function je(){if(!ve())throw new Error("IndexedDB is not available in this browser context.");return Nt||(Nt=new Ta),Nt}const Ue=new Map;function Ce(e){return{id:e.id,projectId:e.projectId,name:e.name,path:e.path,category:e.category,mimeType:e.mimeType,byteSize:e.byteSize,revision:e.revision,createdAt:e.createdAt,updatedAt:e.updatedAt}}function Vt(e){if(!e){Ue.clear();return}for(const[t,r]of Ue)r.projectId===e&&Ue.delete(t)}async function Dn(e){const t=new Map;for(const r of Ue.values())r.projectId===e&&t.set(r.id,Ce(r));if(ve())try{const r=await je().assets.where("projectId").equals(e).toArray();for(const n of r)t.set(n.id,Ce(n))}catch{}return[...t.values()].sort((r,n)=>r.path.localeCompare(n.path))}async function jt(e){const t=Ue.get(e);if(t)return t.blob;if(!ve())return null;try{return(await je().assets.get(e))?.blob??null}catch{return null}}async function rn(e){Ue.set(e.id,e),ve()&&await je().assets.put(e)}async function Dt(e){if(e.length!==0){for(const t of e)Ue.set(t.id,t);ve()&&await je().assets.bulkPut(e)}}async function Fa(e){Ue.delete(e),ve()&&await je().assets.delete(e)}async function La(e){Vt(e),ve()&&await je().assets.where("projectId").equals(e).delete()}async function nn(e,t){Vt(e);for(const n of t)Ue.set(n.id,n);if(!ve())return;const r=je();await r.transaction("rw",r.assets,async()=>{await r.assets.where("projectId").equals(e).delete(),t.length>0&&await r.assets.bulkPut(t)})}async function Oa(e,t,r=Date.now()){const n=await Dn(e);if(n.length===0)return[];const s=[];for(const a of n){const i=await jt(a.id);i&&s.push({...a,id:ce("asset"),projectId:t,createdAt:r,updatedAt:r,revision:1,blob:i.slice(0,i.size,i.type||a.mimeType)})}return await Dt(s),s.map(Ce)}const kr="code-compiler:active-project:v1",Wn="code-compiler:projects-initialized:v1",$a=new Set(["html","css","javascript","json","markdown"]);function Lr(){try{const e=Le?.getItem(kr);return e&&e.length>0?e:null}catch{return null}}function ft(e){try{if(!Le)return;e?Le.setItem(kr,e):Le.removeItem(kr)}catch{}}function Da(){try{return Le?.getItem(Wn)==="1"}catch{return!1}}function Kt(){try{Le?.setItem(Wn,"1")}catch{}}function Wa(){try{const e=Le?.getItem("code-compiler:preferences:v1");if(!e)return null;const r=JSON.parse(e)?.state?.activeFile;return typeof r=="string"&&r.length>0?r:null}catch{return null}}function za(e){if(!e||typeof e!="object")return!1;const t=e;return!(typeof t.id!="string"||t.id.length===0||typeof t.path!="string"||typeof t.content!="string"||typeof t.language!="string"||!$a.has(t.language))}function Ha(e){if(!Array.isArray(e))return[];const t=new Set,r=new Set,n=[],s=Date.now();for(const a of e){if(!za(a)||t.has(a.id))continue;let i;try{i=Pe(a.path)}catch{continue}if(r.has(i))continue;t.add(a.id),r.add(i);const c=typeof a.updatedAt=="number"?a.updatedAt:s;n.push({id:a.id,name:typeof a.name=="string"&&a.name.length>0?a.name:Ae(i),path:i,content:a.content,language:a.language,revision:typeof a.revision=="number"&&a.revision>0?a.revision:1,createdAt:typeof a.createdAt=="number"?a.createdAt:c,updatedAt:c})}return n}function zn(e){if(!Array.isArray(e.files))return null;const t=typeof e.updatedAt=="number"?e.updatedAt:Date.now(),r=e.id||xt;if(e.files.length===0)return _t(t,r);const n=Ha(e.files);if(n.length===0)return null;const s={};for(const c of n)s[c.id]=c;const a=Array.isArray(e.fileOrder)?e.fileOrder.filter(c=>typeof c=="string"&&s[c]):[],i=a.length>0?a:n.map(c=>c.id);for(const c of n)i.includes(c.id)||i.push(c.id);return Ke({id:r,schemaVersion:qe,files:s,fileOrder:i,activeFileId:typeof e.activeFileId=="string"?e.activeFileId:i[0],entryFileId:typeof e.entryFileId=="string"?e.entryFileId:null,activeWebsitePageId:typeof e.activeWebsitePageId=="string"?e.activeWebsitePageId:null,updatedAt:t})}function qa(e){if(typeof e.html!="string"||typeof e.css!="string"||typeof e.js!="string")return null;const t=typeof e.updatedAt=="number"?e.updatedAt:Date.now();return fa(e.html,e.css,e.js,t,Wa(),e.id||xt)}function Gt(e,t=Date.now()){const r=e.fileOrder.map(n=>e.files[n]).filter(n=>!!n);return{id:e.id||xt,files:r.map(n=>({...n})),fileOrder:[...e.fileOrder],activeFileId:e.activeFileId,entryFileId:e.entryFileId,activeWebsitePageId:e.activeWebsitePageId,updatedAt:t,schemaVersion:qe}}function bt(e){if(!e||typeof e!="object")return"unknown";const t=e.name??"",r=e.message??"";return t==="QuotaExceededError"||/quota/i.test(r)?"quota":t==="SecurityError"||/access to the Indexed Database API is denied|security/i.test(r)?"security":t==="VersionError"||/version|migration|upgrade/i.test(r)?"version":t==="InvalidStateError"||/not available|unavailable|closing|closed/i.test(r)?"unavailable":"unknown"}function ht(e){switch(bt(e)){case"quota":return"Browser storage quota is full. Free space in Manage Projects or export a ZIP backup.";case"security":return"IndexedDB access was denied by browser security or sandbox restrictions.";case"version":return"Database schema version mismatch. Export your current project as a ZIP backup.";case"unavailable":return"Local storage is unavailable in this browser context.";default:return e instanceof Error&&e.message?e.message:"An unknown storage error occurred."}}async function Ua(e=xt){if(!ve())return{status:"unavailable",message:"IndexedDB is not available in this browser.",errorKind:"unavailable"};try{const t=je(),r=await t.workspaces.get(e);if(!r)return{status:"empty"};if(typeof r.schemaVersion=="number"&&r.schemaVersion>qe)return{status:"invalid",message:"Saved workspace uses a newer storage format than this application supports.",errorKind:"version"};const n=typeof r.updatedAt=="number"?r.updatedAt:Date.now();if(r.schemaVersion===Ca||r.schemaVersion===void 0&&typeof r.html=="string"){const a=qa(r);if(!a)return{status:"invalid",message:"Saved workspace data is incomplete or uses an unsupported format.",errorKind:"version"};try{await t.workspaces.put(Gt(a,n))}catch{}return{status:"found",workspace:a,updatedAt:n,migrated:!0}}const s=zn(r);return s?{status:"found",workspace:s,updatedAt:n,migrated:r.schemaVersion===Ht}:{status:"invalid",message:"Saved workspace data is incomplete or uses an unsupported format.",errorKind:"version"}}catch(t){return{status:"unavailable",message:ht(t),errorKind:bt(t)}}}async function Te(){if(!ve())return[];const e=je(),t=await e.projects.toArray(),r=await e.workspaces.toArray(),n=new Map(t.map(a=>[a.id,a])),s=[];for(const a of r)if(!n.has(a.id)){const i=Fr(a);n.set(i.id,i),s.push(i)}return s.length>0&&await e.projects.bulkPut(s),[...n.values()].sort((a,i)=>i.lastOpenedAt-a.lastOpenedAt)}async function Ba(){if(!ve())return{status:"unavailable",message:"IndexedDB is not available in this browser.",errorKind:"unavailable"};try{const e=await Te();if(e.length===0)return{status:"empty"};const t=Lr(),r=(t?e.find(n=>n.id===t):void 0)??e[0];return await xr(r.id)}catch(e){return{status:"unavailable",message:ht(e),errorKind:bt(e)}}}async function xr(e){if(!ve())return{status:"unavailable",message:"IndexedDB is not available in this browser.",errorKind:"unavailable"};try{const t=je(),r=await Ua(e);if(r.status==="empty")return{status:"empty"};if(r.status==="invalid")return{status:"invalid",message:r.message,errorKind:r.errorKind??"version"};if(r.status==="unavailable")return{status:"unavailable",message:r.message,errorKind:r.errorKind??"unavailable"};const n=await Dn(e),s=Date.now();let a=await t.projects.get(e);return a?a={...a,lastOpenedAt:s,fileCount:r.workspace.fileOrder.length,assetCount:n.length,estimatedByteSize:Je(r.workspace)+yt(n)}:a={...Fr(Gt(r.workspace,r.updatedAt),s),assetCount:n.length,estimatedByteSize:Je(r.workspace)+yt(n)},await t.projects.put(a),ft(a.id),Kt(),{status:"found",project:a,workspace:r.workspace,assets:n,migrated:r.migrated}}catch(t){return{status:"unavailable",message:ht(t),errorKind:bt(t)}}}async function er(e,t,r,n){if(!ve())throw new Error("IndexedDB is not available. Source code cannot be saved locally.");const s=je(),a=Date.now(),i={...e,id:t.id,updatedAt:a,lastOpenedAt:n?.updateLastOpened?a:e.lastOpenedAt||a,fileCount:t.fileOrder.length,assetCount:r.length,estimatedByteSize:Je(t)+yt(r),schemaVersion:qe},c=Gt(t,a);return await s.transaction("rw",s.projects,s.workspaces,async()=>{await s.workspaces.put(c),await s.projects.put(i)}),Kt(),i}async function Va(e,t){const r=t.trim();if(!r)throw new Error("A project name is required.");if(!ve())return null;const n=je(),s=await n.projects.get(e);if(!s)return null;const a={...s,name:r,updatedAt:Date.now()};return await n.projects.put(a),a}async function Ka(e,t){if(!ve())throw new Error("IndexedDB is not available.");const r=je(),n=await r.workspaces.get(e),s=await r.projects.get(e);if(!n)return null;const a=zn(n);if(!a)return null;const i=Date.now(),c=ce("proj"),d=gr(a);d.id=c,d.updatedAt=i;const l=await Oa(e,c,i),u={id:c,name:t.trim()||`${s?.name??"Project"} Copy`,createdAt:i,updatedAt:i,lastOpenedAt:i,fileCount:d.fileOrder.length,assetCount:l.length,estimatedByteSize:Je(d)+yt(l),schemaVersion:qe};try{await r.transaction("rw",r.projects,r.workspaces,async()=>{await r.workspaces.put(Gt(d,i)),await r.projects.put(u)})}catch(f){throw await La(c).catch(()=>{}),f}return{project:u,workspace:d,assets:l}}async function Ga(e){if(Vt(e),!ve())return;const t=je();await t.transaction("rw",t.projects,t.workspaces,t.assets,async()=>{await t.assets.where("projectId").equals(e).delete(),await t.workspaces.delete(e),await t.projects.delete(e)}),Lr()===e&&ft(null)}async function Xa(){if(Vt(),ve()){const e=je();await e.transaction("rw",e.projects,e.workspaces,e.assets,async()=>{await e.assets.clear(),await e.workspaces.clear(),await e.projects.clear()})}ft(null),Kt()}class Ja{constructor(){Me(this,"hostUrls",new Map);Me(this,"runtimeDeliveries",new Map)}hostKey(t,r){return`${t}:${r}`}async acquireHostUrl(t){const r=this.hostKey(t.projectId,t.id),n=this.hostUrls.get(r);if(n&&n.revision===t.revision)return n.url;n&&(URL.revokeObjectURL(n.url),this.hostUrls.delete(r));const s=await jt(t.id);if(!s)return null;const a=URL.createObjectURL(s);return this.hostUrls.set(r,{projectId:t.projectId,assetId:t.id,path:t.path,revision:t.revision,url:a}),a}invalidateAsset(t,r){const n=this.hostKey(t,r),s=this.hostUrls.get(n);s&&(URL.revokeObjectURL(s.url),this.hostUrls.delete(n))}recordRuntimeDelivery(t,r,n){let s=this.runtimeDeliveries.get(r);(!s||s.projectId!==t)&&(s={projectId:t,instanceId:r,paths:new Map},this.runtimeDeliveries.set(r,s)),s.paths.set(n.path,n.revision)}releaseRuntimeInstance(t){this.runtimeDeliveries.delete(t)}cleanupProject(t){for(const[r,n]of this.hostUrls)n.projectId===t&&(URL.revokeObjectURL(n.url),this.hostUrls.delete(r));for(const[r,n]of this.runtimeDeliveries)n.projectId===t&&this.runtimeDeliveries.delete(r)}disposeAll(){for(const t of this.hostUrls.values())URL.revokeObjectURL(t.url);this.hostUrls.clear(),this.runtimeDeliveries.clear()}}const xe=new Ja,Ya="code-compiler-sync",Hn=ce("tab");let tr=null;function qn(){if(typeof BroadcastChannel>"u")return null;if(!tr)try{tr=new BroadcastChannel(Ya)}catch{return null}return tr}function rr(e){const t=qn();if(t)try{t.postMessage({...e,senderId:Hn})}catch{}}function Za(e){const t=qn();if(!t)return()=>{};const r=n=>{const s=n.data;!s||typeof s!="object"||s.senderId===Hn||(s.type==="project-deleted"&&typeof s.projectId=="string"?e({type:"project-deleted",projectId:s.projectId,senderId:String(s.senderId)}):s.type==="all-projects-deleted"?e({type:"all-projects-deleted",senderId:String(s.senderId)}):s.type==="project-saved"&&typeof s.projectId=="string"&&typeof s.updatedAt=="number"&&e({type:"project-saved",projectId:s.projectId,updatedAt:s.updatedAt,senderId:String(s.senderId)}))};return t.addEventListener("message",r),()=>t.removeEventListener("message",r)}const Qa=700;let Xe=null,wt=null;function nt(e){Xe!==null&&(e&&wt!==e||(window.clearTimeout(Xe),Xe=null,wt=null))}async function Tt(e){const t=O.getState(),r=e??t.workspace.id;return Xe!==null&&(!e||wt===e)&&(window.clearTimeout(Xe),Xe=null,wt=null),!t.persistenceEnabled||!t.activeProject||!r||t.workspace.id!==r?!0:t.saveNow({projectId:r})}function ei(e){const t=e.fileOrder.map(r=>{const n=e.files[r];return n?`${n.id}:${n.path}:${n.revision}:${n.content.length}`:r});return[e.id,e.activeFileId??"",e.entryFileId??"",e.activeWebsitePageId??"",e.updatedAt,...t].join("|")}function ti(){const e=O(a=>a.workspace),t=O(a=>a.activeProject?.id??null),r=O(a=>a.hydrated),n=g.useRef(""),s=g.useRef(null);g.useEffect(()=>{if(!r)return;const a=ei(e);if(s.current!==t){nt(),s.current=t,n.current=a;return}if(!t||a===n.current)return;n.current=a,nt();const i=t;return wt=i,Xe=window.setTimeout(()=>{Xe=null,wt=null;const c=O.getState();c.activeProject?.id===i&&c.saveNow({projectId:i})},Qa),()=>{nt(i)}},[e,t,r])}const qt=kt()(e=>({notifications:[],notify:(t,r)=>{const n=ce("toast");e(s=>({notifications:[...s.notifications,{id:n,kind:t,message:r}].slice(-4)})),typeof window<"u"&&window.setTimeout(()=>{qt.getState().dismiss(n)},t==="error"?6e3:3600)},dismiss:t=>e(r=>({notifications:r.notifications.filter(n=>n.id!==t)}))}));function fe(e,t){qt.getState().notify(e,t)}const ge=new Set,nr=new Map;let sn=null,an=0;function ri(e){const t=O.getState();if(e.type==="project-deleted"){ge.add(e.projectId),nt(e.projectId),t.refreshProjects(),t.activeProject?.id===e.projectId&&(O.setState({persistenceEnabled:!1,saveStatus:"error",saveError:"This project was deleted in another browser tab. Export a ZIP or save as a new project to keep your edits."}),fe("warning","Current project was deleted in another browser tab. Export a ZIP to keep your work."));return}if(e.type==="all-projects-deleted"){for(const r of t.projects)ge.add(r.id);t.activeProject&&ge.add(t.activeProject.id),nt(),t.activeProject?(O.setState({projects:[],persistenceEnabled:!1,saveStatus:"error",saveError:"Saved projects were cleared in another browser tab. Export a ZIP to keep this workspace."}),fe("warning","Saved projects were cleared in another tab. Export a ZIP to keep this workspace.")):O.setState({projects:[]});return}e.type==="project-saved"&&(t.refreshProjects(),t.activeProject?.id===e.projectId&&e.updatedAt>(t.lastSavedAt??0)&&e.updatedAt>an&&(an=e.updatedAt,fe("warning","This project was updated in another browser tab. Save or reopen to avoid overwriting newer edits.")))}let Ft=null;function Wt(e,t="Starter Project"){const r=e.updatedAt||Date.now();return{id:e.id,name:t,createdAt:r,updatedAt:r,lastOpenedAt:r,fileCount:e.fileOrder.length,assetCount:0,estimatedByteSize:Je(e),schemaVersion:$e}}function me(e){const t=e.activeWebsitePageId?e.files[e.activeWebsitePageId]:null;return t?{navigationHistory:[{fileId:t.id,path:t.path,query:"",hash:""}],navigationIndex:0,missingPageState:null,currentQuery:"",currentHash:""}:{navigationHistory:[],navigationIndex:-1,missingPageState:null,currentQuery:"",currentHash:""}}function Z(e,t){const r=_a(e,t);return{workspace:e,assets:t,previewBundle:r,sources:r.sources}}function Ie(e,t,r){return e?{...e,fileCount:t.fileOrder.length,assetCount:Object.keys(r).length,estimatedByteSize:Je(t)+yt(Object.values(r)),updatedAt:t.updatedAt}:null}function ni(e,t,r){const n=e.files[t];if(!n||n.content===r)return e;const s=Date.now();return{...e,updatedAt:s,files:{...e.files,[t]:{...n,content:r,revision:(n.revision||1)+1,updatedAt:s}}}}function sr(e){const t={};for(const r of e)t[r.id]=r;return t}const zt=dt(),Lt=Wt(zt),O=kt()((e,t)=>({activeProject:Lt,projects:[Lt],...Z(zt,{}),...me(zt),previewMode:"website",hydrated:!1,persistenceEnabled:!1,saveStatus:"loading",saveError:null,saveErrorKind:null,lastSavedAt:null,hydrate:()=>(sn||(sn=Za(ri)),Ft||(Ft=(async()=>{const r=await Ba();if(r.status==="found"){ge.delete(r.project.id);const n=sr(r.assets),s=Ke(r.workspace),a=await Te();e({activeProject:r.project,projects:a,...Z(s,n),...me(s),hydrated:!0,persistenceEnabled:!0,saveStatus:"saved",lastSavedAt:r.project.updatedAt,saveError:null,saveErrorKind:null});return}if(r.status==="empty"){if(Da()&&Lr()===null){const a=_t(Date.now(),"");e({activeProject:null,projects:[],...Z(a,{}),...me(a),hydrated:!0,persistenceEnabled:!0,saveStatus:"idle",saveError:null,saveErrorKind:null});return}const n=dt(Date.now(),Oe),s=Wt(n);ge.delete(s.id),e({activeProject:s,projects:[s],...Z(n,{}),...me(n),hydrated:!0,persistenceEnabled:!0,saveStatus:"idle",saveError:null,saveErrorKind:null}),await t().saveNow({explicit:!0});return}e({activeProject:Lt,projects:[Lt],...Z(dt(),{}),...me(zt),hydrated:!0,persistenceEnabled:!1,saveStatus:r.status==="invalid"?"error":"unavailable",saveError:r.status==="invalid"?`${r.message} Existing local code was left untouched. Export a backup before saving.`:r.message,saveErrorKind:r.errorKind})})(),Ft)),refreshProjects:async()=>{const r=await Te();return e({projects:r}),r},getFileById:r=>ha(t().workspace,r),getFileByPath:r=>{try{return Ge(t().workspace,Pe(r))}catch{return null}},getAssetById:r=>t().assets[r]??null,getAssetByPath:r=>{try{const n=Pe(r);return Object.values(t().assets).find(s=>s.path===n)??null}catch{return null}},setFileContent:(r,n)=>{const s=t(),a=ni(s.workspace,r,n);a!==s.workspace&&e({...Z(a,s.assets),activeProject:Ie(s.activeProject,a,s.assets)})},updateFileContent:(r,n)=>{t().setFileContent(r,n)},createFile:(r,n="")=>{const s=t(),a=Pe(r),i=et(a);if(!i)throw new oe(`Unsupported file extension: ${rt(a)||"none"}.`);if($t(s.workspace,a,s.assets))throw new oe("A file or asset with that path already exists.");const c=Date.now(),d=Pt(a,n,i,c),l=[...s.workspace.fileOrder,d.id],u=s.workspace.entryFileId?s.workspace.files[s.workspace.entryFileId]:void 0,f=u?.language==="html"?u.id:d.language==="html"?d.id:null,p=s.workspace.activeWebsitePageId?s.workspace.files[s.workspace.activeWebsitePageId]:void 0,m=p?.language==="html"?p.id:f,h={...s.workspace,files:{...s.workspace.files,[d.id]:d},fileOrder:l,activeFileId:d.id,entryFileId:f,activeWebsitePageId:m,updatedAt:c};let w={};return!p&&m===d.id&&(w=me(h)),e({...Z(h,s.assets),...w,previewMode:"website",activeProject:Ie(s.activeProject,h,s.assets)}),d},renameFile:(r,n)=>{const s=t(),a=s.workspace.files[r];if(!a)throw new oe("That file no longer exists.");const i=Pe(n),c=et(i);if(!c)throw new oe(`Unsupported file extension: ${rt(i)||"none"}.`);if(c!==a.language)throw new oe(`Cannot change file type from ${vt[a.language]} to ${vt[c]} during rename. Create a new file instead.`);if(i===a.path)return a;for(const p of Object.values(s.workspace.files))if(p.id!==r&&p.path===i)throw new oe("A file with that path already exists.");if(Object.values(s.assets).some(p=>p.path===i))throw new oe("An asset with that path already exists.");const d=Date.now(),l={...a,name:Ae(i),path:i,language:c,revision:(a.revision||1)+1,updatedAt:d},u={...s.workspace,files:{...s.workspace.files,[r]:l},updatedAt:d},f=s.navigationHistory.map(p=>p.fileId===r?{...p,path:l.path}:p);return e({...Z(u,s.assets),navigationHistory:f,previewMode:s.workspace.activeFileId===r&&l.language!=="markdown"?"website":s.previewMode,activeProject:Ie(s.activeProject,u,s.assets)}),l},duplicateFile:(r,n)=>{const s=t(),a=s.workspace.files[r];if(!a)return null;let i,c=a.language;if(n!==void 0){i=Pe(n);const m=et(i);if(!m)throw new oe(`Unsupported file extension: ${rt(i)||"none"}.`);if($t(s.workspace,i,s.assets))throw new oe("A file or asset with that path already exists.");c=m}else i=ut(s.workspace,a.path,s.assets);const d=Date.now(),l=Pt(i,a.content,c,d),u=s.workspace.fileOrder.indexOf(r),f=[...s.workspace.fileOrder];f.splice(u===-1?f.length:u+1,0,l.id);const p={...s.workspace,files:{...s.workspace.files,[l.id]:l},fileOrder:f,activeFileId:l.id,updatedAt:d};return e({...Z(p,s.assets),previewMode:"website",activeProject:Ie(s.activeProject,p,s.assets)}),l},deleteFile:r=>{const n=t();if(!n.workspace.files[r])return!1;const a={...n.workspace.files};delete a[r];const i=n.workspace.fileOrder.indexOf(r),c=n.workspace.fileOrder.filter(w=>w!==r);let d=n.workspace.activeFileId;if(d===r){const w=i>=0?Math.min(i,c.length-1):0;d=c[w]??null}const l=n.workspace.entryFileId===r?null:n.workspace.entryFileId,u=n.workspace.activeWebsitePageId===r?null:n.workspace.activeWebsitePageId,f=Ke({...n.workspace,files:a,fileOrder:c,activeFileId:d,entryFileId:l,activeWebsitePageId:u,updatedAt:Date.now()}),p=n.navigationHistory.filter(w=>w.fileId===null||!!f.files[w.fileId]),m=p.length>0?{navigationHistory:p,navigationIndex:Math.min(n.navigationIndex,p.length-1)}:me(f),h=f.activeFileId?f.files[f.activeFileId]:null;return e({...Z(f,n.assets),...m,missingPageState:null,previewMode:n.workspace.activeFileId===r||h?.language!=="markdown"?"website":n.previewMode,activeProject:Ie(n.activeProject,f,n.assets)}),!0},selectFile:r=>{const n=t(),s=n.workspace.files[r];if(s){if(s.language==="html"){const a=n.workspace.activeWebsitePageId!==r||n.missingPageState!==null,i={...n.workspace,activeFileId:r,activeWebsitePageId:r};if(a){const c={fileId:s.id,path:s.path,query:"",hash:""},d=n.navigationHistory.slice(0,n.navigationIndex+1),l=d[d.length-1];(!l||l.fileId!==s.id||l.missingRequestedPath)&&d.push(c),e({...Z(i,n.assets),navigationHistory:d,navigationIndex:d.length-1,missingPageState:null,currentQuery:"",currentHash:"",previewMode:"website"})}else(n.workspace.activeFileId!==r||n.previewMode!=="website")&&e({workspace:i,previewMode:"website"});return}n.workspace.activeFileId!==r&&e({workspace:{...n.workspace,activeFileId:r},previewMode:"website"})}},setActiveFile:r=>{t().selectFile(r)},setPreviewMode:r=>{const n=t();if(r==="markdown"){const s=n.workspace.activeFileId?n.workspace.files[n.workspace.activeFileId]:null;return!s||s.language!=="markdown"?!1:(e({previewMode:"markdown"}),!0)}return e({previewMode:"website"}),!0},openMarkdownDocument:r=>{const n=t(),s=n.workspace.files[r];return!s||s.language!=="markdown"?!1:(e({workspace:{...n.workspace,activeFileId:s.id},previewMode:"markdown"}),!0)},openWebsiteFromMarkdown:(r,n)=>{const s=t(),a=s.workspace.files[r];if(!a||a.language!=="html")return!1;const i=s.navigationHistory.slice(0,s.navigationIndex+1),c={fileId:a.id,path:a.path,query:n?.query??"",hash:n?.hash??""},d=i[i.length-1];return(!d||d.fileId!==a.id||d.hash!==c.hash||d.missingRequestedPath)&&i.push(c),e({...Z({...s.workspace,activeWebsitePageId:a.id},s.assets),navigationHistory:i,navigationIndex:i.length-1,missingPageState:null,currentQuery:c.query,currentHash:c.hash,previewMode:"website"}),!0},setEntryFile:r=>{const n=t(),s=n.workspace.files[r];if(!s||s.language!=="html")return!1;if(n.workspace.entryFileId===r&&n.workspace.activeWebsitePageId===r&&n.missingPageState===null)return!0;const a={...n.workspace,entryFileId:r,activeWebsitePageId:r,updatedAt:Date.now()},i=n.navigationHistory.slice(0,n.navigationIndex+1);return i.push({fileId:s.id,path:s.path,query:"",hash:""}),e({...Z(a,n.assets),navigationHistory:i,navigationIndex:i.length-1,missingPageState:null,currentQuery:"",currentHash:""}),!0},setActiveWebsitePage:r=>{const n=t();if(r===null)return n.workspace.activeWebsitePageId===null||e(Z({...n.workspace,activeWebsitePageId:null},n.assets)),!0;const s=n.workspace.files[r];if(!s||s.language!=="html")return!1;const a=n.navigationHistory.slice(0,n.navigationIndex+1),i=a[a.length-1];return(!i||i.fileId!==s.id||i.missingRequestedPath)&&a.push({fileId:s.id,path:s.path,query:"",hash:""}),e({...Z({...n.workspace,activeWebsitePageId:r},n.assets),navigationHistory:a,navigationIndex:a.length-1,missingPageState:null,currentQuery:"",currentHash:""}),!0},navigatePreview:(r,n)=>{const s=t(),a=s.workspace.activeWebsitePageId?s.workspace.files[s.workspace.activeWebsitePageId]:null,i=n?.fromPath??s.missingPageState?.fromPath??a?.path??"index.html",c=va(s.workspace,r,i);if(!c)return{status:"invalid"};if(c.file){const p=c.file,m={fileId:p.id,path:p.path,query:c.query,hash:c.hash},h=n?.replace?s.navigationHistory.slice(0,Math.max(0,s.navigationIndex)):s.navigationHistory.slice(0,s.navigationIndex+1);h.push(m);const w={...s.workspace,activeWebsitePageId:p.id};return e({...Z(w,s.assets),navigationHistory:h,navigationIndex:h.length-1,missingPageState:null,currentQuery:c.query,currentHash:c.hash}),{status:"navigated",path:p.path}}const d=ya(s.workspace),l={requestedPath:c.requestedPath,fromPath:i},u={fileId:d?.id??null,path:d?.path??c.requestedPath,query:c.query,hash:c.hash,missingRequestedPath:c.requestedPath,fromPath:i},f=n?.replace?s.navigationHistory.slice(0,Math.max(0,s.navigationIndex)):s.navigationHistory.slice(0,s.navigationIndex+1);if(f.push(u),d){const p={...s.workspace,activeWebsitePageId:d.id};e({...Z(p,s.assets),navigationHistory:f,navigationIndex:f.length-1,missingPageState:l,currentQuery:c.query,currentHash:c.hash})}else e({navigationHistory:f,navigationIndex:f.length-1,missingPageState:l,currentQuery:c.query,currentHash:c.hash});return{status:"missing",path:c.requestedPath}},navigateBack:()=>{const r=t();if(r.navigationIndex<=0)return!1;const n=r.navigationIndex-1,s=r.navigationHistory[n];if(!s)return!1;if(s.missingRequestedPath&&!s.fileId)return e({navigationIndex:n,missingPageState:{requestedPath:s.missingRequestedPath,fromPath:s.fromPath??"index.html"},currentQuery:s.query,currentHash:s.hash}),!0;const a=s.fileId?r.workspace.files[s.fileId]:null;if(!a)return!1;const i={...r.workspace,activeWebsitePageId:a.id};return e({...Z(i,r.assets),navigationIndex:n,missingPageState:s.missingRequestedPath?{requestedPath:s.missingRequestedPath,fromPath:s.fromPath??"index.html"}:null,currentQuery:s.query,currentHash:s.hash}),!0},navigateForward:()=>{const r=t();if(r.navigationIndex>=r.navigationHistory.length-1)return!1;const n=r.navigationIndex+1,s=r.navigationHistory[n];if(!s)return!1;if(s.missingRequestedPath&&!s.fileId)return e({navigationIndex:n,missingPageState:{requestedPath:s.missingRequestedPath,fromPath:s.fromPath??"index.html"},currentQuery:s.query,currentHash:s.hash}),!0;const a=s.fileId?r.workspace.files[s.fileId]:null;if(!a)return!1;const i={...r.workspace,activeWebsitePageId:a.id};return e({...Z(i,r.assets),navigationIndex:n,missingPageState:s.missingRequestedPath?{requestedPath:s.missingRequestedPath,fromPath:s.fromPath??"index.html"}:null,currentQuery:s.query,currentHash:s.hash}),!0},navigateHome:()=>{const r=t(),n=r.workspace.entryFileId;return!n||!r.workspace.files[n]?!1:t().setActiveWebsitePage(n)},addAssets:async(r,n)=>{const s=t(),a=s.workspace.id,i=n?.conflict??"overwrite",c=Date.now(),d={...s.assets},l=[];let u=0,f=0,p=0,m=0;for(const h of r){let w;try{w=Pe(h.path)}catch{p+=1;continue}if(Ge(s.workspace,w)){p+=1;continue}const _=Object.values(d).find(P=>P.path===w);if(_){if(i==="skip"){p+=1;continue}if(i==="rename"){const x=ut(s.workspace,w,d),v=ce("asset"),E={id:v,projectId:a,name:Ae(x),path:x,category:h.category,mimeType:h.mimeType,byteSize:h.byteSize,revision:1,createdAt:c,updatedAt:c,blob:h.blob};d[v]=Ce(E),l.push(E),m+=1,u+=1;continue}const P={..._,category:h.category,mimeType:h.mimeType,byteSize:h.byteSize,revision:_.revision+1,updatedAt:c,blob:h.blob};d[_.id]=Ce(P),l.push(P),xe.invalidateAsset(a,_.id),f+=1;continue}const I=ce("asset"),M={id:I,projectId:a,name:Ae(w),path:w,category:h.category,mimeType:h.mimeType,byteSize:h.byteSize,revision:1,createdAt:c,updatedAt:c,blob:h.blob};d[I]=Ce(M),l.push(M),u+=1}return await Dt(l),e({...Z(s.workspace,d),activeProject:Ie(s.activeProject,s.workspace,d)}),await t().saveNow(),{added:u,updated:f,skipped:p,renamed:m}},replaceAssetFile:async(r,n)=>{const s=t(),a=s.assets[r];if(!a)return null;const i=Xr(n.name),c=Date.now(),d={...a,mimeType:i?.mimeType??a.mimeType,byteSize:n.size,revision:a.revision+1,updatedAt:c,blob:n};await rn(d),xe.invalidateAsset(a.projectId,a.id);const l={...s.assets,[r]:Ce(d)};return e({...Z(s.workspace,l),activeProject:Ie(s.activeProject,s.workspace,l)}),await t().saveNow(),l[r]},renameAsset:async(r,n)=>{const s=t(),a=s.assets[r];if(!a)throw new oe("That asset no longer exists.");const i=Pe(n),c=Xr(i);if(!c)throw new oe(`Unsupported asset extension: ${rt(i)||"none"}.`);if(c.category!==a.category)throw new oe("Cannot change asset category during rename.");if(i===a.path)return a;if($t(s.workspace,i,s.assets))throw new oe("A file or asset with that path already exists.");const d=await jt(r);if(!d)throw new Error("Asset data could not be loaded.");const l=Date.now(),u={...a,name:Ae(i),path:i,mimeType:c.mimeType,revision:a.revision+1,updatedAt:l,blob:d};await rn(u),xe.invalidateAsset(a.projectId,a.id);const f={...s.assets,[r]:Ce(u)};return e({...Z(s.workspace,f),activeProject:Ie(s.activeProject,s.workspace,f)}),await t().saveNow(),f[r]},deleteAsset:async r=>{const n=t(),s=n.assets[r];if(!s)return!1;await Fa(r),xe.invalidateAsset(s.projectId,r);const a={...n.assets};return delete a[r],e({...Z(n.workspace,a),activeProject:Ie(n.activeProject,n.workspace,a)}),await t().saveNow(),!0},mergeProject:(r,n={conflict:"skip"})=>t().applyImport(r,{...n,mode:"merge"}),replaceProject:(r,n={conflict:"overwrite"})=>t().applyImport(r,{...n,mode:"replace"}),applyImport:(r,n,s=[])=>{const a=t();if(n.mode==="new-project")return(async()=>{await Tt(a.workspace.id);const y=Date.now(),T=ce("proj"),j=n.projectName?.trim()||"Imported Project",F={},C=[],D=new Map;let L=0,W=0;for(const z of r){let U,Y=z.language;try{U=Pe(z.path),Y=et(U)??Y}catch{W+=1;continue}if(D.has(U)){W+=1;continue}const X=Pt(U,z.content,Y,y);F[X.id]=X,C.push(X.id),D.set(X.path,X),L+=1}const R=[],q={},K=new Set;for(const z of s){let U;try{U=Pe(z.path)}catch{W+=1;continue}if(D.has(U)||K.has(U)){W+=1;continue}K.add(U);const Y=ce("asset"),X={id:Y,projectId:T,name:Ae(U),path:U,category:z.category,mimeType:z.mimeType,byteSize:z.byteSize,revision:1,createdAt:y,updatedAt:y,blob:z.blob};R.push(X),q[Y]=Ce(X),L+=1}const N=C.map(z=>F[z]).filter(Boolean);let $=null;n.entryPath&&($=N.find(z=>z.path===n.entryPath&&z.language==="html")?.id??null),$||($=vr(N));const k=$??C[0]??null,V=Ke({id:T,schemaVersion:$e,files:F,fileOrder:C,activeFileId:k,entryFileId:$,activeWebsitePageId:$,updatedAt:y}),J=Object.values(q),B={id:T,name:j,createdAt:y,updatedAt:y,lastOpenedAt:y,fileCount:V.fileOrder.length,assetCount:J.length,estimatedByteSize:Je(V)+yt(J),schemaVersion:$e};ge.delete(T),a.activeProject&&xe.cleanupProject(a.activeProject.id);try{await Dt(R);const z=await er(B,V,J,{updateLastOpened:!0});ft(z.id);const U=await Te();e({activeProject:z,projects:U,...Z(V,q),...me(V),previewMode:"website",persistenceEnabled:!0,saveStatus:"saved",saveError:null,saveErrorKind:null,lastSavedAt:z.updatedAt})}catch(z){e({activeProject:B,...Z(V,q),...me(V),previewMode:"website",saveStatus:"error",saveError:ht(z),saveErrorKind:bt(z)})}return{added:L,updated:0,skipped:W,renamed:0}})();const i=Date.now(),c=n.mode==="replace",d=a.workspace.id||Oe,l=c?{}:{...a.workspace.files},u=c?[]:[...a.workspace.fileOrder],f=c?{}:{...a.assets};let p=0,m=0,h=0,w=0;const _=new Map;for(const y of Object.values(l))_.set(y.path,y);for(const y of r){let T,j=y.language;try{T=Pe(y.path),j=et(T)??j}catch{h+=1;continue}const F=_.get(T);if(F){const D=n.conflictDecisions?.[T]??n.conflict;if(D==="skip"){h+=1;continue}if(D==="rename"){const L=ut({...a.workspace,files:l},T,f),W=Pt(L,y.content,j,i);l[W.id]=W,u.push(W.id),_.set(W.path,W),w+=1,p+=1;continue}l[F.id]={...F,content:y.content,language:j,revision:(F.revision||1)+1,updatedAt:i},m+=1;continue}const C=Pt(T,y.content,j,i);l[C.id]=C,u.push(C.id),_.set(C.path,C),p+=1}const I=[];for(const y of s){let T;try{T=Pe(y.path)}catch{h+=1;continue}if(_.has(T)){h+=1;continue}const j=Object.values(f).find(D=>D.path===T);if(j){const D=n.conflictDecisions?.[T]??n.conflict;if(D==="skip"){h+=1;continue}if(D==="rename"){const W=ut({...a.workspace,files:l},T,f),R=ce("asset"),q={id:R,projectId:d,name:Ae(W),path:W,category:y.category,mimeType:y.mimeType,byteSize:y.byteSize,revision:1,createdAt:i,updatedAt:i,blob:y.blob};f[R]=Ce(q),I.push(q),w+=1,p+=1;continue}const L={...j,category:y.category,mimeType:y.mimeType,byteSize:y.byteSize,revision:j.revision+1,updatedAt:i,blob:y.blob};f[j.id]=Ce(L),I.push(L),xe.invalidateAsset(d,j.id),m+=1;continue}const F=ce("asset"),C={id:F,projectId:d,name:Ae(T),path:T,category:y.category,mimeType:y.mimeType,byteSize:y.byteSize,revision:1,createdAt:i,updatedAt:i,blob:y.blob};f[F]=Ce(C),I.push(C),p+=1}if(_.size===0&&Object.keys(f).length===0&&!c)return{added:p,updated:m,skipped:h,renamed:w};const M=u.map(y=>l[y]).filter(y=>!!y),P=n.entryPath??null;let x=null;if(P){for(const y of M)if(y.path===P&&y.language==="html"){x=y.id;break}}if(!x){const y=n.mode==="merge"&&a.workspace.entryFileId?l[a.workspace.entryFileId]:void 0;y&&y.language==="html"&&u.includes(y.id)?x=y.id:x=vr(M)}const v=n.mode==="merge"&&a.workspace.activeFileId&&u.includes(a.workspace.activeFileId)?a.workspace.activeFileId:x??u[0]??null,E=Ke({...a.workspace,id:d,files:l,fileOrder:u,activeFileId:v,entryFileId:x,activeWebsitePageId:x,updatedAt:i});c?(xe.cleanupProject(d),nn(d,I)):I.length>0&&Dt(I);const S=a.activeProject??Wt(E,n.projectName||"Saved Project");return e({...Z(E,f),...me(E),previewMode:"website",activeProject:Ie(S,E,f)}),{added:p,updated:m,skipped:h,renamed:w}},createNewProject:async({name:r,template:n})=>{const s=t();if(s.activeProject&&!await Tt(s.activeProject.id)&&s.persistenceEnabled)return{ok:!1,error:s.saveError??"Could not save the current project before switching."};const a=Date.now(),i=ce("proj"),c=r.trim()||"Untitled Project",d=n==="blank"?_t(a,i):dt(a,i),l={id:i,name:c,createdAt:a,updatedAt:a,lastOpenedAt:a,fileCount:d.fileOrder.length,assetCount:0,estimatedByteSize:Je(d),schemaVersion:$e};ge.delete(i),s.activeProject&&xe.cleanupProject(s.activeProject.id);try{const u=await er(l,d,[],{updateLastOpened:!0});ft(u.id);const f=await Te();return e({activeProject:u,projects:f,...Z(d,{}),...me(d),previewMode:"website",persistenceEnabled:!0,saveStatus:"saved",saveError:null,saveErrorKind:null,lastSavedAt:u.updatedAt}),{ok:!0}}catch(u){return{ok:!1,error:ht(u)}}},openProject:async r=>{const n=t();if(n.activeProject&&n.activeProject.id===r)return{ok:!0};if(n.activeProject&&!await Tt(n.activeProject.id)&&n.persistenceEnabled)return{ok:!1,error:n.saveError??"Could not save the current project before switching."};const s=await xr(r);if(s.status!=="found")return{ok:!1,error:s.status==="empty"?"Project not found.":s.message};n.activeProject&&xe.cleanupProject(n.activeProject.id),ge.delete(s.project.id);const a=sr(s.assets),i=Ke(s.workspace),c=await Te();return e({activeProject:s.project,projects:c,...Z(i,a),...me(i),previewMode:"website",persistenceEnabled:!0,saveStatus:"saved",saveError:null,saveErrorKind:null,lastSavedAt:s.project.updatedAt}),{ok:!0}},renameProject:async(r,n)=>{const s=await Va(r,n);if(!s)return!1;const a=t(),i=await Te();return e({projects:i,activeProject:a.activeProject?.id===r?{...a.activeProject,name:s.name,updatedAt:s.updatedAt}:a.activeProject}),!0},duplicateProject:async(r,n)=>{t().activeProject?.id===r&&await Tt(r);const a=await Ka(r,n);if(!a)return null;const i=await Te();return e({projects:i}),a.project},deleteProject:async r=>{ge.add(r),nt(r),xe.cleanupProject(r),await Ga(r),rr({type:"project-deleted",projectId:r});const n=t(),s=await Te();if(n.activeProject?.id!==r)return e({projects:s}),!0;if(s.length>0){const i=s[0],c=await xr(i.id);if(c.status==="found"){ge.delete(c.project.id);const d=sr(c.assets),l=Ke(c.workspace);return e({activeProject:c.project,projects:await Te(),...Z(l,d),...me(l),previewMode:"website",saveStatus:"saved",saveError:null,saveErrorKind:null,lastSavedAt:c.project.updatedAt}),!0}}const a=_t(Date.now(),"");return ft(null),Kt(),e({activeProject:null,projects:s,...Z(a,{}),...me(a),previewMode:"website",saveStatus:"idle",saveError:null,saveErrorKind:null,lastSavedAt:null}),!0},deleteAllProjects:async()=>{const r=t();for(const s of r.projects)ge.add(s.id);r.activeProject&&ge.add(r.activeProject.id),nt(),xe.disposeAll(),await Xa(),rr({type:"all-projects-deleted"});const n=_t(Date.now(),"");return e({activeProject:null,projects:[],...Z(n,{}),...me(n),previewMode:"website",saveStatus:"idle",saveError:null,saveErrorKind:null,lastSavedAt:null}),!0},setWorkspace:r=>{const n=t(),s=Ke(gr(r));e({...Z(s,n.assets),...me(s),previewMode:"website",activeProject:Ie(n.activeProject,s,n.assets)})},resetWorkspace:async()=>{const r=t(),n=r.activeProject?.id??r.workspace.id??Oe;ge.delete(n),xe.cleanupProject(n),await nn(n,[]);const s=dt(Date.now(),n),a=r.activeProject?Ie(r.activeProject,s,{}):Wt(s);e({activeProject:a,...Z(s,{}),...me(s),previewMode:"website",saveStatus:r.persistenceEnabled?"saving":r.saveStatus}),await t().saveNow({explicit:!0,projectId:n})},saveNow:async r=>{const n=t(),s=r?.projectId??n.workspace.id;if(!s||!n.activeProject||ge.has(s)||n.workspace.id!==s||!n.persistenceEnabled&&!r?.explicit)return!1;const a=(nr.get(s)??0)+1;nr.set(s,a);const i=gr(n.workspace),c={...n.activeProject},d=Object.values(n.assets);e({saveStatus:"saving",saveError:null,saveErrorKind:null});try{const l=await er(c,i,d,{updateLastOpened:!1}),u=t();if(ge.has(s)||u.workspace.id!==s||nr.get(s)!==a)return!0;const f=await Te(),p=t();return ge.has(s)||p.workspace.id!==s||(e({activeProject:l,projects:f,saveStatus:"saved",lastSavedAt:l.updatedAt,persistenceEnabled:!0,saveError:null,saveErrorKind:null}),rr({type:"project-saved",projectId:s,updatedAt:l.updatedAt})),!0}catch(l){const u=t();if(ge.has(s)||u.workspace.id!==s)return!1;const f=bt(l);return e({saveStatus:f==="security"||f==="unavailable"?"unavailable":"error",saveError:ht(l),saveErrorKind:f}),!1}}})),si={loading:"Loading",saved:"Saved locally",saving:"Saving",error:"Save failed",unavailable:"Storage unavailable",idle:"Not saved yet"};function ai({onOpenShortcuts:e,onOpenProjects:t}){const r=O(w=>w.saveStatus),n=O(w=>w.saveError),s=O(w=>w.saveErrorKind),a=O(w=>w.activeProject),i=O(w=>w.workspace),c=pt(w=>w.position),d=he(Nn),l=he(Rn),u=G(w=>w.update),f=i.activeFileId?i.files[i.activeFileId]??null:null,p=f?vt[f.language]:"No file",m=f?new TextEncoder().encode(f.content).length:0,h=r==="error"&&s==="quota"?"Quota exceeded":r==="unavailable"&&s==="security"?"Storage blocked":si[r];return o.jsxs("footer",{className:"statusbar","aria-label":"Status bar",children:[o.jsxs("div",{className:"statusbar__group",children:[o.jsxs("button",{type:"button",className:"statusbar__item statusbar__item--button","data-tone":r==="error"?"error":r==="saved"?"success":r==="unavailable"?"warning":void 0,title:n??"Manage saved projects and storage",onClick:()=>t?.(),children:[r==="saving"||r==="loading"?o.jsx(Ts,{size:11,strokeWidth:2,"aria-hidden":"true"}):r==="error"||r==="unavailable"?o.jsx(gt,{size:11,strokeWidth:2,"aria-hidden":"true"}):o.jsx(Er,{size:11,strokeWidth:2,"aria-hidden":"true"}),h]}),a?o.jsxs(o.Fragment,{children:[o.jsx("span",{className:"statusbar__separator statusbar__item--optional","aria-hidden":"true"}),o.jsx("span",{className:"statusbar__item statusbar__item--secondary statusbar__item--optional",children:a.name})]}):null]}),o.jsxs("div",{className:"statusbar__group statusbar__group--right",children:[o.jsxs("span",{className:"statusbar__item statusbar__item--secondary",children:["Ln ",c.line,", Col ",c.column]}),o.jsx("span",{className:"statusbar__separator","aria-hidden":"true"}),o.jsx("span",{className:"statusbar__item",title:f?.path,children:p}),o.jsx("span",{className:"statusbar__separator","aria-hidden":"true"}),o.jsxs("span",{className:"statusbar__item statusbar__item--secondary",children:[m.toLocaleString()," B"]}),o.jsxs("button",{type:"button",className:"statusbar__item statusbar__item--button","data-tone":d>0?"error":l>0?"warning":void 0,"aria-label":`Show problems: ${d} errors, ${l} warnings`,onClick:()=>u({panelOpen:!0,panelTab:"problems"}),children:[o.jsx(jn,{size:11,strokeWidth:2,"aria-hidden":"true"}),d," error",d===1?"":"s"," · ",l," warning",l===1?"":"s"]}),o.jsx("span",{className:"statusbar__separator","aria-hidden":"true"}),o.jsxs("button",{type:"button",className:"statusbar__item statusbar__item--button statusbar__item--optional","aria-label":"Show keyboard shortcuts",onClick:e,children:[o.jsx(An,{size:11,strokeWidth:2,"aria-hidden":"true"}),"Shortcuts"]}),o.jsx("span",{className:"statusbar__separator statusbar__item--optional","aria-hidden":"true"}),o.jsxs("span",{className:"statusbar__item statusbar__item--secondary statusbar__item--optional",title:`Code Compiler v${fr}`,children:["v",fr,""]})]})]})}const ii={info:Ir,success:Er,warning:gt,error:_r};function oi(){const e=qt(r=>r.notifications),t=qt(r=>r.dismiss);return e.length===0?null:o.jsx("div",{className:"toast-stack","aria-live":"polite","aria-atomic":"false",children:e.map(r=>{const n=ii[r.kind];return o.jsxs("div",{className:"toast","data-kind":r.kind,role:"status",children:[o.jsx("span",{className:"toast__icon","aria-hidden":"true",children:o.jsx(n,{size:13,strokeWidth:1.8})}),o.jsx("span",{className:"toast__message",children:r.message}),o.jsx("button",{type:"button",className:"toast__dismiss","aria-label":"Dismiss notification",onClick:()=>t(r.id),children:o.jsx(Cn,{size:11,strokeWidth:2})})]},r.id)})})}function ar(e,t="system"){return{id:`sys-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`,level:t,args:[{text:e}],timestamp:Date.now(),origin:"system"}}const ie=kt()(e=>({status:"starting",revision:0,logs:[],restartNonce:0,lastError:null,lastWarning:null,setStatus:t=>e({status:t}),setRevision:t=>e({revision:t}),beginRun:(t,r)=>e(n=>{const s=r.preserveLogs?[...n.logs,ar(`Preview reloaded (revision ${t}).`)]:[ar("Preview started.")];return{revision:t,logs:s.slice(-500),status:"updating",lastError:null,lastWarning:null}}),addLog:t=>e(r=>{if(t.level==="warn"&&t.origin==="system"){const n=t.args.map(a=>a.text).join(" "),s=r.logs.findIndex(a=>a.level==="warn"&&a.origin==="system"&&a.args.map(i=>i.text).join(" ")===n&&(a.stack??"")===(t.stack??""));if(s!==-1){const a=[...r.logs],i=a[s];return a[s]={...i,timestamp:t.timestamp,repeatCount:(i.repeatCount??1)+1},{logs:a}}}return{logs:[...r.logs,t].slice(-500)}}),addSystemLog:(t,r="system")=>e(n=>{if(r==="warn"){const s=n.logs.findIndex(a=>a.level==="warn"&&a.origin==="system"&&a.args.length===1&&a.args[0]?.text===t&&!a.stack);if(s!==-1){const a=[...n.logs],i=a[s];return a[s]={...i,timestamp:Date.now(),repeatCount:(i.repeatCount??1)+1},{logs:a}}}return{logs:[...n.logs,ar(t,r)].slice(-500)}}),clearLogs:()=>e({logs:[]}),requestRestart:()=>e(t=>({restartNonce:t.restartNonce+1})),setLastError:t=>e({lastError:t}),setLastWarning:t=>e({lastWarning:t})})),ci=4e3,li=24;function Un(e,t,r){const n=typeof e=="string"?{instanceId:e,revision:0,restoreScroll:{x:0,y:0},currentPagePath:"index.html",knownAssetPaths:[],referencedAssets:[],moduleUnits:[],scriptMounts:{},restoreHash:"",metaRefresh:null}:e,s=JSON.stringify(n.instanceId),a=Number.isFinite(n.revision)?Math.floor(n.revision):0,i=Number.isFinite(n.restoreScroll.x)?Math.max(0,Math.floor(n.restoreScroll.x)):0,c=Number.isFinite(n.restoreScroll.y)?Math.max(0,Math.floor(n.restoreScroll.y)):0,d=JSON.stringify(n.currentPagePath||"index.html"),l=JSON.stringify(n.knownAssetPaths||[]),u=JSON.stringify(n.referencedAssets||[]),f=JSON.stringify(n.moduleUnits||[]),p=JSON.stringify(n.scriptMounts||{}),m=JSON.stringify(n.restoreHash||""),h=JSON.stringify(n.metaRefresh||null);return`(function () {
  "use strict";
  var INSTANCE_ID = ${s};
  var REVISION = ${a};
  var RESTORE_X = ${i};
  var RESTORE_Y = ${c};
  var CURRENT_PAGE_PATH = ${d};
  var KNOWN_ASSET_PATHS = ${l};
  var REFERENCED_ASSETS = ${u};
  var MODULE_UNITS = ${f};
  var SCRIPT_MOUNTS = ${p};
  var RESTORE_HASH = ${m};
  var META_REFRESH = ${h};
  var MAX_TEXT = ${ci};
  var MAX_ARGS = ${li};
  var ASSET_TOKEN_PREFIX = "__CC_ASSET__:";

  var readySent = false;
  var parentWindow = window.parent;
  var blobUrlByPath = Object.create(null);
  var knownAssetSet = Object.create(null);
  var requestedAssetSet = Object.create(null);
  var hydratedAssetSet = Object.create(null);
  var pendingFetchRequests = Object.create(null);
  var fetchCounter = 0;
  var createdObjectUrls = [];

  for (var ai = 0; ai < KNOWN_ASSET_PATHS.length; ai += 1) {
    knownAssetSet[KNOWN_ASSET_PATHS[ai]] = true;
  }

  function post(type, payload) {
    try {
      parentWindow.postMessage({
        __codeCompiler: 1,
        instanceId: INSTANCE_ID,
        revision: REVISION,
        type: type,
        payload: payload || {}
      }, "*");
    } catch (error) {
      // Never let reporting break user code.
    }
  }

  function truncate(value, limit) {
    var text = String(value == null ? "" : value);
    if (text.length > limit) return text.slice(0, limit) + "\\u2026 [truncated]";
    return text;
  }

  function safeJson(value) {
    var seen = [];
    try {
      var result = JSON.stringify(value, function (key, item) {
        if (typeof item === "bigint") return String(item) + "n";
        if (typeof item === "function") return "[Function " + (item.name || "anonymous") + "]";
        if (typeof item === "symbol") return String(item);
        if (typeof item === "object" && item !== null) {
          if (seen.indexOf(item) !== -1) return "[Circular]";
          seen.push(item);
        }
        return item;
      }, 2);
      return truncate(result, MAX_TEXT);
    } catch (error) {
      return "";
    }
  }

  function describe(value) {
    try {
      if (value === undefined) return { text: "undefined" };
      if (value === null) return { text: "null" };
      var type = typeof value;
      if (type === "string") {
        return { text: truncate(value, MAX_TEXT), detail: value.length > 600 ? truncate(value, MAX_TEXT * 2) : undefined };
      }
      if (type === "number" || type === "boolean") return { text: String(value) };
      if (type === "bigint") return { text: String(value) + "n" };
      if (type === "symbol") return { text: String(value) };
      if (type === "function") return { text: "\\u0192 " + (value.name || "anonymous") + "()" };
      if (value instanceof Error) {
        return { text: value.name + ": " + value.message, detail: truncate(value.stack || "", MAX_TEXT * 2) };
      }
      if (value instanceof Date) return { text: value.toISOString() };
      if (value instanceof RegExp) return { text: String(value) };
      if (typeof Node !== "undefined" && value instanceof Node) {
        return { text: "<" + String(value.nodeName || "node").toLowerCase() + ">" };
      }
      if (Array.isArray(value)) return { text: "Array(" + value.length + ")", detail: safeJson(value) };
      if (value instanceof Map) return { text: "Map(" + value.size + ")", detail: safeJson(Array.from(value.entries())) };
      if (value instanceof Set) return { text: "Set(" + value.size + ")", detail: safeJson(Array.from(value.values())) };
      var keys = [];
      try { keys = Object.keys(value); } catch (error) { keys = []; }
      var summary = "{ " + keys.slice(0, 6).join(", ") + (keys.length > 6 ? ", \\u2026" : "") + " }";
      return { text: summary, detail: safeJson(value) };
    } catch (error) {
      return { text: "[Unserializable value]" };
    }
  }

  function capture(level, args) {
    var safeArgs = [];
    var count = Math.min(args.length, MAX_ARGS);
    for (var i = 0; i < count; i += 1) {
      safeArgs.push(describe(args[i]));
    }
    post("console", { level: level, args: safeArgs, timestamp: Date.now() });
  }

  var originalConsole = window.console || {};
  var levels = ["log", "info", "warn", "error", "debug"];
  for (var i = 0; i < levels.length; i += 1) {
    (function (level) {
      var original = originalConsole[level];
      originalConsole[level] = function () {
        try { if (typeof original === "function") original.apply(originalConsole, arguments); } catch (error) {}
        capture(level, Array.prototype.slice.call(arguments));
      };
    })(levels[i]);
  }

  var originalTable = originalConsole.table;
  originalConsole.table = function () {
    try { if (typeof originalTable === "function") originalTable.apply(originalConsole, arguments); } catch (error) {}
    var args = Array.prototype.slice.call(arguments);
    if (args.length > 0) {
      var entry = describe(args[0]);
      post("console", { level: "log", args: [{ text: "console.table", detail: entry.detail || entry.text }], timestamp: Date.now() });
    }
  };

  originalConsole.clear = function () {
    post("console-clear", {});
  };

  function dirname(path) {
    var idx = path.lastIndexOf("/");
    return idx === -1 ? "" : path.slice(0, idx);
  }

  function decodeSegments(raw) {
    var parts = raw.split("/");
    var out = [];
    for (var idx = 0; idx < parts.length; idx += 1) {
      var seg = parts[idx];
      if (!seg) { out.push(""); continue; }
      try { out.push(decodeURIComponent(seg)); } catch (err) { out.push(seg); }
    }
    return out.join("/");
  }

  function isExternalUrl(url) {
    return /^(?:https?:|mailto:|tel:|sms:|about:|\\/\\/)/i.test(url);
  }

  function isDataOrBlobUrl(url) {
    return /^(?:data:|blob:)/i.test(url);
  }

  function isUnsafeScheme(url) {
    return /^(?:javascript|vbscript):/i.test(url);
  }

  function resolveVirtualPath(rawUrl, basePath) {
    var trimmed = String(rawUrl == null ? "" : rawUrl).trim();
    if (!trimmed) return null;
    if (trimmed.charAt(0) === "#" || isExternalUrl(trimmed) || isDataOrBlobUrl(trimmed) || isUnsafeScheme(trimmed)) {
      return null;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null;
    var hashIdx = trimmed.indexOf("#");
    var fragment = hashIdx >= 0 ? trimmed.slice(hashIdx) : "";
    var withoutHash = hashIdx >= 0 ? trimmed.slice(0, hashIdx) : trimmed;
    var qIdx = withoutHash.indexOf("?");
    var pathname = (qIdx >= 0 ? withoutHash.slice(0, qIdx) : withoutHash).replace(/\\\\/g, "/");
    if (!pathname) return null;
    var decoded = decodeSegments(pathname);
    var stack = decoded.charAt(0) === "/" ? [] : dirname(basePath || CURRENT_PAGE_PATH).split("/").filter(Boolean);
    var segs = decoded.split("/");
    for (var s = 0; s < segs.length; s += 1) {
      var seg = segs[s];
      if (!seg || seg === ".") continue;
      if (seg === "..") {
        if (stack.length === 0) return null;
        stack.pop();
      } else {
        stack.push(seg);
      }
    }
    if (stack.length === 0) return null;
    return { path: stack.join("/"), fragment: fragment };
  }

  // Create frame-owned Blob URLs for ES modules and deferred/async scripts synchronously.
  var moduleBlobUrls = Object.create(null);
  if (typeof Blob !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    for (var mi = 0; mi < MODULE_UNITS.length; mi += 1) {
      var unit = MODULE_UNITS[mi];
      var code = unit.code;
      var rewrites = unit.rewrites || [];
      if (rewrites.length > 0) {
        var rebuilt = "";
        var cursor = 0;
        for (var ri = 0; ri < rewrites.length; ri += 1) {
          var rw = rewrites[ri];
          rebuilt += code.slice(cursor, rw.start);
          rebuilt += moduleBlobUrls[rw.resolvedPath] || code.slice(rw.start, rw.end);
          cursor = rw.end;
        }
        rebuilt += code.slice(cursor);
        code = rebuilt;
      }
      try {
        var mUrl = URL.createObjectURL(new Blob([code], { type: "text/javascript;charset=utf-8" }));
        moduleBlobUrls[unit.path] = mUrl;
        createdObjectUrls.push(mUrl);
      } catch (err) {
        // Ignore blob failures in restricted contexts.
      }
    }
  }

  window.__ccMountScript = function (mountId) {
    var spec = SCRIPT_MOUNTS[mountId];
    var current = document.currentScript;
    if (!spec || !current) return;
    var url = moduleBlobUrls[spec.path];
    if (!url) return;
    var el = document.createElement("script");
    if (spec.type) el.type = spec.type;
    el.src = url;
    el.async = Boolean(spec.async);
    if (spec.defer) el.defer = true;
    el.setAttribute("data-code-compiler", "user-script-mounted");
    el.setAttribute("data-cc-script-path", spec.path);
    if (current.parentNode) {
      current.parentNode.replaceChild(el, current);
    }
  };

  function resolveAssetTokenUrl(path, fragment) {
    var url = blobUrlByPath[path];
    if (!url) return "data:,";
    return fragment ? url + fragment : url;
  }

  function replaceAssetTokensInCss(templateText) {
    return String(templateText).replace(/__CC_ASSET__:([^"')]+)/g, function (_, tokenBody) {
      var hashIdx = tokenBody.indexOf("#");
      var path = hashIdx >= 0 ? tokenBody.slice(0, hashIdx) : tokenBody;
      var fragment = hashIdx >= 0 ? tokenBody.slice(hashIdx) : "";
      return resolveAssetTokenUrl(path, fragment);
    });
  }

  function hydrateCssTemplates() {
    var styles = document.querySelectorAll("style[data-cc-css-template]");
    for (var i = 0; i < styles.length; i += 1) {
      var style = styles[i];
      var template = style.getAttribute("data-cc-css-template");
      if (template != null) {
        style.textContent = replaceAssetTokensInCss(template);
      }
    }
    var inlineStyled = document.querySelectorAll("[data-cc-inline-style]");
    for (var j = 0; j < inlineStyled.length; j += 1) {
      var el = inlineStyled[j];
      var inlineTpl = el.getAttribute("data-cc-inline-style");
      if (inlineTpl != null) {
        el.setAttribute("style", replaceAssetTokensInCss(inlineTpl));
      }
    }
  }

  function hydrateDomAssets() {
    hydrateCssTemplates();

    var srcNodes = document.querySelectorAll("[data-cc-src]");
    for (var i = 0; i < srcNodes.length; i += 1) {
      var node = srcNodes[i];
      var spec = node.getAttribute("data-cc-src");
      if (!spec) continue;
      var hashIdx = spec.indexOf("#");
      var path = hashIdx >= 0 ? spec.slice(0, hashIdx) : spec;
      var fragment = hashIdx >= 0 ? spec.slice(hashIdx) : "";
      var resolved = blobUrlByPath[path];
      if (!resolved) continue;
      var targetUrl = fragment ? resolved + fragment : resolved;
      if (node.getAttribute("src") !== targetUrl) {
        node.setAttribute("src", targetUrl);
        if (node.tagName === "SOURCE" && node.parentNode && (node.parentNode.tagName === "VIDEO" || node.parentNode.tagName === "AUDIO")) {
          try { node.parentNode.load(); } catch (err) {}
        }
      }
    }

    var posterNodes = document.querySelectorAll("[data-cc-poster]");
    for (var p = 0; p < posterNodes.length; p += 1) {
      var pNode = posterNodes[p];
      var pPath = pNode.getAttribute("data-cc-poster");
      if (pPath && blobUrlByPath[pPath]) {
        pNode.setAttribute("poster", blobUrlByPath[pPath]);
      }
    }

    var hrefNodes = document.querySelectorAll("[data-cc-href]");
    for (var h = 0; h < hrefNodes.length; h += 1) {
      var hNode = hrefNodes[h];
      var hSpec = hNode.getAttribute("data-cc-href");
      if (!hSpec) continue;
      var hIdx = hSpec.indexOf("#");
      var hPath = hIdx >= 0 ? hSpec.slice(0, hIdx) : hSpec;
      var hFrag = hIdx >= 0 ? hSpec.slice(hIdx) : "";
      if (blobUrlByPath[hPath]) {
        hNode.setAttribute("href", blobUrlByPath[hPath] + hFrag);
      }
    }

    var srcsetNodes = document.querySelectorAll("[data-cc-srcset]");
    for (var s = 0; s < srcsetNodes.length; s += 1) {
      var sNode = srcsetNodes[s];
      var rawSrcset = sNode.getAttribute("data-cc-srcset");
      if (!rawSrcset) continue;
      var entries = rawSrcset.split(",");
      var rebuilt = [];
      for (var e = 0; e < entries.length; e += 1) {
        var entry = entries[e].trim();
        if (!entry) continue;
        var spaceIdx = entry.search(/\\s/);
        var candidatePath = spaceIdx >= 0 ? entry.slice(0, spaceIdx) : entry;
        var descriptor = spaceIdx >= 0 ? entry.slice(spaceIdx) : "";
        if (blobUrlByPath[candidatePath]) {
          rebuilt.push(blobUrlByPath[candidatePath] + descriptor);
        } else {
          rebuilt.push(entry);
        }
      }
      if (rebuilt.length > 0) {
        sNode.setAttribute("srcset", rebuilt.join(", "));
      }
    }
  }

  function requestAssetPath(path) {
    if (!path || requestedAssetSet[path]) return;
    requestedAssetSet[path] = true;
    post("assets-request", { paths: [path] });
  }

  function interceptAttributeValue(el, attrName, value) {
    if (typeof value !== "string") return value;
    if (attrName !== "src" && attrName !== "poster" && attrName !== "data" && attrName !== "href") {
      return value;
    }
    var tag = el && el.tagName ? String(el.tagName).toUpperCase() : "";
    if (attrName === "href" && (tag === "A" || tag === "AREA")) return value;
    var parsed = resolveVirtualPath(value, CURRENT_PAGE_PATH);
    if (!parsed) return value;
    if (!knownAssetSet[parsed.path]) {
      post("missing-resource", { tag: tag.toLowerCase() || "asset", path: parsed.path });
      return "data:,";
    }
    if (blobUrlByPath[parsed.path]) {
      return blobUrlByPath[parsed.path] + parsed.fragment;
    }
    el.setAttribute(attrName === "poster" ? "data-cc-poster" : attrName === "href" ? "data-cc-href" : "data-cc-src", parsed.path + parsed.fragment);
    requestAssetPath(parsed.path);
    return null;
  }

  try {
    var origSetAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      var lower = String(name || "").toLowerCase();
      var next = interceptAttributeValue(this, lower, String(value));
      if (next === null) return;
      return origSetAttribute.call(this, name, next);
    };
  } catch (err) {}

  function wrapMediaProperty(ctor, propName, dataAttr) {
    try {
      if (!ctor || !ctor.prototype) return;
      var desc = Object.getOwnPropertyDescriptor(ctor.prototype, propName);
      if (!desc || !desc.set || !desc.get || !desc.configurable) return;
      Object.defineProperty(ctor.prototype, propName, {
        configurable: true,
        enumerable: desc.enumerable,
        get: desc.get,
        set: function (value) {
          var str = String(value == null ? "" : value);
          var parsed = resolveVirtualPath(str, CURRENT_PAGE_PATH);
          if (parsed) {
            if (!knownAssetSet[parsed.path]) {
              post("missing-resource", { tag: String(this.tagName || "asset").toLowerCase(), path: parsed.path });
              desc.set.call(this, "data:,");
              return;
            }
            if (blobUrlByPath[parsed.path]) {
              desc.set.call(this, blobUrlByPath[parsed.path] + parsed.fragment);
              return;
            }
            this.setAttribute(dataAttr, parsed.path + parsed.fragment);
            requestAssetPath(parsed.path);
            return;
          }
          desc.set.call(this, value);
        }
      });
    } catch (err) {}
  }

  wrapMediaProperty(typeof HTMLImageElement !== "undefined" ? HTMLImageElement : null, "src", "data-cc-src");
  wrapMediaProperty(typeof HTMLSourceElement !== "undefined" ? HTMLSourceElement : null, "src", "data-cc-src");
  wrapMediaProperty(typeof HTMLVideoElement !== "undefined" ? HTMLVideoElement : null, "src", "data-cc-src");
  wrapMediaProperty(typeof HTMLVideoElement !== "undefined" ? HTMLVideoElement : null, "poster", "data-cc-poster");
  wrapMediaProperty(typeof HTMLAudioElement !== "undefined" ? HTMLAudioElement : null, "src", "data-cc-src");

  function scrollToHash(hash) {
    if (!hash || hash === "#") {
      try { window.scrollTo(0, 0); } catch (err) {}
      return;
    }
    var targetId = hash.slice(1);
    try { targetId = decodeURIComponent(targetId); } catch (err) {}
    var el = document.getElementById(targetId) || document.getElementsByName(targetId)[0] || null;
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "auto", block: "start" });
    }
  }

  var nativeWindowOpen = typeof window.open === "function" ? window.open.bind(window) : null;

  function findClosestAnchor(target) {
    var node = target;
    while (node && node !== document) {
      if (node.nodeType === 1) {
        var tag = String(node.tagName || "").toUpperCase();
        if ((tag === "A" || tag === "AREA") && node.hasAttribute("href")) {
          return node;
        }
      }
      node = node.parentNode || node.host || null;
    }
    return null;
  }

  function handleAnchorAction(anchor, event) {
    if (event.defaultPrevented) return;
    var rawHref = anchor.getAttribute("href");
    if (rawHref == null) return;
    var trimmed = rawHref.trim();
    if (!trimmed) {
      event.preventDefault();
      return;
    }
    if (trimmed.charAt(0) === "#") {
      event.preventDefault();
      scrollToHash(trimmed);
      return;
    }
    if (/^(?:mailto:|tel:|sms:)/i.test(trimmed)) {
      return;
    }
    if (isUnsafeScheme(trimmed)) {
      event.preventDefault();
      return;
    }
    if (isExternalUrl(trimmed)) {
      event.preventDefault();
      if (nativeWindowOpen) {
        try { nativeWindowOpen(trimmed, "_blank", "noopener,noreferrer"); } catch (err) {}
      }
      return;
    }
    if (isDataOrBlobUrl(trimmed)) {
      return;
    }
    event.preventDefault();
    post("navigate", { href: trimmed, replace: false });
  }

  var handledEvents = typeof WeakSet !== "undefined" ? new WeakSet() : null;

  document.addEventListener("click", function (event) {
    var anchor = findClosestAnchor(event.target);
    if (!anchor) return;
    if (anchor.getAttribute("data-cc-nav") === "back") {
      event.preventDefault();
      post("navigate-back", {});
      return;
    }
    if (anchor.getAttribute("data-cc-nav") === "home") {
      event.preventDefault();
      post("navigate-home", {});
      return;
    }
    anchor.addEventListener("click", function onBubble(e) {
      if (handledEvents && handledEvents.has(e)) return;
      if (handledEvents) handledEvents.add(e);
      handleAnchorAction(anchor, e);
    }, { once: true });
  }, true);

  window.addEventListener("click", function (event) {
    if (handledEvents && handledEvents.has(event)) return;
    var anchor = findClosestAnchor(event.target);
    if (!anchor) return;
    if (handledEvents) handledEvents.add(event);
    handleAnchorAction(anchor, event);
  }, false);

  window.addEventListener("auxclick", function (event) {
    if (event.button !== 1) return;
    var anchor = findClosestAnchor(event.target);
    if (!anchor) return;
    var rawHref = anchor.getAttribute("href");
    if (!rawHref) return;
    var trimmed = rawHref.trim();
    if (!trimmed || trimmed.charAt(0) === "#" || isExternalUrl(trimmed) || isDataOrBlobUrl(trimmed) || isUnsafeScheme(trimmed)) {
      return;
    }
    event.preventDefault();
    post("navigate", { href: trimmed, replace: false });
  }, false);

  document.addEventListener("submit", function (event) {
    if (event.defaultPrevented) return;
    var form = event.target;
    if (!form || form.tagName !== "FORM") return;
    var action = (form.getAttribute("action") || "").trim();
    if (action && isExternalUrl(action)) return;
    event.preventDefault();
    var method = String(form.getAttribute("method") || "get").toLowerCase();
    if (method !== "get") {
      post("unsupported-capability", {
        capability: "form-post",
        message: "POST form submissions require a server and are not supported in the browser preview."
      });
      return;
    }
    var params = [];
    if (typeof FormData !== "undefined") {
      var fd = new FormData(form);
      fd.forEach(function (val, key) {
        if (typeof val === "string") {
          params.push(encodeURIComponent(key) + "=" + encodeURIComponent(val));
        }
      });
    }
    var target = action || CURRENT_PAGE_PATH;
    var q = params.length > 0 ? (target.indexOf("?") >= 0 ? "&" : "?") + params.join("&") : "";
    post("navigate", { href: target + q, replace: false });
  }, false);

  try {
    window.open = function (url, target, features) {
      var raw = url == null ? "" : String(url).trim();
      if (raw && !isExternalUrl(raw) && !isDataOrBlobUrl(raw) && !isUnsafeScheme(raw)) {
        post("navigate", { href: raw, replace: false });
        return null;
      }
      return nativeWindowOpen ? nativeWindowOpen(url, target, features) : null;
    };
  } catch (err) {}

  try {
    if (typeof History !== "undefined" && History.prototype) {
      var origPush = History.prototype.pushState;
      var origReplace = History.prototype.replaceState;
      History.prototype.pushState = function (state, unused, url) {
        if (url != null) {
          var raw = String(url);
          if (!isExternalUrl(raw)) {
            post("history-state", { mode: "push", url: raw });
            return;
          }
        }
        return origPush.apply(this, arguments);
      };
      History.prototype.replaceState = function (state, unused, url) {
        if (url != null) {
          var raw = String(url);
          if (!isExternalUrl(raw)) {
            post("history-state", { mode: "replace", url: raw });
            return;
          }
        }
        return origReplace.apply(this, arguments);
      };
    }
  } catch (err) {}

  // In-frame fetch adapter for local JSON project resources.
  if (typeof window.fetch === "function" && typeof Response !== "undefined") {
    var originalFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var urlStr = typeof input === "string"
        ? input
        : (typeof Request !== "undefined" && input instanceof Request)
          ? input.url
          : String(input);
      var trimmed = String(urlStr || "").trim();
      if (isExternalUrl(trimmed) || isDataOrBlobUrl(trimmed)) {
        return originalFetch(input, init);
      }
      var parsed = resolveVirtualPath(trimmed, CURRENT_PAGE_PATH);
      if (!parsed) {
        return Promise.reject(new TypeError("Invalid virtual project URL: " + trimmed));
      }
      var method = String((init && init.method) || (typeof Request !== "undefined" && input instanceof Request && input.method) || "GET").toUpperCase();
      if (method !== "GET" && method !== "HEAD") {
        post("unsupported-capability", {
          capability: "fetch-method",
          message: "HTTP " + method + " requests to local project resources are not supported (" + parsed.path + ")."
        });
        return Promise.resolve(new Response(JSON.stringify({ error: "Method not allowed in browser preview" }), {
          status: 405,
          statusText: "Method Not Allowed",
          headers: { "Content-Type": "application/json; charset=utf-8" }
        }));
      }
      fetchCounter += 1;
      var reqId = "req_" + fetchCounter + "_" + Date.now();
      return new Promise(function (resolve) {
        var timer = setTimeout(function () {
          delete pendingFetchRequests[reqId];
          resolve(new Response(JSON.stringify({ error: "Virtual resource timeout" }), {
            status: 504,
            statusText: "Gateway Timeout",
            headers: { "Content-Type": "application/json; charset=utf-8" }
          }));
        }, 4000);
        pendingFetchRequests[reqId] = { resolve: resolve, timer: timer };
        post("fetch-resource", { requestId: reqId, url: parsed.path, method: method });
      });
    };
  }

  window.addEventListener("error", function (event) {
    var target = event.target;
    if (target && target !== window && target.nodeType === 1) {
      var tag = String(target.tagName || "").toLowerCase();
      if (tag === "script" || tag === "link" || tag === "img" || tag === "source" || tag === "video" || tag === "audio") {
        post("resource-error", {
          tag: tag,
          url: String(target.src || target.href || target.getAttribute("data-cc-src") || ""),
          message: "Failed to load " + tag + " resource."
        });
        return;
      }
    }
    post("runtime-error", {
      message: String((event && event.message) || "Unknown runtime error."),
      filename: String((event && event.filename) || ""),
      lineno: Number((event && event.lineno) || 0),
      colno: Number((event && event.colno) || 0),
      stack: event && event.error && event.error.stack ? truncate(event.error.stack, MAX_TEXT * 2) : ""
    });
  }, true);

  window.addEventListener("unhandledrejection", function (event) {
    var reason = event ? event.reason : undefined;
    var entry = describe(reason);
    post("promise-rejection", {
      message: entry.text,
      stack: reason && reason.stack ? truncate(reason.stack, MAX_TEXT * 2) : entry.detail || ""
    });
  });

  var scrollScheduled = false;
  window.addEventListener("scroll", function () {
    if (scrollScheduled) return;
    scrollScheduled = true;
    setTimeout(function () {
      scrollScheduled = false;
      post("scroll-position", { x: window.scrollX || 0, y: window.scrollY || 0 });
    }, 120);
  }, { passive: true });

  function notifyReady() {
    if (readySent) return;
    readySent = true;
    hydrateDomAssets();
    post("preview-ready", { ready: true });
    if (RESTORE_HASH) {
      scrollToHash(RESTORE_HASH);
    } else if (RESTORE_X > 0 || RESTORE_Y > 0) {
      try { window.scrollTo(RESTORE_X, RESTORE_Y); } catch (error) {}
    }
  }

  function checkAllReferencedAssetsHydrated() {
    if (REFERENCED_ASSETS.length === 0) return true;
    for (var i = 0; i < REFERENCED_ASSETS.length; i += 1) {
      if (!hydratedAssetSet[REFERENCED_ASSETS[i]]) return false;
    }
    return true;
  }

  window.addEventListener("message", function (event) {
    if (event.source !== parentWindow) return;
    var data = event.data;
    if (!data || data.__ccHost !== 1 || data.instanceId !== INSTANCE_ID) return;

    if (data.type === "css-update") {
      var targetStyle = data.stylesheetPath
        ? document.querySelector('style[data-cc-stylesheet-path=' + JSON.stringify(String(data.stylesheetPath)) + ']')
        : document.getElementById("cc-injected-style");
      if (targetStyle) {
        var nextCss = String(data.css == null ? "" : data.css);
        if (data.hasAssetTokens) {
          targetStyle.setAttribute("data-cc-css-template", nextCss);
          targetStyle.textContent = replaceAssetTokensInCss(nextCss);
        } else {
          targetStyle.removeAttribute("data-cc-css-template");
          targetStyle.textContent = nextCss;
        }
        post("css-applied", {});
      }
    } else if (data.type === "assets-hydrate") {
      var list = Array.isArray(data.assets) ? data.assets : [];
      for (var i = 0; i < list.length; i += 1) {
        var item = list[i];
        if (!item || typeof item.path !== "string") continue;
        hydratedAssetSet[item.path] = true;
        if (item.found && (item.buffer || item.blob)) {
          try {
            var blob = item.blob instanceof Blob ? item.blob : new Blob([item.buffer], { type: item.mimeType || "application/octet-stream" });
            if (blobUrlByPath[item.path]) {
              try { URL.revokeObjectURL(blobUrlByPath[item.path]); } catch (e) {}
            }
            var bUrl = URL.createObjectURL(blob);
            blobUrlByPath[item.path] = bUrl;
            createdObjectUrls.push(bUrl);
          } catch (err) {}
        }
      }
      hydrateDomAssets();
      if (checkAllReferencedAssetsHydrated() && (document.readyState === "complete" || document.readyState === "interactive")) {
        notifyReady();
      }
    } else if (data.type === "fetch-resource-response") {
      var pending = pendingFetchRequests[data.requestId];
      if (!pending) return;
      clearTimeout(pending.timer);
      delete pendingFetchRequests[data.requestId];
      var status = Number(data.status || 404);
      var body = typeof data.body === "string" ? data.body : "";
      var contentType = typeof data.contentType === "string" ? data.contentType : "application/json; charset=utf-8";
      pending.resolve(new Response(status === 204 ? null : body, {
        status: status,
        headers: { "Content-Type": contentType }
      }));
    } else if (data.type === "request-scroll") {
      post("scroll-position", { x: window.scrollX || 0, y: window.scrollY || 0 });
    } else if (data.type === "probe") {
      post("preview-ready", { ready: true });
    }
  });

  window.addEventListener("pagehide", function () {
    for (var i = 0; i < createdObjectUrls.length; i += 1) {
      try { URL.revokeObjectURL(createdObjectUrls[i]); } catch (e) {}
    }
    createdObjectUrls.length = 0;
  });

  // Request referenced local assets immediately.
  if (REFERENCED_ASSETS.length > 0) {
    for (var ri = 0; ri < REFERENCED_ASSETS.length; ri += 1) {
      requestedAssetSet[REFERENCED_ASSETS[ri]] = true;
    }
    post("assets-request", { paths: REFERENCED_ASSETS });
  }

  if (META_REFRESH && META_REFRESH.href) {
    setTimeout(function () {
      post("navigate", { href: META_REFRESH.href, replace: true });
    }, Math.max(0, Math.min(30000, Number(META_REFRESH.delayMs) || 0)));
  }

  function onDomInteractiveOrComplete() {
    hydrateDomAssets();
    setTimeout(notifyReady, 0);
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    onDomInteractiveOrComplete();
  } else {
    document.addEventListener("DOMContentLoaded", onDomInteractiveOrComplete);
  }
  setTimeout(notifyReady, 800);
})();`}function ir(e){return/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(e.trim())}function jr(e){return e.replace(/<\/script/gi,"<\\/script")}function Ot(e){return e.replace(/<\/style/gi,"<\\/style")}function Bn(e){const t=e.doctype;if(!t)return"<!DOCTYPE html>";const r=t.publicId?` PUBLIC "${t.publicId}"`:"",n=t.systemId?` "${t.systemId}"`:"";return`<!DOCTYPE ${t.name}${r}${n}>`}function Vn(e){const t=e.head;if(t){if(!t.querySelector("meta[charset]")){const r=e.createElement("meta");r.setAttribute("charset","utf-8"),t.insertBefore(r,t.firstChild)}if(!t.querySelector('meta[name="viewport"]')){const r=e.createElement("meta");r.setAttribute("name","viewport"),r.setAttribute("content","width=device-width, initial-scale=1.0"),t.insertBefore(r,t.firstChild)}}}function di(e){const t=e.indexOf("#");return t>=0?e.slice(t):""}function ui(e){if(!e)return!0;const t=e.trim().toLowerCase();return!t||t==="module"?!0:t==="text/javascript"||t==="application/javascript"||t==="application/ecmascript"||t==="text/ecmascript"}function pi(e){const t=/^\s*(\d+(?:\.\d+)?)\s*(?:;\s*url\s*=\s*(.+))?$/i.exec(e);if(!t)return null;const r=Number(t[1]),n=(t[2]??"").trim().replace(/^['"]|['"]$/g,"");return n?{delayMs:Number.isFinite(r)?Math.max(0,Math.round(r*1e3)):0,href:n}:null}function We(e,t,r,n,s,a,i){const c=e.getAttribute(t);if(!c)return;const d=Ye(c,n);if(d.kind==="empty"||d.kind==="fragment"||d.kind==="external"||d.kind==="data"||d.kind==="blob")return;if(d.kind==="unsafe"||d.kind==="escaping"||!d.path){e.removeAttribute(t),i.push({referencingFile:n,missingPath:c,kind:"asset"});return}const l=di(c);if(s.has(d.path)){a.add(d.path),e.removeAttribute(t),e.setAttribute(r,`${d.path}${l}`);return}e.removeAttribute(t),i.push({referencingFile:n,missingPath:d.path,kind:"asset"})}function on(e,t,r,n,s){const a=e.getAttribute("srcset");if(!a)return;const i=a.split(","),c=[];let d=!1;for(const l of i){const u=l.trim();if(!u)continue;const f=u.search(/\s/),p=f>=0?u.slice(0,f):u,m=f>=0?u.slice(f):"",h=Ye(p,t);if(h.kind==="external"||h.kind==="data"||h.kind==="blob"){c.push(u);continue}if(h.kind==="local"&&h.path&&r.has(h.path)){d=!0,n.add(h.path),c.push(`${h.path}${m}`);continue}s.push({referencingFile:t,missingPath:h.kind==="local"&&h.path?h.path:p,kind:"asset"})}d?(e.removeAttribute("srcset"),e.setAttribute("data-cc-srcset",c.join(", "))):c.length===0&&e.removeAttribute("srcset")}function fi(e){if(typeof DOMParser>"u")throw new Error("DOMParser is not available in this environment.");const{workspace:t,pageFile:r,assets:n,instanceId:s,revision:a}=e,i=new Map;for(const v of Object.values(t.files))i.set(v.path,v);const c=new Set;for(const v of Object.values(n))c.add(v.path);const d=r.content.trim()?r.content:"<!DOCTYPE html><html><head></head><body></body></html>",l=new DOMParser().parseFromString(d,"text/html");if(!l.head||!l.body||!l.documentElement)throw new Error("The preview document could not be constructed.");l.querySelectorAll("[data-code-compiler]").forEach(v=>v.remove()),Vn(l);const u=[],f=new Set,p=new Set,m=[],h=[],w=new Map,_={};let I=null;l.querySelectorAll("meta[http-equiv]").forEach(v=>{if((v.getAttribute("http-equiv")??"").trim().toLowerCase()!=="refresh")return;const S=pi(v.getAttribute("content")??"");v.remove(),S&&!ir(S.href)?I=S:S&&h.push(`Blocked external meta refresh to ${S.href}.`)});let M=!1;l.querySelectorAll("link[href]").forEach(v=>{const E=(v.getAttribute("rel")??"").toLowerCase(),S=v.getAttribute("href")??"";if(/\bstylesheet\b/.test(E)){if(!S||ir(S))return;M=!0;const y=Be(S,r.path),T=y?i.get(y):null;if(!T||T.language!=="css"){m.push({referencingFile:r.path,missingPath:y??S,kind:"css"}),v.remove();return}const j=br(T,i,c);for(const L of j.referencedAssets)p.add(L);for(const L of j.missingResources)m.push({...L,kind:"asset"});h.push(...j.warnings);const F=l.createElement("style");F.setAttribute("data-code-compiler","stylesheet"),F.setAttribute("data-cc-stylesheet-path",T.path);const C=v.getAttribute("media");C&&F.setAttribute("media",C);const D=Ot(j.css);j.hasAssetTokens?F.setAttribute("data-cc-css-template",D):F.textContent=D,u.push({entryFileId:T.id,path:T.path,dependencyFileIds:j.dependencyFileIds,css:D,hasAssetTokens:j.hasAssetTokens}),v.replaceWith(F);return}/\bicon\b|\bshortcut\b|\bapple-touch-icon\b|\bmanifest\b/.test(E)&&We(v,"href","data-cc-href",r.path,c,p,m)}),l.querySelectorAll("style:not([data-code-compiler])").forEach(v=>{const E=v.textContent??"",S=Ct(E,r.path,c);for(const T of S.referencedAssets)p.add(T);for(const T of S.missingResources)m.push({...T,kind:"asset"});const y=Ot(S.css);S.hasAssetTokens?(v.setAttribute("data-cc-css-template",y),v.textContent=""):v.textContent=y}),l.querySelectorAll("[style]").forEach(v=>{const E=v.getAttribute("style");if(!E||!/url\s*\(/i.test(E))return;const S=Ct(E,r.path,c);for(const y of S.referencedAssets)p.add(y);for(const y of S.missingResources)m.push({...y,kind:"asset"});S.hasAssetTokens?(v.setAttribute("data-cc-inline-style",S.css),v.removeAttribute("style")):v.setAttribute("style",S.css)}),l.querySelectorAll("img").forEach(v=>{We(v,"src","data-cc-src",r.path,c,p,m),on(v,r.path,c,p,m)}),l.querySelectorAll("picture source, video source, audio source").forEach(v=>{We(v,"src","data-cc-src",r.path,c,p,m),on(v,r.path,c,p,m)}),l.querySelectorAll("video").forEach(v=>{We(v,"src","data-cc-src",r.path,c,p,m),We(v,"poster","data-cc-poster",r.path,c,p,m)}),l.querySelectorAll("audio, track").forEach(v=>{We(v,"src","data-cc-src",r.path,c,p,m)}),l.querySelectorAll("object[data]").forEach(v=>{We(v,"data","data-cc-src",r.path,c,p,m)}),l.querySelectorAll("use, image").forEach(v=>{if(v.hasAttribute("href"))We(v,"href","data-cc-href",r.path,c,p,m);else if(v.hasAttribute("xlink:href")){const E=v.getAttribute("xlink:href");E&&(v.removeAttribute("xlink:href"),v.setAttribute("href",E),We(v,"href","data-cc-href",r.path,c,p,m))}});let P=!1;if(l.querySelectorAll("script").forEach(v=>{const E=v.getAttribute("type");if(!ui(E))return;const S=v.getAttribute("src"),y=(E??"").trim().toLowerCase()==="module";if(!S){if(y&&v.textContent){const L=ja(v.textContent,r.path,i);for(const W of L.modules)w.has(W.path)||w.set(W.path,W);for(const W of L.dependencyFileIds)f.add(W);for(const W of L.missingModules)m.push({...W,kind:"js"});if(h.push(...L.warnings),L.rewrites.length>0){const W=v.textContent,R=ce("mod");w.set(`__inline__/${R}.mjs`,{fileId:r.id,path:`__inline__/${R}.mjs`,code:`${W}
//# sourceURL=${r.path}`,rewrites:L.rewrites}),_[R]={path:`__inline__/${R}.mjs`,type:"module",defer:!1,async:!1};const q=l.createElement("script");q.setAttribute("data-code-compiler","user-script-stub"),q.textContent=`window.__ccMountScript(${JSON.stringify(R)});`,v.replaceWith(q)}}return}if(ir(S))return;P=!0;const T=Be(S,r.path),j=T?i.get(T):null;if(!j||j.language!=="javascript"){m.push({referencingFile:r.path,missingPath:T??S,kind:"js"}),v.remove();return}const F=v.hasAttribute("defer"),C=v.hasAttribute("async");if(y){const L=Tr(j,i);for(const q of L.modules)w.has(q.path)||w.set(q.path,q);for(const q of L.dependencyFileIds)f.add(q);for(const q of L.missingModules)m.push({...q,kind:"js"});h.push(...L.warnings);const W=ce("mod");_[W]={path:j.path,type:"module",defer:F,async:C};const R=l.createElement("script");R.setAttribute("data-code-compiler","user-script-stub"),R.textContent=`window.__ccMountScript(${JSON.stringify(W)});`,v.replaceWith(R);return}if(f.add(j.id),F||C){w.has(j.path)||w.set(j.path,{fileId:j.id,path:j.path,code:`${j.content}
//# sourceURL=${j.path}`,rewrites:[]});const L=ce("scr");_[L]={path:j.path,type:"",defer:F,async:C};const W=l.createElement("script");W.setAttribute("data-code-compiler","user-script-stub"),W.textContent=`window.__ccMountScript(${JSON.stringify(L)});`,v.replaceWith(W);return}const D=l.createElement("script");D.setAttribute("data-code-compiler","user-script"),D.setAttribute("data-cc-script-path",j.path),D.textContent=j.content.trim()?`${jr(j.content)}
//# sourceURL=${j.path}`:"",v.replaceWith(D)}),Rr(t)){const v=t.files[ee.css],E=t.files[ee.js];if(!M&&v&&v.content.trim()){const S=br(v,i,c),y=l.createElement("style");y.id="cc-injected-style",y.setAttribute("data-code-compiler","stylesheet"),y.setAttribute("data-cc-stylesheet-path",v.path),y.textContent=Ot(S.css),l.head.appendChild(y),u.push({entryFileId:v.id,path:v.path,dependencyFileIds:S.dependencyFileIds,css:Ot(S.css),hasAssetTokens:S.hasAssetTokens})}if(!P&&E&&E.content.trim()){f.add(E.id);const S=l.createElement("script");S.setAttribute("data-code-compiler","user-script"),S.setAttribute("data-cc-script-path",E.path),S.textContent=`${jr(E.content)}
//# sourceURL=${E.path}`,l.body.appendChild(S)}}const x=l.createElement("script");return x.setAttribute("data-code-compiler","runtime-bridge"),x.textContent=Un({instanceId:s,revision:a,restoreScroll:e.restoreScroll??{x:0,y:0},currentPagePath:r.path,knownAssetPaths:[...c],referencedAssets:[...p],moduleUnits:[...w.values()],scriptMounts:_,restoreHash:e.restoreHash??"",metaRefresh:I}),l.head.insertBefore(x,l.head.firstChild),{html:`${Bn(l)}${l.documentElement.outerHTML}`,pageId:r.id,pagePath:r.path,stylesheets:u,scriptFileIds:[...f],referencedAssets:[...p],missingResources:m,warnings:h}}function hi(e){const t=n=>n.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),r=Un({instanceId:e.instanceId,revision:e.revision,restoreScroll:{x:0,y:0},currentPagePath:e.requestedPath,knownAssetPaths:[],referencedAssets:[],moduleUnits:[],scriptMounts:{}});return`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Page not found</title>
<script data-code-compiler="runtime-bridge">${jr(r)}<\/script>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #18191a; color: #d5d5d5; font-family: Inter, "Segoe UI", system-ui, sans-serif; }
  main { width: min(460px, 100%); padding: 20px; border: 1px solid #38393a; border-radius: 5px; background: #202122; }
  .eyebrow { margin: 0 0 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #d9c473; }
  h1 { margin: 0 0 8px; font-size: 16px; font-weight: 600; }
  p { margin: 0 0 12px; font-size: 13px; line-height: 1.55; color: #a5a5a5; }
  code { font-family: "JetBrains Mono", Consolas, monospace; font-size: 12px; color: #d5d5d5; background: #18191a; padding: 1px 5px; border: 1px solid #38393a; border-radius: 3px; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
  button { height: 28px; padding: 0 12px; border: 1px solid #38393a; border-radius: 4px; background: #292a2b; color: #d5d5d5; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover { background: #2f3031; }
  button.primary { background: #d5d5d5; color: #18191a; border-color: #d5d5d5; }
</style>
</head>
<body>
  <main role="alert">
    <p class="eyebrow">Virtual page not found</p>
    <h1>${t(e.requestedPath)}</h1>
    <p>This local page does not exist in the active project (linked from <code>${t(e.fromPath)}</code>).</p>
    <div class="actions">
      <button type="button" data-cc-nav="back">Back to previous page</button>
      <button type="button" class="primary" data-cc-nav="home">Go to entry page</button>
    </div>
  </main>
</body>
</html>`}function mi(e){if(typeof DOMParser>"u")throw new Error("DOMParser is not available.");const t=new DOMParser().parseFromString(e,"text/html");t.querySelectorAll("[data-code-compiler]").forEach(n=>n.remove()),Vn(t);const r=(n,s)=>{const a=n?.trim().split(/[?#]/,1)[0]??"";return a===s||a==="./"+s||a==="/"+s};if(!Array.from(t.querySelectorAll('link[rel~="stylesheet"][href]')).some(n=>r(n.getAttribute("href"),"style.css"))){const n=t.createElement("link");n.rel="stylesheet",n.href="style.css",t.head.appendChild(n)}if(!Array.from(t.querySelectorAll("script[src]")).some(n=>r(n.getAttribute("src"),"script.js"))){const n=t.createElement("script");n.src="script.js",t.body.appendChild(n)}return`${Bn(t)}
${t.documentElement.outerHTML}`}function Ko(e){const t=new Set;if(typeof DOMParser>"u")return t;const r=new Map;for(const a of Object.values(e.files))r.set(a.path,a);const n=new Set,s=(a,i)=>{if(!a)return;const c=Be(a,i);c&&(r.has(c)||t.add(c))};for(const a of Object.values(e.files)){if(a.language==="css"){const c=Ct(a.content,a.path,n);for(const d of c.missingResources)r.has(d.missingPath)||t.add(d.missingPath);continue}if(a.language!=="html")continue;const i=new DOMParser().parseFromString(a.content,"text/html");i.querySelectorAll("img[src], video[src], audio[src], source[src], track[src]").forEach(c=>{s(c.getAttribute("src"),a.path)}),i.querySelectorAll("video[poster]").forEach(c=>{s(c.getAttribute("poster"),a.path)}),i.querySelectorAll("img[srcset], source[srcset]").forEach(c=>{const d=c.getAttribute("srcset")??"";for(const l of d.split(",")){const u=l.trim().split(/\s+/)[0];u&&s(u,a.path)}}),i.querySelectorAll("link[href]").forEach(c=>{const d=(c.getAttribute("rel")??"").toLowerCase();/\bicon\b|\bshortcut\b|\bapple-touch-icon\b/.test(d)&&s(c.getAttribute("href"),a.path)}),i.querySelectorAll("use, image").forEach(c=>{s(c.getAttribute("href")??c.getAttribute("xlink:href"),a.path)}),i.querySelectorAll("style").forEach(c=>{const d=Ct(c.textContent??"",a.path,n);for(const l of d.missingResources)r.has(l.missingPath)||t.add(l.missingPath)}),i.querySelectorAll("[style]").forEach(c=>{const d=c.getAttribute("style")??"";if(!/url\s*\(/i.test(d))return;const l=Ct(d,a.path,n);for(const u of l.missingResources)r.has(u.missingPath)||t.add(u.missingPath)})}return t}async function Kn(e){return typeof e.arrayBuffer=="function"?e.arrayBuffer():typeof FileReader<"u"?new Promise((t,r)=>{const n=new FileReader;n.onload=()=>t(n.result),n.onerror=()=>r(n.error??new Error("Failed to read Blob.")),n.readAsArrayBuffer(e)}):new Response(e).arrayBuffer()}function gi(e){return/<link\b[^>]*rel\s*=\s*(?:"[^"]*\bstylesheet\b[^"]*"|'[^']*\bstylesheet\b[^']*')[^>]*>/i.test(e)}function vi(e){return/<script\b[^>]*\bsrc\s*=/i.test(e)}function yi(e){const t={},r=Rr(e),n=e.files[ee.css]?.content??"",s=e.files[ee.js]?.content??"";for(const a of st(e))r&&a.id===ee.html&&a.path==="index.html"&&typeof DOMParser<"u"&&(n.trim()&&!gi(a.content)||s.trim()&&!vi(a.content))?t[a.path]=mi(a.content):t[a.path]=a.content;return t}function bi(e,t=new Date){const r=[...(e??"").trim()].map(s=>s.charCodeAt(0)<=31?"-":s).join("").replace(/[<>:"/\\|?*]+/g,"-").replace(/-+/g,"-").replace(/^-|-$/g,"");if(r)return`${r}.zip`;const n=s=>String(s).padStart(2,"0");return`code-compiler-project-${t.getFullYear()}${n(t.getMonth()+1)}${n(t.getDate())}-${n(t.getHours())}${n(t.getMinutes())}.zip`}async function wi(e,t=[],r=jt){const n=new us,s=yi(e);for(const[a,i]of Object.entries(s))n.file(a,i);for(const a of t){const i=await r(a.id);if(!i)continue;const c=await Kn(i);n.file(a.path,c,{binary:!0})}return n.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:6}})}function ki(e,t){const r=URL.createObjectURL(e),n=document.createElement("a");n.href=r,n.download=t,n.rel="noopener",n.style.display="none";try{document.body.appendChild(n),n.click()}finally{n.remove(),window.setTimeout(()=>URL.revokeObjectURL(r),1e3)}}async function xi(e,t=[],r){const n=await wi(e,t),s=bi(r);return ki(n,s),s}async function Go(){if(typeof navigator>"u"||!navigator.storage?.estimate)return{supported:!1,usage:null,quota:null,persisted:null};try{const e=await navigator.storage.estimate();let t=null;if(navigator.storage.persisted)try{t=await navigator.storage.persisted()}catch{t=null}return{supported:!0,usage:typeof e.usage=="number"?e.usage:null,quota:typeof e.quota=="number"?e.quota:null,persisted:t}}catch{return{supported:!1,usage:null,quota:null,persisted:null}}}async function Xo(){if(typeof navigator>"u"||!navigator.storage?.persist)return null;try{return await navigator.storage.persist()}catch{return null}}function ji(e){return!Number.isFinite(e)||e<=0?"0 B":e<1024?`${Math.round(e)} B`:e<1024*1024?`${(e/1024).toFixed(1)} KB`:e<1024*1024*1024?`${(e/(1024*1024)).toFixed(2)} MB`:`${(e/(1024*1024*1024)).toFixed(2)} GB`}function Si(e){try{return new Date(e).toLocaleDateString(void 0,{month:"short",day:"numeric"})}catch{return""}}function Pi({onNewProject:e,onOpenProjects:t,onOpenAssets:r,onOpenSettings:n,onOpenShortcuts:s,onOpenImport:a,onRequestReset:i}){const c=G(k=>k.theme),d=G(k=>k.panelOpen),l=G(k=>k.previewOpen),u=l?"Hide Live Preview":"Show Live Preview",f=d?"Hide Developer Panel":"Show Developer Panel",p=G(k=>k.mobileView),m=G(k=>k.update),h=O(k=>k.saveNow),w=O(k=>k.workspace),_=O(k=>k.assets),I=O(k=>k.activeProject),M=O(k=>k.projects),P=O(k=>k.openProject),x=ie(k=>k.requestRestart),[v,E]=g.useState(!1),[S,y]=g.useState(!1),[T,j]=g.useState(!1),F=g.useRef(null),C=g.useRef(null),D=w.fileOrder.length,L=Object.keys(_).length,W=w.entryFileId?w.files[w.entryFileId]:null,R=I?D===0&&L===0?`${I.name} · Empty`:[I.name,`${D} file${D===1?"":"s"}`,L>0?`${L} asset${L===1?"":"s"}`:null,W?W.path:null].filter(Boolean).join(" · "):"No active project",q=M.slice(0,6);g.useEffect(()=>{if(!v){y(!1);return}const k=B=>{F.current?.contains(B.target)||E(!1)},V=()=>Array.from(F.current?.querySelectorAll('[role="menuitem"]:not(:disabled)')??[]);V()[0]?.focus();const J=B=>{if(B.key==="Escape"){B.preventDefault(),E(!1),C.current?.focus();return}if(!F.current?.contains(document.activeElement)||!["ArrowUp","ArrowDown","Home","End"].includes(B.key))return;const z=V();if(!z.length)return;B.preventDefault();const U=z.indexOf(document.activeElement),Y=B.key==="Home"?0:B.key==="End"?z.length-1:(U+(B.key==="ArrowDown"?1:-1)+z.length)%z.length;z[Y]?.focus()};return document.addEventListener("pointerdown",k),document.addEventListener("keydown",J),()=>{document.removeEventListener("pointerdown",k),document.removeEventListener("keydown",J)}},[v]);const K=async()=>{const k=await h({explicit:!0});fe(k?"success":"warning",k?"Project saved locally.":"Could not save the project.")},N=async()=>{if(T)return;const k=O.getState(),V=Object.values(k.assets);if(k.workspace.fileOrder.length===0&&V.length===0){fe("warning","There are no files or assets in the project to export.");return}j(!0),E(!1),C.current?.focus();try{const J=await xi(k.workspace,V,k.activeProject?.name);fe("success",`Download started: ${J}.`)}catch{fe("error","The ZIP export failed. Try again.")}finally{j(!1)}},$=async(k,V)=>{E(!1);const J=await P(k);if(!J.ok){fe("error",J.error??`Could not open ${V}.`);return}fe("success",`Opened "${V}".`)};return o.jsxs("header",{className:"topbar",children:[o.jsxs("div",{className:"topbar__brand",children:[o.jsx("span",{className:"topbar__mark","aria-hidden":"true",children:o.jsx(Ss,{size:12,strokeWidth:1.9})}),o.jsx("span",{className:"topbar__name",children:"Code Compiler"}),o.jsx("span",{className:"topbar__label",style:{color:"var(--text-muted)",fontSize:10},children:R})]}),o.jsxs("div",{className:"topbar__actions",children:[o.jsxs("div",{className:"mobile-switch",role:"tablist","aria-label":"Mobile workspace view",children:[o.jsx("button",{type:"button",role:"tab","aria-selected":p==="editor",className:"mobile-switch__button",onClick:()=>m({mobileView:"editor"}),children:"Editor"}),o.jsx("button",{type:"button",role:"tab","aria-selected":p==="preview",className:"mobile-switch__button",onClick:()=>m({previewOpen:!0,mobileView:"preview"}),children:"Preview"})]}),o.jsxs("button",{type:"button",className:"ui-button ui-button--small",onClick:x,"data-tooltip":"Reload the preview",children:[o.jsx(qr,{size:13,strokeWidth:1.8}),o.jsx("span",{className:"topbar__nameshort",children:"Run"})]}),o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--desktop","aria-label":"Save project","data-tooltip":"Save (Ctrl+S)",disabled:!I,onClick:()=>void K(),children:o.jsx(Hs,{size:14,strokeWidth:1.8})}),o.jsx("button",{type:"button",className:`ui-button ui-button--icon${d?" is-active":""}`,"aria-label":f,"aria-pressed":d,"data-tooltip":f,onClick:()=>m({panelOpen:!d}),children:o.jsx(Ds,{size:14,strokeWidth:1.8})}),o.jsx("button",{type:"button",className:`ui-button ui-button--icon${l?" is-active":""}`,"aria-label":u,"aria-pressed":l,"data-tooltip":u,onClick:()=>m({previewOpen:!l,mobileView:l?"editor":"preview"}),children:o.jsx(Ws,{size:14,strokeWidth:1.8})}),o.jsx("button",{type:"button",className:"ui-button ui-button--icon","aria-label":c==="dark"?"Switch to light theme":"Switch to dark theme","data-tooltip":c==="dark"?"Light theme":"Dark theme",onClick:()=>m({theme:c==="dark"?"light":"dark"}),children:c==="dark"?o.jsx(Bs,{size:14,strokeWidth:1.8}):o.jsx($s,{size:14,strokeWidth:1.8})}),o.jsx("button",{type:"button",className:"ui-button ui-button--icon","aria-label":"Open settings","data-tooltip":"Settings (Ctrl+,)",onClick:n,children:o.jsx(qs,{size:14,strokeWidth:1.8})}),o.jsx("span",{className:"topbar__divider","aria-hidden":"true"}),o.jsxs("div",{className:"menu-anchor",ref:F,children:[o.jsxs("button",{type:"button",className:"ui-button ui-button--small",ref:C,"aria-haspopup":"menu","aria-expanded":v,onKeyDown:k=>{k.key==="ArrowDown"&&!v&&(k.preventDefault(),E(!0))},onClick:()=>E(k=>!k),children:["Project",o.jsx(mt,{size:12,strokeWidth:1.8})]}),v?o.jsxs("div",{className:"menu menu--wide",role:"menu","aria-label":"Project actions",children:[o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>{E(!1),C.current?.focus(),e()},children:[o.jsx(Is,{size:13,strokeWidth:1.8}),"New project…"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>{E(!1),C.current?.focus(),t()},children:[o.jsx(_s,{size:13,strokeWidth:1.8}),"Open project…"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item","aria-expanded":S,onClick:()=>y(k=>!k),children:[o.jsx(js,{size:13,strokeWidth:1.8}),o.jsx("span",{style:{flex:1},children:"Recent projects"}),o.jsx(mt,{size:11,strokeWidth:1.8})]}),S?o.jsx("div",{className:"menu__recent",role:"group","aria-label":"Recent projects",children:q.length===0?o.jsx("div",{className:"menu__sublabel",children:"No saved projects"}):q.map(k=>o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item menu__item--indent",onClick:()=>void $(k.id,k.name),children:[o.jsx("span",{className:"editor-file-menu__path",children:k.name}),o.jsxs("span",{className:"menu__submeta",children:[k.fileCount,"f · ",ji(k.estimatedByteSize)," ·"," ",Si(k.lastOpenedAt||k.updatedAt)]}),I?.id===k.id?o.jsx(tt,{size:11}):null]},k.id))}):null,o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>{E(!1),C.current?.focus(),t()},children:[o.jsx(Es,{size:13,strokeWidth:1.8}),"Manage projects & storage…"]}),o.jsx("div",{className:"menu__separator",role:"separator"}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>{E(!1),C.current?.focus(),a()},children:[o.jsx(ms,{size:13,strokeWidth:1.8}),"Import project…"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:T||D===0&&L===0,onClick:()=>void N(),children:[o.jsx(ys,{size:13,strokeWidth:1.8}),"Export ZIP"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:!I,onClick:()=>{E(!1),C.current?.focus(),r()},children:[o.jsx(Ms,{size:13,strokeWidth:1.8}),"Project assets…"]}),o.jsx("div",{className:"menu__separator",role:"separator"}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:!I,onClick:()=>{E(!1),K()},children:[o.jsx(tt,{size:13,strokeWidth:1.8}),"Save project"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>{E(!1),s()},children:[o.jsx(An,{size:13,strokeWidth:1.8}),"Keyboard shortcuts"]}),o.jsx("div",{className:"menu__separator",role:"separator"}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:!I,onClick:()=>{E(!1),i()},children:[o.jsx(qr,{size:13,strokeWidth:1.8}),"Reset current project"]})]}):null]})]})]})}function Sr({open:e,title:t,description:r,wide:n,onClose:s,children:a,footer:i}){const c=g.useRef(null),d=g.useRef(null),l=g.useRef(s);return l.current=s,g.useEffect(()=>{if(!e)return;const u=document.activeElement,f=window.requestAnimationFrame(()=>{const m=c.current;m&&!m.contains(document.activeElement)&&d.current?.focus()}),p=m=>{if(m.key==="Escape"){m.preventDefault(),l.current();return}if(m.key!=="Tab")return;const h=c.current;if(!h)return;const w=Array.from(h.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(M=>M.offsetParent!==null);if(w.length===0)return;const _=w[0],I=w[w.length-1];m.shiftKey&&document.activeElement===_?(m.preventDefault(),I.focus()):!m.shiftKey&&document.activeElement===I&&(m.preventDefault(),_.focus())};return document.addEventListener("keydown",p,!0),()=>{window.cancelAnimationFrame(f),document.removeEventListener("keydown",p,!0),u&&u.isConnected&&u.focus?.()}},[e]),e?o.jsx("div",{className:"dialog-backdrop","data-dialog-open":"true",onMouseDown:u=>{u.target===u.currentTarget&&s()},children:o.jsxs("div",{ref:c,className:`dialog${n?" dialog--wide":""}`,role:"dialog","aria-modal":"true","aria-labelledby":"dialog-title","aria-describedby":r?"dialog-description":void 0,children:[o.jsxs("div",{className:"dialog__header",children:[o.jsxs("div",{children:[o.jsx("h2",{className:"dialog__title",id:"dialog-title",children:t}),r?o.jsx("p",{className:"dialog__description",id:"dialog-description",children:r}):null]}),o.jsx("button",{ref:d,type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":"Close dialog",onClick:s,children:o.jsx(Cn,{size:14,strokeWidth:1.8})})]}),o.jsx("div",{className:"dialog__body",children:a}),i?o.jsx("div",{className:"dialog__footer",children:i}):null]})}):null}function Ai(e){const[t,r]=g.useState(()=>typeof window>"u"||typeof window.matchMedia!="function"?!1:window.matchMedia(e).matches);return g.useEffect(()=>{if(typeof window>"u"||typeof window.matchMedia!="function")return;const n=window.matchMedia(e),s=()=>r(n.matches);return s(),n.addEventListener("change",s),()=>n.removeEventListener("change",s)},[e]),t}const Ei={html:()=>we(()=>import("./dist-D4gPLdkx.js"),__vite__mapDeps([0,1,2,3,4,5,6,7]),import.meta.url).then(e=>e.html()),css:()=>we(()=>import("./dist-DwAoQol2.js"),__vite__mapDeps([5,1,2,3,4]),import.meta.url).then(e=>e.css()),javascript:()=>we(()=>import("./dist-amRLyOvT.js"),__vite__mapDeps([6,1,2,3,4,7]),import.meta.url).then(e=>e.javascript()),json:()=>we(()=>import("./dist-BC8PLG0P.js"),__vite__mapDeps([8,1,2,3,4]),import.meta.url).then(e=>e.json()),markdown:()=>we(()=>import("./dist-B0uEjtna.js"),__vite__mapDeps([9,3,4,2,7,0,1,5,6]),import.meta.url).then(e=>e.markdown())};function _i({file:e,language:t,value:r,theme:n,fontSize:s,tabSize:a,wordWrap:i,lineNumbers:c,navigation:d,onChange:l,onCursorChange:u}){const f=g.useRef(null),p=g.useRef(null),m=g.useRef(e),h=g.useRef(l),w=g.useRef(u),_=g.useRef(r);return m.current=e,h.current=l,w.current=u,_.current=r,g.useEffect(()=>{let I=!1;const M=e,P=f.current;if(P)return(async()=>{const[{EditorView:x,basicSetup:v},{EditorState:E,Compartment:S},y]=await Promise.all([we(()=>import("./index-BxJUhrpG.js").then($=>$.w),__vite__mapDeps([4,3]),import.meta.url).then(async $=>({EditorView:$.EditorView,basicSetup:(await we(async()=>{const{basicSetup:k}=await import("./dist-DI_jn8v5.js");return{basicSetup:k}},__vite__mapDeps([10,4,3,2,7]),import.meta.url)).basicSetup})),we(()=>import("./dist-ByBFeMNe.js"),[],import.meta.url),Ei[t]()]);if(I)return;const T=new S,j=new S,F=n==="dark"?x.theme({"&":{color:"#d5d5d5",backgroundColor:"#18191a",height:"100%"},".cm-content":{caretColor:"#d5d5d5"},".cm-cursor, .cm-dropCursor":{borderLeftColor:"#d5d5d5"},"&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":{backgroundColor:"#2a3038"},".cm-gutters":{backgroundColor:"#18191a",color:"#5d5f60",border:"none"},".cm-activeLineGutter":{backgroundColor:"#1f2021",color:"#a5a5a5"},".cm-activeLine":{backgroundColor:"#1f2021"},".cm-lineNumbers .cm-gutterElement":{padding:"0 8px 0 6px"},".cm-tooltip":{backgroundColor:"#202122",border:"1px solid #38393a",color:"#d5d5d5"},".cm-panels":{backgroundColor:"#202122",color:"#d5d5d5"},".cm-searchMatch":{backgroundColor:"#3a4350"}},{dark:!0}):x.theme({"&":{color:"#252525",backgroundColor:"#ffffff",height:"100%"},".cm-content":{caretColor:"#252525"},".cm-cursor, .cm-dropCursor":{borderLeftColor:"#252525"},"&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":{backgroundColor:"#dbe7f4"},".cm-gutters":{backgroundColor:"#ffffff",color:"#adadad",border:"none"},".cm-activeLineGutter":{backgroundColor:"#f7f7f7",color:"#555555"},".cm-activeLine":{backgroundColor:"#f7f7f7"},".cm-tooltip":{backgroundColor:"#ffffff",border:"1px solid #dcdcdc",color:"#252525"},".cm-panels":{backgroundColor:"#f5f5f5",color:"#252525"},".cm-searchMatch":{backgroundColor:"#dbe7f4"}},{dark:!1}),C=pt.getState().mobileCursor[M],D=_.current;let L=0;if(C){const $=D.split(`
`),k=Math.min(Math.max(1,C.line),$.length);let V=0;for(let B=0;B<k-1;B+=1)V+=$[B].length+1;const J=$[k-1]?.length??0;L=V+Math.min(J,Math.max(0,C.column-1))}const W=[v,j.of(y),T.of(F),x.updateListener.of($=>{if(!(I||m.current!==M)&&($.docChanged&&h.current(M,$.state.doc.toString()),$.selectionSet||$.docChanged)){const k=$.state.selection.main.head,V=$.state.doc.lineAt(k);w.current(V.number,k-V.from+1)}}),x.theme({"&":{fontSize:`${s}px`},".cm-scroller":{fontFamily:'"JetBrains Mono", "Cascadia Code", Consolas, monospace',lineHeight:"1.55"},".cm-content":{padding:"8px 0"},".cm-gutters":{display:c?"flex":"none"},".cm-line":{padding:"0 10px"}}),E.tabSize.of(a)];i&&W.push(x.lineWrapping);const R=E.create({doc:D,selection:{anchor:L},extensions:W}),q=new x({state:R,parent:P});p.current=q;const K=q.state.selection.main.head,N=q.state.doc.lineAt(K);w.current(N.number,K-N.from+1)})().catch(()=>{P&&(P.innerHTML='<div class="editor-error"><div class="editor-error__title">Mobile editor could not load</div><div>Reload the page to try again.</div></div>')}),()=>{I=!0,p.current?.destroy(),p.current=null}},[e,t,n,s,a,i,c]),g.useEffect(()=>{const I=p.current;!I||m.current!==e||I.state.doc.toString()===r||I.dispatch({changes:{from:0,to:I.state.doc.length,insert:r}})},[e,r]),g.useEffect(()=>{const I=p.current;if(!I||!d||d.file!==e)return;const M=Math.min(Math.max(1,d.line),I.state.doc.lines),P=I.state.doc.line(M),x=Math.min(P.to,P.from+Math.max(0,d.column-1));I.dispatch({selection:{anchor:x},scrollIntoView:!0}),I.focus()},[d,e]),o.jsx("div",{ref:f,className:"cm-host","data-testid":"codemirror-host"})}let cn=!1;function Ii(){cn||(cn=!0,window.MonacoEnvironment={getWorker(e,t){return t==="json"?new ss:t==="html"||t==="handlebars"||t==="razor"?new as:t==="css"||t==="scss"||t==="less"?new is:t==="typescript"||t==="javascript"?new os:new cs}},St.typescript.javascriptDefaults.setDiagnosticsOptions({noSemanticValidation:!1,noSyntaxValidation:!1,diagnosticCodesToIgnore:[1108,1375,1378]}),St.typescript.javascriptDefaults.setCompilerOptions({target:St.typescript.ScriptTarget.ES2020,allowNonTsExtensions:!0,checkJs:!1,strict:!1}),St.css.cssDefaults.setOptions({validate:!0}),St.json.jsonDefaults.setDiagnosticsOptions({validate:!0,allowComments:!1,trailingCommas:"error"}),Ci())}const ln={dark:"cc-dark",light:"cc-light"};function Ci(){He.defineTheme("cc-dark",{base:"vs-dark",inherit:!0,rules:[{token:"comment",foreground:"7c7f81",fontStyle:"italic"},{token:"keyword",foreground:"c586c0"},{token:"string",foreground:"a3bd8f"},{token:"number",foreground:"d9c473"},{token:"tag",foreground:"d89270"},{token:"attribute.name",foreground:"85a8d4"},{token:"attribute.value",foreground:"a3bd8f"},{token:"delimiter",foreground:"c5c5c5"},{token:"type",foreground:"84c7c7"},{token:"variable",foreground:"b9c7d6"},{token:"function",foreground:"dcdcae"}],colors:{"editor.background":"#18191a","editor.foreground":"#d5d5d5","editorLineNumber.foreground":"#5d5f60","editorLineNumber.activeForeground":"#a5a5a5","editor.selectionBackground":"#2a3038","editor.inactiveSelectionBackground":"#252a30","editor.lineHighlightBackground":"#1f2021","editorCursor.foreground":"#d5d5d5","editorIndentGuide.background1":"#2a2b2c","editorIndentGuide.activeBackground1":"#454647","editorWhitespace.foreground":"#38393a","editorBracketMatch.background":"#2a3038","editorBracketMatch.border":"#4a5563","editorWidget.background":"#202122","editorWidget.border":"#38393a","editorSuggestWidget.background":"#202122","editorSuggestWidget.border":"#38393a","editorSuggestWidget.selectedBackground":"#2f3031","editorHoverWidget.background":"#202122","editorHoverWidget.border":"#38393a","editorGutter.background":"#18191a","editorError.foreground":"#d87979","editorWarning.foreground":"#d9c473","editorInfo.foreground":"#83a8d5","editorOverviewRuler.border":"#38393a","scrollbarSlider.background":"#38393a99","scrollbarSlider.hoverBackground":"#454647aa","scrollbarSlider.activeBackground":"#5b5c5daa","editor.findMatchBackground":"#3a4350","editor.findMatchHighlightBackground":"#2f3742"}}),He.defineTheme("cc-light",{base:"vs",inherit:!0,rules:[{token:"comment",foreground:"7a7a7a",fontStyle:"italic"},{token:"keyword",foreground:"8a3f86"},{token:"string",foreground:"3f6b2f"},{token:"number",foreground:"7c6412"},{token:"tag",foreground:"a8542c"},{token:"attribute.name",foreground:"2f6599"},{token:"attribute.value",foreground:"3f6b2f"},{token:"type",foreground:"1f6f6f"},{token:"variable",foreground:"2b4c6f"},{token:"function",foreground:"5b5b1f"}],colors:{"editor.background":"#ffffff","editor.foreground":"#252525","editorLineNumber.foreground":"#adadad","editorLineNumber.activeForeground":"#555555","editor.selectionBackground":"#dbe7f4","editor.inactiveSelectionBackground":"#e9f0f8","editor.lineHighlightBackground":"#f7f7f7","editorCursor.foreground":"#252525","editorIndentGuide.background1":"#ececec","editorIndentGuide.activeBackground1":"#c6c6c6","editorWhitespace.foreground":"#dcdcdc","editorWidget.background":"#f5f5f5","editorWidget.border":"#dcdcdc","editorSuggestWidget.background":"#ffffff","editorSuggestWidget.border":"#dcdcdc","editorSuggestWidget.selectedBackground":"#e8e8e8","editorHoverWidget.background":"#ffffff","editorHoverWidget.border":"#dcdcdc","editorGutter.background":"#ffffff","scrollbarSlider.background":"#c6c6c680","scrollbarSlider.hoverBackground":"#a8a8a899","scrollbarSlider.activeBackground":"#8f8f8faa"}})}function Ni(e){return e.split("/").map(t=>encodeURIComponent(t)).join("/")}function Gn(e,t){return`file:///project/${encodeURIComponent(e||"default")}/${Ni(t)}`}function Ri(e){return e>=Or.Error?"error":e>=Or.Warning?"warning":"info"}function or(e,t){const r=[];for(const n of t){const s=e.get(n.id);if(!s||s.isDisposed())continue;const a=He.getModelMarkers({resource:s.uri});for(const i of a)i.message&&r.push({id:`${n.id}:${i.startLineNumber}:${i.startColumn}:${i.severity}:${i.message}`,severity:Ri(i.severity),origin:"language",sourceLabel:vt[n.language],file:n.id,line:i.startLineNumber,column:i.startColumn,message:i.message,detail:i.source?`Rule: ${i.source}`:void 0})}return r}function Mi(e,t){for(const[r,n]of e)if(n===t)return r;return null}function At(e,t){const r=wn.parse(Gn(e,t.path)),n=He.getModel(r);return n&&!n.isDisposed()?(n.getValue()!==t.content&&n.setValue(t.content),n):He.createModel(t.content,Ks[t.language],r)}function Ti({projectId:e,files:t,activeFileId:r,theme:n,settings:s,navigation:a,onChange:i,onCursorChange:c,onProblems:d}){const l=g.useRef(null),u=g.useRef(null),f=g.useRef(null),p=g.useRef(new Map),m=g.useRef(null),h=g.useRef(e),w=g.useRef(!1),_=g.useRef(t),I=g.useRef(i),M=g.useRef(c),P=g.useRef(d);return _.current=t,I.current=i,M.current=c,P.current=d,g.useEffect(()=>{Ii();const x=l.current;if(!x)return;const v=new Map,E=p.current;f.current=v,h.current=e;const S=_.current.find(D=>D.id===r)??_.current[0]??null,y=S?At(e,S):null;S&&y&&(v.set(S.id,y),m.current=S.id);const T=He.create(x,{model:y,theme:ln[n],automaticLayout:!0,fontFamily:Kr[s.fontFamily],fontSize:s.fontSize,lineHeight:Math.round(s.fontSize*1.6),tabSize:s.tabSize,wordWrap:s.wordWrap?"on":"off",lineNumbers:s.lineNumbers?"on":"off",minimap:{enabled:s.minimap},autoClosingBrackets:s.autoCloseBrackets?"languageDefined":"never",autoIndent:s.autoIndent?"full":"none",padding:{top:8,bottom:12},scrollBeyondLastLine:!1,smoothScrolling:!0,cursorBlinking:"smooth",cursorSmoothCaretAnimation:"on",renderLineHighlight:"line",renderWhitespace:"selection",guides:{indentation:!0,bracketPairs:!1},bracketPairColorization:{enabled:!0},fixedOverflowWidgets:!0,overviewRulerBorder:!1,hideCursorInOverviewRuler:!0,scrollbar:{verticalScrollbarSize:10,horizontalScrollbarSize:10,useShadows:!1},suggest:{showWords:!0},quickSuggestions:{other:!0,comments:!1,strings:!1},stickyScroll:{enabled:!1},contextmenu:!0,mouseWheelZoom:!1});u.current=T;const j=T.onDidChangeModelContent(()=>{if(w.current)return;const D=T.getModel(),L=f.current;if(!D||!L)return;const W=Mi(L,D);W&&I.current(W,D.getValue())}),F=T.onDidChangeCursorPosition(D=>{M.current({line:D.position.lineNumber,column:D.position.column})}),C=He.onDidChangeMarkers(()=>{const D=f.current;D&&P.current(or(D,_.current))});return P.current(or(v,_.current)),()=>{j.dispose(),F.dispose(),C.dispose(),T.dispose(),u.current=null,m.current=null,E.clear();for(const D of v.values())D.isDisposed()||D.dispose();f.current=null,P.current([])}},[]),g.useEffect(()=>{const x=f.current,v=u.current;if(!x||!v)return;if(h.current!==e){v.setModel(null),m.current=null,p.current.clear();for(const j of x.values())j.isDisposed()||j.dispose();x.clear(),h.current=e}const E=new Set(t.map(j=>j.id));for(const[j,F]of[...x])E.has(j)||(v.getModel()===F&&v.setModel(null),m.current===j&&(m.current=null),x.delete(j),p.current.delete(j),F.isDisposed()||F.dispose());for(const j of t){const F=x.get(j.id);if(!F){j.id===r&&x.set(j.id,At(e,j));continue}const C=wn.parse(Gn(e,j.path)).toString();if(F.uri.toString()!==C){const D=v.getModel()===F,L=D?v.saveViewState():p.current.get(j.id)??null;D&&v.setModel(null),x.delete(j.id),F.isDisposed()||F.dispose();const W=At(e,j);x.set(j.id,W),L&&p.current.set(j.id,L),D&&(v.setModel(W),L&&v.restoreViewState(L),m.current=j.id);continue}if(F.getValue()!==j.content){w.current=!0;try{F.setValue(j.content)}finally{w.current=!1}}}const S=t.find(j=>j.id===r)??null;S&&!x.has(S.id)&&x.set(S.id,At(e,S));const y=S?x.get(S.id)??null:null,T=m.current;if(y&&v.getModel()!==y){if(T&&T!==r){const C=v.saveViewState();C&&p.current.set(T,C)}v.setModel(y),m.current=S?.id??null;const j=S?p.current.get(S.id):null;j&&v.restoreViewState(j);const F=v.getPosition();F&&M.current({line:F.lineNumber,column:F.column}),v.focus()}else!y&&v.getModel()!==null&&(v.setModel(null),m.current=null);P.current(or(x,t))},[e,t,r]),g.useEffect(()=>{u.current&&He.setTheme(ln[n])},[n]),g.useEffect(()=>{const x=u.current;x&&x.updateOptions({fontFamily:Kr[s.fontFamily],fontSize:s.fontSize,lineHeight:Math.round(s.fontSize*1.6),tabSize:s.tabSize,wordWrap:s.wordWrap?"on":"off",lineNumbers:s.lineNumbers?"on":"off",minimap:{enabled:s.minimap},autoClosingBrackets:s.autoCloseBrackets?"languageDefined":"never",autoIndent:s.autoIndent?"full":"none"})},[s]),g.useEffect(()=>{if(!a)return;const x=u.current,v=f.current;if(!x||!v)return;const E=_.current.find(T=>T.id===a.file);if(!E)return;let S=v.get(E.id);if(S||(S=At(h.current,E),v.set(E.id,S)),x.getModel()!==S){const T=m.current;if(T&&T!==E.id){const j=x.saveViewState();j&&p.current.set(T,j)}x.setModel(S),m.current=E.id}const y={lineNumber:Math.min(Math.max(1,a.line),S.getLineCount()),column:Math.max(1,a.column)};x.setPosition(y),x.revealPositionInCenter(y,He.ScrollType.Smooth),x.focus()},[a]),o.jsx("div",{ref:l,className:"monaco-host","data-testid":"monaco-host"})}const Fi={html:Sn,css:Ns,javascript:bs,json:As,markdown:Pn};function Li(e){const t=new Map;for(const n of e){const s=Ae(n.path).toLowerCase();t.set(s,(t.get(s)??0)+1)}const r=new Map;for(const n of e){const s=Ae(n.path),a=(t.get(s.toLowerCase())??0)>1,i=Cr(n.path);r.set(n.id,{label:s,disambiguator:a?i||"root":null})}return r}function Oi({onNewProject:e,onOpenImport:t}={}){const r=O(b=>b.activeProject),n=O(b=>b.workspace),s=O(b=>b.setFileContent),a=O(b=>b.createFile),i=O(b=>b.renameFile),c=O(b=>b.duplicateFile),d=O(b=>b.deleteFile),l=O(b=>b.selectFile),u=O(b=>b.setEntryFile),f=G(b=>b.update),p=G(b=>b.theme),m=G(b=>b.fontSize),h=G(b=>b.fontFamily),w=G(b=>b.tabSize),_=G(b=>b.wordWrap),I=G(b=>b.lineNumbers),M=G(b=>b.minimap),P=G(b=>b.autoCloseBrackets),x=G(b=>b.autoIndent),v=pt(b=>b.navigation),E=pt(b=>b.setPosition),S=pt(b=>b.setMobileCursor),y=he(b=>b.setStaticProblems),T=Ai("(max-width: 900px)"),j=g.useMemo(()=>st(n),[n]),F=g.useMemo(()=>Li(j),[j]),C=(n.activeFileId?n.files[n.activeFileId]:void 0)??j[0]??null,D=C?.id??"",[L,W]=g.useState(null),[R,q]=g.useState(null),[K,N]=g.useState(null),[$,k]=g.useState(!1),[V,J]=g.useState(!1),[B,z]=g.useState(""),[U,Y]=g.useState(null),[X,te]=g.useState({left:!1,right:!1}),pe=g.useRef(null),Ee=g.useRef(null),ye=g.useRef(null),_e=g.useRef(null),le=g.useCallback(()=>{const b=pe.current;if(!b){te({left:!1,right:!1});return}const Q=b.scrollWidth-b.clientWidth;te({left:b.scrollLeft>2,right:Q-b.scrollLeft>2})},[]),Ne=g.useCallback(b=>{n.files[b]&&(l(b),f({activeFile:b}),J(!1),k(!1),Y(null))},[n.files,l,f]);g.useEffect(()=>{const b=pe.current;if(!b)return;const Q=A=>{Math.abs(A.deltaY)<=Math.abs(A.deltaX)||b.scrollWidth<=b.clientWidth||(A.preventDefault(),b.scrollLeft+=A.deltaY)},de=()=>le();b.addEventListener("wheel",Q,{passive:!1}),b.addEventListener("scroll",de,{passive:!0});const Se=typeof ResizeObserver<"u"?new ResizeObserver(le):null;return Se?.observe(b),le(),()=>{b.removeEventListener("wheel",Q),b.removeEventListener("scroll",de),Se?.disconnect()}},[le,j.length]),g.useEffect(()=>{pe.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block:"nearest",inline:"nearest"}),le()},[D,j.length,le]),g.useEffect(()=>{if(!$&&!V&&!U)return;const b=de=>{const Se=de.target;$&&!Ee.current?.contains(Se)&&k(!1),V&&!ye.current?.contains(Se)&&J(!1),U&&!_e.current?.contains(Se)&&Y(null)},Q=de=>{de.key==="Escape"&&(k(!1),J(!1),Y(null))};return document.addEventListener("pointerdown",b),document.addEventListener("keydown",Q),()=>{document.removeEventListener("pointerdown",b),document.removeEventListener("keydown",Q)}},[$,V,U]),g.useEffect(()=>{V||z("")},[V]);const ke=(b,Q)=>{const de=Q??C;if(q(null),k(!1),Y(null),b==="create"){const Se=ut(n,"new-file.html");W({mode:b,fileId:"",value:Se})}else de&&b==="rename"?W({mode:b,fileId:de.id,value:de.path}):de&&b==="duplicate"&&W({mode:b,fileId:de.id,value:ut(n,de.path)})},Ze=async b=>{k(!1),Y(null);try{await navigator.clipboard.writeText(b.path),fe("info",`Copied path: ${b.path}`)}catch{fe("warning",`Relative path: ${b.path}`)}},De=()=>{if(L)try{if(L.mode==="create"){const b=a(L.value);f({activeFile:b.id})}else if(L.mode==="rename")i(L.fileId,L.value);else{const b=c(L.fileId,L.value);b&&f({activeFile:b.id})}W(null),q(null)}catch(b){q(b instanceof oe||b instanceof Error?b.message:"The file path could not be saved.")}},Xt=()=>{if(!K)return;d(K.id);const b=O.getState().workspace;f({activeFile:b.activeFileId??""}),N(null),k(!1),Y(null)},at=b=>{pe.current?.scrollBy({left:b,behavior:"smooth"})},it=g.useMemo(()=>{const b=B.trim().toLowerCase();return b?j.filter(Q=>Q.path.toLowerCase().includes(b)):j},[j,B]),ae=U?n.files[U.fileId]??null:null;return o.jsxs("section",{className:"editor-pane","aria-label":"Source editor",onKeyDown:b=>{if(!(b.ctrlKey||b.metaKey)||b.altKey||b.shiftKey||!/^[1-9]$/.test(b.key))return;const Q=j[Number(b.key)-1];Q&&(b.preventDefault(),Ne(Q.id))},children:[o.jsxs("div",{className:"editor-tabbar",children:[X.left?o.jsx("button",{type:"button",className:"editor-tabbar__scroll","aria-label":"Scroll tabs left",onClick:()=>at(-160),children:o.jsx(ks,{size:13,strokeWidth:1.9})}):null,o.jsx("div",{className:"editor-tabs",role:"tablist","aria-label":"Project files",ref:pe,children:j.map((b,Q)=>{const de=Fi[b.language],Se=b.id===D,A=b.id===n.entryFileId,re=F.get(b.id);return o.jsxs("button",{type:"button",role:"tab","aria-selected":Se,className:"editor-tab",style:{"--tab-accent":Ur[b.language]},onClick:()=>Ne(b.id),onDoubleClick:()=>ke("rename",b),onContextMenu:Re=>{Re.preventDefault();const Ve=Math.min(Re.clientX,window.innerWidth-208),ts=Math.min(Re.clientY,window.innerHeight-190);k(!1),J(!1),Y({fileId:b.id,x:Math.max(8,Ve),y:Math.max(8,ts)})},title:`${b.path} · ${vt[b.language]}${A?" · Entry page":""}${Q<9?` · Ctrl+${Q+1}`:""}`,children:[o.jsx("span",{className:"editor-tab__icon",children:o.jsx(de,{size:13,strokeWidth:1.8,"aria-hidden":"true"})}),o.jsx("span",{className:"editor-tab__name",children:re?.label??b.name}),re?.disambiguator?o.jsx("span",{className:"editor-tab__dir",children:re.disambiguator}):null,A?o.jsx("span",{className:"editor-tab__entry",title:"Preview entry page",children:"entry"}):null]},b.id)})}),X.right?o.jsx("button",{type:"button",className:"editor-tabbar__scroll","aria-label":"Scroll tabs right",onClick:()=>at(160),children:o.jsx(xs,{size:13,strokeWidth:1.9})}):null,o.jsxs("div",{className:"editor-tabbar__tools",children:[o.jsx("button",{type:"button",className:"ui-button ui-button--icon","aria-label":"Create file","data-tooltip":"New file",onClick:()=>ke("create"),children:o.jsx(Jt,{size:14,strokeWidth:1.9})}),o.jsxs("div",{className:"menu-anchor",ref:ye,children:[o.jsx("button",{type:"button",className:"ui-button ui-button--icon","aria-label":"List project files","aria-haspopup":"menu","aria-expanded":V,"data-tooltip":`All files (${j.length})`,onClick:()=>{J(b=>!b),k(!1),Y(null)},children:o.jsx(mt,{size:13,strokeWidth:1.9})}),V?o.jsxs("div",{className:"menu editor-file-menu",role:"menu","aria-label":"Project files",children:[j.length>4?o.jsx("div",{className:"editor-file-menu__search",children:o.jsx("input",{type:"text",className:"ui-input","aria-label":"Filter project files",placeholder:"Filter files...",value:B,autoFocus:!0,onChange:b=>z(b.target.value)})}):null,o.jsx("div",{className:"editor-file-menu__list",children:it.length===0?o.jsx("div",{className:"editor-file-menu__empty",children:"No matching files"}):it.map(b=>o.jsxs("button",{type:"button",role:"menuitemradio","aria-checked":b.id===D,className:"menu__item",title:b.path,onClick:()=>Ne(b.id),children:[o.jsx("span",{className:"editor-file-menu__dot",style:{background:Ur[b.language]},"aria-hidden":"true"}),o.jsx("span",{className:"editor-file-menu__path",children:b.path}),b.id===n.entryFileId?o.jsx(Yt,{size:11,"aria-hidden":"true"}):null,b.id===D?o.jsx(tt,{size:11,"aria-hidden":"true"}):null]},b.id))})]}):null]}),o.jsxs("div",{className:"menu-anchor",ref:Ee,children:[o.jsx("button",{type:"button",className:"ui-button ui-button--icon","aria-label":"File actions","aria-haspopup":"menu","aria-expanded":$,"data-tooltip":"File actions",onClick:()=>{k(b=>!b),J(!1),Y(null)},children:o.jsx(Ps,{size:14,strokeWidth:1.9})}),$?o.jsxs("div",{className:"menu",role:"menu","aria-label":"File actions",children:[o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:!C,onClick:()=>ke("rename",C),children:[o.jsx(Hr,{size:13,"aria-hidden":"true"}),"Rename…"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:!C,onClick:()=>ke("duplicate",C),children:[o.jsx(ur,{size:13,"aria-hidden":"true"}),"Duplicate…"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:!C,onClick:()=>C&&void Ze(C),children:[o.jsx(Wr,{size:13,"aria-hidden":"true"}),"Copy relative path"]}),C?.language==="html"?o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:C.id===n.entryFileId,onClick:()=>{u(C.id),k(!1)},children:[o.jsx(Yt,{size:13,"aria-hidden":"true"}),"Set as entry page"]}):null,o.jsx("div",{className:"menu__separator",role:"separator"}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:!C,onClick:()=>{N(C),k(!1)},children:[o.jsx(pr,{size:13,"aria-hidden":"true"}),"Delete…"]})]}):null]})]})]}),ae&&U?o.jsxs("div",{ref:_e,className:"menu editor-context-menu",role:"menu","aria-label":`Actions for ${ae.path}`,style:{left:U.x,top:U.y},children:[o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>ke("rename",ae),children:[o.jsx(Hr,{size:13,"aria-hidden":"true"}),"Rename…"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>ke("duplicate",ae),children:[o.jsx(ur,{size:13,"aria-hidden":"true"}),"Duplicate…"]}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>void Ze(ae),children:[o.jsx(Wr,{size:13,"aria-hidden":"true"}),"Copy relative path"]}),ae.language==="html"?o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",disabled:ae.id===n.entryFileId,onClick:()=>{u(ae.id),Y(null)},children:[o.jsx(Yt,{size:13,"aria-hidden":"true"}),"Set as entry page"]}):null,o.jsx("div",{className:"menu__separator",role:"separator"}),o.jsxs("button",{type:"button",role:"menuitem",className:"menu__item",onClick:()=>{N(ae),Y(null)},children:[o.jsx(pr,{size:13,"aria-hidden":"true"}),"Delete…"]})]}):null,o.jsx("div",{className:"editor-surface",children:r?C?T?o.jsx(_i,{file:C.id,language:C.language,value:C.content,theme:p,fontSize:m,tabSize:w,wordWrap:_,lineNumbers:I,navigation:v,onChange:s,onCursorChange:(b,Q)=>{const de={line:b,column:Q};E(de),S(C.id,de)}}):o.jsx(Ti,{projectId:n.id,files:j,activeFileId:C.id,theme:p,settings:{fontSize:m,fontFamily:h,tabSize:w,wordWrap:_,lineNumbers:I,minimap:M,autoCloseBrackets:P,autoIndent:x},navigation:v,onChange:s,onCursorChange:E,onProblems:y}):o.jsxs("div",{className:"editor-empty",role:"region","aria-label":"Empty workspace",children:[o.jsx(zr,{size:22,strokeWidth:1.5,"aria-hidden":"true"}),o.jsx("div",{className:"editor-empty__title",children:"Workspace has no files"}),o.jsx("p",{className:"editor-empty__description",children:"Create an HTML, CSS, JavaScript, JSON, or Markdown file to begin editing."}),o.jsxs("button",{type:"button",className:"ui-button ui-button--bordered",onClick:()=>ke("create"),children:[o.jsx(Jt,{size:13,strokeWidth:1.9}),"Create file"]})]}):o.jsxs("div",{className:"editor-empty",role:"region","aria-label":"No active project",children:[o.jsx(zr,{size:22,strokeWidth:1.5,"aria-hidden":"true"}),o.jsx("div",{className:"editor-empty__title",children:"No active project"}),o.jsx("p",{className:"editor-empty__description",children:"Create a new project or import an existing website folder or ZIP archive."}),o.jsxs("div",{style:{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"center"},children:[e?o.jsxs("button",{type:"button",className:"ui-button ui-button--bordered",onClick:e,children:[o.jsx(Jt,{size:13,strokeWidth:1.9}),"New project"]}):null,t?o.jsx("button",{type:"button",className:"ui-button ui-button--bordered",onClick:t,children:"Import project"}):null]})]})}),o.jsx("div",{className:"editor-hint",children:T?"Mobile editor. Tap Preview to test the result.":"Ctrl+Enter rerun · Ctrl+S save · Ctrl+1–9 switch files · Right-click or double-click a tab"}),o.jsxs(Sr,{open:L!==null,title:L?.mode==="create"?"New file":L?.mode==="duplicate"?"Duplicate file":"Rename file",description:"Paths keep their case and folders. Supported: .html, .htm, .css, .js, .mjs, .json, .md, .markdown.",onClose:()=>W(null),footer:o.jsxs(o.Fragment,{children:[o.jsx("button",{type:"button",className:"ui-button ui-button--bordered",onClick:()=>W(null),children:"Cancel"}),o.jsx("button",{type:"button",className:"ui-button ui-button--primary",onClick:De,children:L?.mode==="create"?"Create file":L?.mode==="duplicate"?"Duplicate file":"Rename file"})]}),children:[o.jsxs("div",{className:"field",children:[o.jsxs("label",{className:"field__label",htmlFor:"editor-file-path",children:["File path",o.jsx("span",{className:"field__hint",children:"Example: pages/about.html"})]}),o.jsx("div",{className:"field__control",children:o.jsx("input",{id:"editor-file-path",className:"ui-input",value:L?.value??"",autoFocus:!0,spellCheck:!1,onChange:b=>W(Q=>Q&&{...Q,value:b.target.value}),onKeyDown:b=>{b.key==="Enter"&&(b.preventDefault(),De())}})})]}),L?.mode==="rename"?o.jsx("div",{className:"dialog-note",role:"note",children:"Other files may still reference the previous path; references are not updated automatically."}):null,R?o.jsx("div",{className:"dialog-note dialog-note--error",role:"alert",children:R}):null]}),o.jsx(Sr,{open:K!==null,title:"Delete file?",description:K?`${K.path} will be removed from the workspace. This cannot be undone.`:void 0,onClose:()=>N(null),footer:o.jsxs(o.Fragment,{children:[o.jsx("button",{type:"button",className:"ui-button ui-button--bordered",onClick:()=>N(null),children:"Cancel"}),o.jsx("button",{type:"button",className:"ui-button ui-button--danger",onClick:Xt,children:"Delete file"})]}),children:o.jsx("div",{className:"dialog-note",children:"Export a ZIP first if you want to keep a copy of this file."})})]})}const $i={log:Bt,info:Ir,warn:gt,error:_r,debug:ws,system:In};function Di(e){const t=new Date(e);return`${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")}:${String(t.getSeconds()).padStart(2,"0")}`}function Xn(e){return e.args.map(t=>t.text).join(" ")}function Wi(e,t){return t==="all"?!0:t==="info"?e.level==="info"||e.level==="log"||e.level==="debug":t==="warn"?e.level==="warn":e.level==="error"}function zi({entry:e}){const t=$i[e.level]??Bt,r=Xn(e),n=async()=>{try{await navigator.clipboard.writeText(e.args.map(s=>s.detail??s.text).join(`
`)),fe("success","Console entry copied.")}catch{fe("error","Clipboard is unavailable in this browser context.")}};return o.jsxs("div",{className:"console-row","data-level":e.level,"data-origin":e.origin,children:[o.jsx("span",{className:"console-row__icon",children:o.jsx(t,{size:11,strokeWidth:2,"aria-hidden":"true"})}),o.jsx("span",{className:"console-row__time",children:Di(e.timestamp)}),o.jsxs("span",{className:"console-row__message",children:[o.jsx("span",{className:"console-row__args",children:e.args.map((s,a)=>s.detail?o.jsxs("details",{className:"console-arg",children:[o.jsx("summary",{children:s.text}),o.jsx("pre",{className:"console-arg__detail",children:s.detail})]},a):o.jsx("span",{className:"console-row__arg",children:s.text},a))}),e.repeatCount&&e.repeatCount>1?o.jsxs("span",{className:"console-row__repeat",title:`Repeated ${e.repeatCount} times`,children:["×",e.repeatCount]}):null,e.stack?o.jsxs("details",{className:"console-arg",children:[o.jsx("summary",{children:"Stack trace"}),o.jsx("pre",{className:"console-arg__detail",children:e.stack})]}):null]}),o.jsx("span",{className:"console-row__actions",children:o.jsx("button",{type:"button",className:"ui-button ui-button--icon","aria-label":"Copy entry",onClick:()=>void n(),children:o.jsx(ur,{size:11,strokeWidth:1.8})})}),r.length===0?o.jsx("span",{className:"visually-hidden",children:"Empty console entry"}):null]})}function Hi(){const e=ie(f=>f.logs),t=ie(f=>f.clearLogs),r=G(f=>f.consoleAutoScroll),n=G(f=>f.consolePreserveLogs),s=G(f=>f.update),[a,i]=g.useState("all"),[c,d]=g.useState(""),l=g.useRef(null),u=g.useMemo(()=>{const f=c.trim().toLowerCase();return e.filter(p=>Wi(p,a)?f?Xn(p).toLowerCase().includes(f)||(p.stack??"").toLowerCase().includes(f):!0:!1)},[e,a,c]);return g.useEffect(()=>{if(!r)return;const f=l.current;f&&(f.scrollTop=f.scrollHeight)},[u.length,r]),o.jsxs(o.Fragment,{children:[o.jsxs("div",{className:"panel-toolbar",children:[o.jsx("div",{role:"group","aria-label":"Console level filter",style:{display:"flex",gap:2},children:["all","info","warn","error"].map(f=>o.jsx("button",{type:"button",className:`filter-chip${a===f?" is-active":""}`,"aria-pressed":a===f,onClick:()=>i(f),children:f==="all"?"All":f==="warn"?"Warnings":f==="error"?"Errors":"Info"},f))}),o.jsx("input",{className:"ui-input",type:"search",placeholder:"Filter output","aria-label":"Filter console output",value:c,onChange:f=>d(f.target.value),style:{width:150,marginLeft:4}}),o.jsx("span",{className:"panel-toolbar__spacer"}),o.jsxs("label",{style:{display:"inline-flex",alignItems:"center",gap:5,color:"var(--text-muted)",fontSize:10},children:[o.jsx("input",{type:"checkbox",checked:n,onChange:f=>s({consolePreserveLogs:f.target.checked})}),"Preserve"]}),o.jsx("button",{type:"button","aria-label":r?"Disable console auto-scroll":"Enable console auto-scroll","aria-pressed":r,className:`ui-button ui-button--icon ui-button--small${r?" is-active":""}`,"data-tooltip":"Auto-scroll",onClick:()=>s({consoleAutoScroll:!r}),children:o.jsx(In,{size:12,strokeWidth:1.8})}),o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":"Clear console","data-tooltip":"Clear",onClick:t,children:o.jsx(pr,{size:12,strokeWidth:1.8})})]}),u.length===0?o.jsxs("div",{className:"panel-empty",children:[o.jsx(Bt,{size:17,strokeWidth:1.5,"aria-hidden":"true"}),o.jsx("span",{className:"panel-empty__title",children:"No console output"}),o.jsx("span",{children:e.length===0?"Messages from the preview appear here.":"No entries match this filter."})]}):o.jsx("div",{className:"console-list",ref:l,role:"log","aria-live":"polite","aria-relevant":"additions",children:u.map(f=>o.jsx(zi,{entry:f},f.id))})]})}const qi={error:_r,warning:gt,info:Ir};function dn(e){return e==="error"?0:e==="warning"?1:2}function Ui({problem:e}){const t=O(l=>l.workspace),r=O(l=>l.selectFile),n=pt(l=>l.requestNavigation),s=G(l=>l.update),a=qi[e.severity],i=e.file?t.files[e.file]??null:null,c=i&&e.line?`${i.path}:${e.line}${e.column?`:${e.column}`:""}`:i?i.path:e.sourceCategory==="browser-extension"?"Browser extension":e.sourceCategory==="external-library"?"External script":e.sourceCategory==="unknown"?"Unknown source":"Preview",d=()=>{i&&(r(i.id),s({activeFile:i.id,mobileView:"editor"}),n(i.id,e.line??1,e.column??1))};return o.jsxs("button",{type:"button",className:"problem-row","data-severity":e.severity,onClick:d,disabled:!i,title:i?`Open ${c}`:e.sourceCategory==="browser-extension"?"Reported by a browser extension outside project source code.":"This problem is reported by the preview runtime.",children:[o.jsx("span",{className:"problem-row__icon",children:o.jsx(a,{size:12,strokeWidth:1.9,"aria-hidden":"true"})}),o.jsxs("span",{className:"problem-row__message",children:[e.message,o.jsxs("span",{className:"problem-row__meta",children:[c,e.approximateLocation?" · approximate":""," · ",e.sourceLabel,e.line&&!i?` · Ln ${e.line}${e.column?`:${e.column}`:""}`:""]}),e.detail?o.jsx("span",{className:"problem-row__detail",children:e.detail}):null]}),o.jsx("span",{className:"problem-row__source",children:e.sourceCategory??e.origin})]})}function Bi(){const e=he(u=>u.staticProblems),t=he(u=>u.runtimeProblems),r=he(u=>u.markdownProblems),n=O(u=>u.workspace.files),[s,a]=g.useState("all"),i=g.useMemo(()=>[...e.filter(u=>!u.file||!!n[u.file]),...t,...r.filter(u=>!u.file||!!n[u.file])].sort((u,f)=>dn(u.severity)-dn(f.severity)),[e,t,r,n]),c=i.filter(u=>u.severity==="error").length,d=i.filter(u=>u.severity==="warning").length,l=i.filter(u=>s==="all"||u.severity===s);return o.jsxs(o.Fragment,{children:[o.jsxs("div",{className:"panel-toolbar",children:[o.jsxs("div",{role:"group","aria-label":"Problem severity filter",style:{display:"flex",gap:2},children:[o.jsxs("button",{type:"button",className:`filter-chip${s==="all"?" is-active":""}`,"aria-pressed":s==="all",onClick:()=>a("all"),children:["All ",i.length>0?`(${i.length})`:""]}),o.jsxs("button",{type:"button",className:`filter-chip${s==="error"?" is-active":""}`,"aria-pressed":s==="error",onClick:()=>a("error"),children:["Errors ",c>0?`(${c})`:""]}),o.jsxs("button",{type:"button",className:`filter-chip${s==="warning"?" is-active":""}`,"aria-pressed":s==="warning",onClick:()=>a("warning"),children:["Warnings ",d>0?`(${d})`:""]})]}),o.jsx("span",{className:"panel-toolbar__spacer"}),o.jsx("span",{style:{color:"var(--text-muted)",fontSize:10},children:"Language checks run in the desktop editor."})]}),l.length===0?o.jsxs("div",{className:"panel-empty",children:[o.jsx(Er,{size:17,strokeWidth:1.5,"aria-hidden":"true"}),o.jsx("span",{className:"panel-empty__title",children:"No problems"}),o.jsx("span",{children:i.length>0?"No problems match this filter.":"HTML, CSS, JavaScript, and JSON analysis will appear here."})]}):o.jsx("div",{className:"problems-list",children:l.map(u=>o.jsx(Ui,{problem:u},u.id))})]})}const Vi=["Available commands","  help              List commands","  clear             Clear the terminal","  run               Reload the preview","  status            Show runtime and workspace status","  files             List project files and sizes","  problems          Count problems and show the panel","  logs              Show console entry count","  size <w> <h>      Set preview dimensions","  theme dark|light  Switch the interface theme","  echo <text>       Print text","  version           Show the application version","  date              Show the local date and time"];function ze(...e){return e.map(t=>({kind:"output",text:t}))}function Ki(e,t){const r=e.trim();if(!r)return{lines:[]};const[n,...s]=r.split(/\s+/);switch(n.toLowerCase()){case"help":return{lines:Vi.map(i=>({kind:"system",text:i}))};case"clear":return{lines:[],clear:!0};case"run":case"reload":return t.reload(),{lines:[{kind:"output",text:"Preview reloaded."}]};case"status":{const{workspace:i}=t,c=i.fileOrder.length,d=i.activeFileId?i.files[i.activeFileId]:null,l=i.entryFileId?i.files[i.entryFileId]:null,u=i.activeWebsitePageId?i.files[i.activeWebsitePageId]:null,f=t.problems.filter(m=>m.severity==="error").length,p=t.problems.filter(m=>m.severity==="warning").length;return{lines:ze(`Files: ${c}`,`Active file: ${d?d.path:"none"}`,`Entry page: ${l?l.path:"none"}`,`Active website page: ${u?u.path:"none"}`,`Preview: ${t.previewOpen?"visible":"hidden"} (${t.width} × ${t.height})`,`Save status: ${t.saveStatus}`,`Theme: ${t.theme}`,`Console entries: ${t.logs}`,`Problems: ${f} error${f===1?"":"s"}, ${p} warning${p===1?"":"s"}`)}}case"files":{const i=st(t.workspace);if(i.length===0)return{lines:ze("Workspace has no files.")};const c=new TextEncoder;return{lines:i.map(d=>{const l=c.encode(d.content).length,u=[];d.id===t.workspace.activeFileId&&u.push("active"),d.id===t.workspace.entryFileId&&u.push("entry");const f=u.length>0?` [${u.join(", ")}]`:"";return{kind:"output",text:`${d.path}  (${vt[d.language]}, ${l.toLocaleString()} B)${f}`}})}}case"problems":return t.openPanel("problems"),t.problems.length===0?{lines:ze("No problems detected.")}:{lines:t.problems.slice(0,20).map(i=>{const c=i.file?t.workspace.files[i.file]?.path??i.file:"preview";return{kind:i.severity==="error"?"error":"output",text:`[${i.severity}] ${c}:${i.line??"-"} ${i.message}`}})};case"logs":return t.openPanel("console"),{lines:ze(`${t.logs} console entr${t.logs===1?"y":"ies"} captured.`)};case"size":{const i=Number(s[0]),c=Number(s[1]);return!Number.isFinite(i)||!Number.isFinite(c)?{lines:[{kind:"error",text:"Usage: size <width> <height>"}]}:i<be.minWidth||i>be.maxWidth||c<be.minHeight||c>be.maxHeight?{lines:[{kind:"error",text:`Size must be within ${be.minWidth}–${be.maxWidth} × ${be.minHeight}–${be.maxHeight}.`}]}:(t.setSize(Math.round(i),Math.round(c)),{lines:ze(`Viewport set to ${Math.round(i)} × ${Math.round(c)}.`)})}case"theme":{const i=(s[0]??"").toLowerCase();return i!=="dark"&&i!=="light"?{lines:[{kind:"error",text:"Usage: theme dark|light"}]}:(t.setTheme(i),{lines:ze(`Theme set to ${i}.`)})}case"echo":return{lines:ze(s.join(" "))};case"version":return{lines:ze(`Code Compiler ${fr}`)};case"date":return{lines:ze(new Date().toLocaleString())};default:return{lines:[{kind:"error",text:`Unknown command: ${n}. Type "help" for a list.`}]}}}function Ut(e,t){return{id:ce("term"),kind:e,text:t}}const Gi=[Ut("system","Code Compiler terminal. This is a small command console, not a system shell."),Ut("system",'Type "help" to list commands.')];function Xi(){const e=O(y=>y.workspace),t=O(y=>y.saveStatus),r=G(y=>y.theme),n=G(y=>y.previewOpen),s=G(y=>y.previewWidth),a=G(y=>y.previewHeight),i=G(y=>y.update),c=ie(y=>y.logs),d=ie(y=>y.requestRestart),l=he(y=>y.staticProblems),u=he(y=>y.runtimeProblems),f=he(y=>y.markdownProblems),[p,m]=g.useState(Gi),[h,w]=g.useState(""),[_,I]=g.useState([]),[M,P]=g.useState(null),x=g.useRef(null),v=g.useRef(null);g.useEffect(()=>{const y=x.current;y&&(y.scrollTop=y.scrollHeight)},[p]);const E=()=>{const T=h.trim();if(!T)return;I(F=>[T,...F].slice(0,50)),P(null),w("");const j=Ki(T,{workspace:e,previewOpen:n,saveStatus:t,theme:r,width:s,height:a,problems:[...l,...u,...f],logs:c.length,setTheme:F=>i({theme:F}),setSize:(F,C)=>i({previewPresetId:"custom",previewWidth:F,previewHeight:C}),reload:d,openPanel:F=>i({panelOpen:!0,panelTab:F})});if(j.clear){m([]);return}j.lines.length!==0&&m(F=>[...F,Ut("command",T),...j.lines.map(C=>Ut(C.kind,C.text))].slice(-400))},S=y=>{if(_.length===0)return;const T=M??-1,j=Math.min(_.length-1,Math.max(0,T+y));P(j),w(_[j]??"")};return o.jsxs("div",{className:"terminal",onClick:()=>v.current?.focus(),children:[o.jsx("div",{className:"terminal__output",ref:x,role:"log","aria-live":"polite",children:p.length===0?o.jsxs("div",{className:"panel-empty",children:[o.jsx(_n,{size:17,strokeWidth:1.5,"aria-hidden":"true"}),o.jsx("span",{className:"panel-empty__title",children:"Terminal cleared"}),o.jsx("span",{children:'Type "help" for available commands.'})]}):p.map(y=>o.jsx("div",{className:"terminal__line","data-kind":y.kind,children:y.text},y.id))}),o.jsxs("div",{className:"terminal__input-row",children:[o.jsx("span",{className:"terminal__prompt","aria-hidden":"true",children:">"}),o.jsx("input",{ref:v,className:"terminal__input","aria-label":"Terminal command",placeholder:"Type a command",value:h,spellCheck:!1,autoComplete:"off",onChange:y=>w(y.target.value),onKeyDown:y=>{y.key==="Enter"?(y.preventDefault(),E()):y.key==="ArrowUp"?(y.preventDefault(),S(1)):y.key==="ArrowDown"?(y.preventDefault(),S(-1)):y.key==="l"&&(y.ctrlKey||y.metaKey)&&(y.preventDefault(),m([]))}})]})]})}const Ji=[{id:"console",label:"Console",icon:Bt},{id:"problems",label:"Problems",icon:jn},{id:"terminal",label:"Terminal",icon:_n}];function Yi(){const e=G(i=>i.panelTab),t=G(i=>i.update),r=ie(i=>i.logs.length),n=he(Nn),s=he(Rn),a=n+s;return o.jsxs("section",{className:"developer-panel",style:{height:"100%"},"aria-label":"Developer tools",children:[o.jsxs("div",{className:"developer-panel__header",role:"tablist","aria-label":"Developer panel",children:[Ji.map(i=>{const c=i.icon,d=e===i.id,l=i.id==="console"?r:i.id==="problems"?a:0;return o.jsxs("button",{type:"button",role:"tab","aria-selected":d,"aria-controls":`panel-${i.id}`,id:`panel-tab-${i.id}`,className:"panel-tab",onClick:()=>t({panelTab:i.id,panelOpen:!0}),children:[o.jsx(c,{size:11,strokeWidth:2,"aria-hidden":"true"}),i.label,l>0?o.jsx("span",{className:"panel-tab__count",children:l>99?"99+":l}):null]},i.id)}),o.jsx("span",{style:{flex:1}}),o.jsx("div",{className:"developer-panel__actions",children:o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":"Close developer panel","data-tooltip":"Close panel (Ctrl+`)",onClick:()=>t({panelOpen:!1}),children:o.jsx(mt,{size:13,strokeWidth:1.8})})})]}),o.jsxs("div",{className:"developer-panel__body",role:"tabpanel",id:`panel-${e}`,"aria-labelledby":`panel-tab-${e}`,children:[e==="console"?o.jsx(Hi,{}):null,e==="problems"?o.jsx(Bi,{}):null,e==="terminal"?o.jsx(Xi,{}):null]})]})}class Zi{constructor(t){Me(this,"entries",new Map);Me(this,"activeProjectId",null);Me(this,"createObjectUrl");Me(this,"revokeObjectUrl");Me(this,"loadBlob");this.createObjectUrl=t?.createObjectUrl??(r=>URL.createObjectURL(r)),this.revokeObjectUrl=t?.revokeObjectUrl??(r=>URL.revokeObjectURL(r)),this.loadBlob=t?.loadBlob??jt}key(t,r){return`${t}:${r}`}async resolveAssets(t,r,n,s){this.activeProjectId&&this.activeProjectId!==t&&this.releaseAll(),this.activeProjectId=t;const a=new Set(r);for(const[l,u]of this.entries)(u.projectId!==t||!a.has(u.path))&&(this.revokeObjectUrl(u.url),this.entries.delete(l));const i=new Map;for(const l of Object.values(n))l.projectId===t&&i.set(l.path,l);const c={},d=[];for(const l of a){if(s?.aborted)break;const u=i.get(l);if(!u){d.push(l);continue}if(u.category!=="svg"&&u.category!=="image"){d.push(l);continue}const f=this.key(t,l),p=this.entries.get(f);if(p&&p.assetId===u.id&&p.revision===u.revision){c[l]=p.url;continue}p&&(this.revokeObjectUrl(p.url),this.entries.delete(f));const m=await this.loadBlob(u.id);if(s?.aborted)break;if(!m){d.push(l);continue}const h=this.createObjectUrl(m);this.entries.set(f,{projectId:t,assetId:u.id,path:l,revision:u.revision,url:h}),c[l]=h}return{urls:c,missing:d}}getActiveUrlCount(){return this.entries.size}releaseProject(t){for(const[r,n]of this.entries)n.projectId===t&&(this.revokeObjectUrl(n.url),this.entries.delete(r));this.activeProjectId===t&&(this.activeProjectId=null)}releaseAll(){for(const t of this.entries.values())this.revokeObjectUrl(t.url);this.entries.clear(),this.activeProjectId=null}}function Jn(e){for(let t=0;t<e.length;t+=1){const r=e.charCodeAt(t);if(r<=31||r===127)return!0}return!1}const Qi=/^(?:https?:|mailto:)/i,Yn=/^https?:\/\//i,Zn=/^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,[a-z0-9+/=\s]+$/i,eo=/^[a-z0-9][a-z0-9\-_:.]*$/i;function ne(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function to(e,t){const r=e.trim();if(!r)return{kind:"unsafe",reason:"Empty link target blocked."};if(Jn(r))return{kind:"unsafe",reason:"Control characters in link URL blocked."};if(/^(?:javascript|vbscript|data):/i.test(r))return{kind:"unsafe",reason:"Active script or data link URL blocked."};if(r.startsWith("#"))return{kind:"fragment",hash:r};if(r.startsWith("//"))return{kind:"external",url:`https:${r}`};if(Qi.test(r))return{kind:"external",url:r};if(/^[a-z][a-z0-9+.-]*:/i.test(r))return{kind:"unsafe",reason:"Unsupported URL scheme blocked."};const n=Nr(r,t);if(!n)return{kind:"unsafe",reason:"Path escapes virtual project root."};const s=n.isDirectory&&!n.path?"index.html":n.isDirectory?`${n.path}/index.html`:n.path,a=et(s);return a==="markdown"?{kind:"local-markdown",path:s,hash:n.hash}:a==="html"?{kind:"local-html",path:s,query:n.query,hash:n.hash}:{kind:"local-other",path:s,query:n.query,hash:n.hash}}function ro(e,t){const r=e.trim();if(!r)return{kind:"unsafe",reason:"Empty image source."};if(Jn(r))return{kind:"unsafe",reason:"Control characters in image URL blocked."};if(/^(?:javascript|vbscript):/i.test(r))return{kind:"unsafe",reason:"Active image URL blocked."};if(/^data:/i.test(r))return Zn.test(r)?{kind:"safe-data",url:r}:{kind:"unsafe",reason:"Untrusted data URL blocked in Markdown image."};if(Yn.test(r))return{kind:"external",url:r};if(/^blob:/i.test(r))return{kind:"unsafe",reason:"Arbitrary blob URL rejected."};if(/^[a-z][a-z0-9+.-]*:/i.test(r))return{kind:"unsafe",reason:"Unsupported image protocol blocked."};const n=Nr(r,t);return!n||!n.path||n.isDirectory?{kind:"unsafe",reason:"Local image path escapes project root or is invalid."}:{kind:"local",path:n.path}}const no=new Set(["h1","h2","h3","h4","h5","h6","p","br","hr","ul","ol","li","blockquote","pre","code","strong","b","em","i","del","s","table","thead","tbody","tfoot","tr","th","td","a","img","input","span","div","sup","sub"]),Qn=["script","style","iframe","object","embed","svg","math","form","button","textarea","select","option","link","meta","base","noscript","template","audio","video","source"],es=["href","src","alt","title","id","class","type","checked","disabled","colspan","rowspan","rel","target","start","data-md-link-kind","data-md-path","data-md-hash","data-md-query","data-md-href","data-md-asset-path","data-md-missing","data-md-unsafe","data-md-alt"];function so(e){let t=e;for(const r of Qn){const n=new RegExp(`<${r}\\b[^>]*>[\\s\\S]*?<\\/${r}>`,"gi"),s=new RegExp(`<${r}\\b[^>]*\\/?>`,"gi");t=t.replace(n,"").replace(s,"")}return t=t.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,""),t=t.replace(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,""),t}const ao=new Set(es.concat(["loading","decoding"]));let un=!1;function io(e){un||(un=!0,e.addHook("uponSanitizeElement",t=>{const r=t;if(!r||r.nodeType!==1)return;if(r.tagName?.toLowerCase()==="input"){if((r.getAttribute("type")??"").toLowerCase()!=="checkbox"){r.parentNode?.removeChild(r);return}r.setAttribute("disabled","")}}),e.addHook("afterSanitizeAttributes",t=>{const r=t;if(!r||r.nodeType!==1)return;const n=r.tagName?.toLowerCase();for(const s of Array.from(r.attributes).map(a=>a.name.toLowerCase()))s.startsWith("data-")&&!ao.has(s)&&r.removeAttribute(s);if(r.hasAttribute("id")){const s=r.getAttribute("id")??"";eo.test(s)||r.removeAttribute("id")}if(n==="a"){const s=r.getAttribute("href")??"";s&&/^(?:javascript|vbscript|data):/i.test(s.trim())&&(r.removeAttribute("href"),r.setAttribute("data-md-unsafe","1")),r.getAttribute("data-md-link-kind")==="external"?(r.setAttribute("target","_blank"),r.setAttribute("rel","noopener noreferrer")):r.removeAttribute("target")}if(n==="img"){const s=r.getAttribute("src")??"";s&&(Yn.test(s)||Zn.test(s)||/^blob:/i.test(s)||r.removeAttribute("src")),r.setAttribute("loading","lazy"),r.setAttribute("decoding","async")}n==="input"&&(r.setAttribute("type","checkbox"),r.setAttribute("disabled",""))}))}function oo(e,t){return e?t&&typeof t.sanitize=="function"?(io(t),t.sanitize(e,{ALLOWED_TAGS:Array.from(no),ALLOWED_ATTR:es,FORBID_TAGS:Qn,FORBID_ATTR:["style","srcset","formaction","xlink:href"],ALLOW_ARIA_ATTR:!0,ALLOW_DATA_ATTR:!0})):so(e):""}let cr=null;async function co(){return cr||(cr=Promise.all([we(()=>import("./marked.esm-CMJIfhwz.js"),[],import.meta.url),we(()=>import("./purify.es-C5sFdLyp.js"),[],import.meta.url)]).then(([e,t])=>{const r=t.default;let n=null;return typeof window<"u"&&(typeof r.sanitize=="function"?n=r:typeof r=="function"&&(n=r(window))),{Marked:e.Marked,purify:n}})),cr}function lo(e){return e.toLowerCase().replace(/<[^>]+>/g,"").trim().replace(/[^\w\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-")||"section"}function uo(e,t){const r=new Set,n=[],s=new Map,a=new t.deps.Marked({gfm:!0,breaks:!1,pedantic:!1});a.use({renderer:{html(d){return ne(d.text??"")},heading(d){const l=Math.min(6,Math.max(1,d.depth)),u=this.parser.parseInline(d.tokens),f=lo(d.text??""),p=(s.get(f)??0)+1;s.set(f,p);const m=p===1?f:`${f}-${p}`;return`<h${l} id="${ne(m)}">${u}</h${l}>
`},link(d){const l=d.href??"",u=this.parser.parseInline(d.tokens),f=d.title?` title="${ne(d.title)}"`:"",p=to(l,t.sourcePath);return p.kind==="unsafe"?(n.push({raw:l,reason:p.reason}),`<span class="md-unsafe-link" data-md-unsafe="1" title="${ne(p.reason)}">${u}</span>`):p.kind==="fragment"?`<a href="${ne(p.hash)}" data-md-link-kind="fragment" data-md-hash="${ne(p.hash)}"${f}>${u}</a>`:p.kind==="external"?`<a href="${ne(p.url)}" data-md-link-kind="external" data-md-href="${ne(p.url)}" target="_blank" rel="noopener noreferrer"${f}>${u}</a>`:p.kind==="local-markdown"?`<a href="#${ne(p.path)}" data-md-link-kind="markdown" data-md-path="${ne(p.path)}" data-md-hash="${ne(p.hash)}"${f}>${u}</a>`:p.kind==="local-html"?`<a href="#${ne(p.path)}" data-md-link-kind="html" data-md-path="${ne(p.path)}" data-md-query="${ne(p.query)}" data-md-hash="${ne(p.hash)}"${f}>${u}</a>`:`<a href="#${ne(p.path)}" data-md-link-kind="other" data-md-path="${ne(p.path)}" data-md-hash="${ne(p.hash)}"${f}>${u}</a>`},image(d){const l=d.href??"",u=d.text??"",f=d.title?` title="${ne(d.title)}"`:"",p=ro(l,t.sourcePath);return p.kind==="unsafe"?(n.push({raw:l,reason:p.reason}),`<span class="md-image-blocked" data-md-unsafe="1" title="${ne(p.reason)}">Blocked image: ${ne(u||l)}</span>`):p.kind==="local"?(r.add(p.path),`<img alt="${ne(u)}" data-md-asset-path="${ne(p.path)}" data-md-alt="${ne(u)}"${f}>`):`<img src="${ne(p.url)}" alt="${ne(u)}"${f}>`}}});const i=a.parse(e,{async:!1});return{html:oo(i,t.deps.purify),referencedLocalAssets:Array.from(r),unsafeReferences:n}}async function po(e,t){const r=await co();return uo(e,{sourcePath:t.sourcePath,deps:r})}function lr(e){return typeof CSS<"u"&&typeof CSS.escape=="function"?CSS.escape(e):e.replace(/[^a-zA-Z0-9_-]/g,"\\$&")}function pn(e,t){const r=document.createElement("span");return r.className="md-image-missing",r.setAttribute("data-md-missing","1"),r.setAttribute("role","img"),r.setAttribute("aria-label",t||`Missing image: ${e}`),r.textContent=t?`Missing asset (${e}): ${t}`:`Missing asset: ${e}`,r}function fo({file:e,fullscreen:t=!1}){const r=O(S=>S.workspace.id),n=O(S=>S.assets),s=O(S=>S.openMarkdownDocument),a=O(S=>S.openWebsiteFromMarkdown),i=O(S=>S.selectFile),c=G(S=>S.update),[d,l]=g.useState(!0),[u,f]=g.useState(null),[p,m]=g.useState([]),h=g.useRef(null),w=g.useRef(null),_=g.useRef(null),I=g.useRef(0),M=g.useRef(null),P=g.useRef(null),x=g.useRef(""),v=g.useRef(null);_.current||(_.current=new Zi),g.useEffect(()=>{const S=_.current;return()=>{v.current!==null&&(window.clearTimeout(v.current),v.current=null),M.current?.abort(),S?.releaseAll(),he.getState().clearMarkdownProblems()}},[r]),g.useEffect(()=>{const S=++I.current,y=P.current!==e.id;P.current=e.id,v.current!==null&&(window.clearTimeout(v.current),v.current=null);const T=y?0:100;return v.current=window.setTimeout(()=>{v.current=null,M.current?.abort();const j=new AbortController;M.current=j,(async()=>{try{const F=await po(e.content,{sourcePath:e.path});if(j.signal.aborted||I.current!==S)return;const C=_.current,D=C?await C.resolveAssets(r,F.referencedLocalAssets,n,j.signal):{urls:{},missing:F.referencedLocalAssets};if(j.signal.aborted||I.current!==S)return;l(!1),f(null),m(D.missing);const L=D.missing.map(N=>({id:`md-asset:${e.id}:${N}`,severity:"warning",origin:"resource",sourceCategory:"markdown-resource",sourceLabel:"Markdown",file:e.id,message:`Missing local image in Markdown: ${N}`,detail:`Referenced from ${e.path}`}));for(const N of F.unsafeReferences)L.push({id:`md-unsafe:${e.id}:${N.raw}`,severity:"warning",origin:"resource",sourceCategory:"markdown-resource",sourceLabel:"Markdown Security",file:e.id,message:N.reason,detail:`Reference in ${e.path}: ${N.raw}`});he.getState().setMarkdownProblems(L);const W=w.current,R=h.current;if(!W)return;const q=y?0:R?.scrollTop??0;if(W.innerHTML=F.html,W.querySelectorAll("img[data-md-asset-path]").forEach(N=>{const $=N.getAttribute("data-md-asset-path")??"",k=N.getAttribute("data-md-alt")??N.alt??"",V=D.urls[$];if(!V){N.replaceWith(pn($,k));return}N.src=V,N.addEventListener("error",()=>{N.isConnected&&N.replaceWith(pn($,k))},{once:!0})}),R)if(x.current){const N=x.current.replace(/^#/,"");x.current="";const $=W.querySelector(`#${lr(N)}`);$?$.scrollIntoView({behavior:"auto",block:"start"}):R.scrollTop=0}else R.scrollTop=q}catch(F){if(j.signal.aborted||I.current!==S)return;l(!1),f(F instanceof Error?F.message:"Unable to render Markdown document.")}})()},T),()=>{v.current!==null&&(window.clearTimeout(v.current),v.current=null),M.current?.abort()}},[e.id,e.path,e.content,r,n]);const E=S=>{const T=S.target?.closest("a");if(!T)return;const j=T.getAttribute("data-md-link-kind");if(!j||j==="external")return;S.preventDefault();const F=w.current;if(j==="fragment"){const K=(T.getAttribute("data-md-hash")??T.getAttribute("href")??"").replace(/^#/,"");if(!K||!F)return;let N=K;try{N=decodeURIComponent(K)}catch{N=K}const $=F.querySelector(`#${lr(N)}`)??F.querySelector(`#${lr(K)}`);$&&$.scrollIntoView({behavior:"smooth",block:"start"});return}const C=T.getAttribute("data-md-path")??"",D=T.getAttribute("data-md-hash")??"",L=T.getAttribute("data-md-query")??"";if(!C)return;const W=O.getState().workspace,R=Ge(W,C);if(j==="markdown"){if(!R||R.language!=="markdown"){fe("warning",`Linked Markdown document not found: ${C}`),he.getState().setMarkdownProblems([{id:`md-link:${e.id}:${C}`,severity:"warning",origin:"resource",sourceCategory:"markdown-resource",sourceLabel:"Markdown",file:e.id,message:`Missing linked Markdown file: ${C}`,detail:`Linked from ${e.path}`}]);return}x.current=D,s(R.id),c({activeFile:R.id});return}if(j==="html"){if(!R||R.language!=="html"){fe("warning",`Linked HTML page not found: ${C}`);return}a(R.id,{query:L,hash:D});return}R?(i(R.id),c({activeFile:R.id})):fe("warning",`Linked file not found in project: ${C}`)};return o.jsxs("div",{ref:h,className:`md-preview${t?" md-preview--fullscreen":""}`,"data-markdown-path":e.path,children:[u?o.jsxs("div",{className:"md-preview__error",role:"alert",children:[o.jsx(gt,{size:15,strokeWidth:1.8,"aria-hidden":"true"}),o.jsx("span",{children:u})]}):null,p.length>0?o.jsxs("div",{className:"md-preview__notice",role:"status",children:[o.jsx(gt,{size:12,strokeWidth:1.8,"aria-hidden":"true"}),o.jsxs("span",{children:[p.length," missing local image",p.length===1?"":"s"," (",p[0],")"]})]}):null,d?o.jsxs("div",{className:"md-preview__loading",role:"status","aria-live":"polite",children:[o.jsx(xn,{size:15,strokeWidth:1.7,"aria-hidden":"true"}),o.jsx("span",{children:"Rendering Markdown document…"})]}):null,o.jsx("article",{ref:w,className:"md-doc","aria-label":`Rendered Markdown preview for ${e.path}`,hidden:d,onClick:E})]})}const ho=24e3,Pr=8e3,fn=8e3,mo=24,go=["log","info","warn","error","debug"];function Ar(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function ue(e,t=Pr){return typeof e=="string"&&e.length<=t?e:null}function Et(e,t,r){return typeof e=="number"&&Number.isFinite(e)&&e>=t&&e<=r?e:null}function vo(e){if(!Array.isArray(e)||e.length>mo)return null;const t=[];for(const r of e){if(!Ar(r))return null;const n=ue(r.text,Pr);if(n===null)return null;if(r.detail===void 0){t.push({text:n});continue}const s=ue(r.detail,Pr);if(s===null)return null;t.push({text:n,detail:s})}return t}function yo(e){if(!Ar(e)||e.__codeCompiler!==1)return null;const t=e.instanceId,r=e.revision;if(typeof t!="string"||t.length<4||t.length>100||typeof r!="number"||!Number.isInteger(r)||r<0||!Ar(e.payload))return null;try{if(JSON.stringify(e).length>ho)return null}catch{return null}const n=e.type,s=e.payload;switch(n){case"console":{const a=s.level;if(typeof a!="string"||!go.includes(a))return null;const i=vo(s.args);if(!i)return null;const c=Et(s.timestamp,0,9999999999999)??Date.now();return{instanceId:t,revision:r,type:n,payload:{level:a,args:i,timestamp:c}}}case"console-clear":return{instanceId:t,revision:r,type:n,payload:{}};case"runtime-error":{const a=ue(s.message,2e3),i=ue(s.filename,1e3),c=ue(s.stack,fn),d=Et(s.lineno,0,1e7),l=Et(s.colno,0,1e7);return a===null||i===null||c===null||d===null||l===null?null:{instanceId:t,revision:r,type:n,payload:{message:a,filename:i,lineno:d,colno:l,stack:c}}}case"promise-rejection":{const a=ue(s.message,2e3),i=ue(s.stack,fn);return a===null||i===null?null:{instanceId:t,revision:r,type:n,payload:{message:a,stack:i}}}case"resource-error":{const a=ue(s.url,2e3),i=ue(s.tag,24),c=ue(s.message,500);return a===null||i===null||c===null?null:{instanceId:t,revision:r,type:n,payload:{tag:i,url:a,message:c}}}case"preview-ready":return{instanceId:t,revision:r,type:n,payload:{ready:s.ready===!0}};case"css-applied":return{instanceId:t,revision:r,type:n,payload:{}};case"scroll-position":{const a=Et(s.x,0,1e6),i=Et(s.y,0,1e6);return a===null||i===null?null:{instanceId:t,revision:r,type:n,payload:{x:a,y:i}}}case"navigate":{const a=ue(s.href,2e3);return a===null?null:{instanceId:t,revision:r,type:n,payload:{href:a,replace:s.replace===!0}}}case"navigate-back":return{instanceId:t,revision:r,type:n,payload:{}};case"navigate-home":return{instanceId:t,revision:r,type:n,payload:{}};case"fetch-resource":{const a=ue(s.requestId,80),i=ue(s.url,2e3),c=ue(s.method,16);return a===null||i===null||c===null?null:{instanceId:t,revision:r,type:n,payload:{requestId:a,url:i,method:c.toUpperCase()}}}case"assets-request":{if(!Array.isArray(s.paths)||s.paths.length>500)return null;const a=[];for(const i of s.paths){const c=ue(i,500);if(c===null)return null;a.push(c)}return{instanceId:t,revision:r,type:n,payload:{paths:a}}}case"unsupported-capability":{const a=ue(s.capability,120),i=ue(s.message,1e3);return a===null||i===null?null:{instanceId:t,revision:r,type:n,payload:{capability:a,message:i}}}case"history-state":{const a=s.mode==="replace"?"replace":s.mode==="push"?"push":null,i=ue(s.url,2e3);return!a||i===null?null:{instanceId:t,revision:r,type:n,payload:{mode:a,url:i}}}case"missing-resource":{const a=ue(s.tag,24),i=ue(s.path,2e3);return a===null||i===null?null:{instanceId:t,revision:r,type:n,payload:{tag:a,path:i}}}default:return null}}function bo(e,t,r,n){if(!e||n!==r)return{kind:"document",cssPatches:[]};if(e.activeWebsitePageId!==t.activeWebsitePageId||e.sources.html!==t.sources.html||e.sources.js!==t.sources.js||e.dataSignature!==t.dataSignature||e.stylesheets.length!==t.stylesheets.length)return{kind:"document",cssPatches:[]};const s=[];for(let a=0;a<t.stylesheets.length;a+=1){const i=e.stylesheets[a],c=t.stylesheets[a];if(!i||i.path!==c.path)return{kind:"document",cssPatches:[]};i.css!==c.css&&s.push({stylesheetPath:c.path,css:c.css,hasAssetTokens:c.hasAssetTokens})}return s.length>0?{kind:"css",cssPatches:s}:{kind:"none",cssPatches:[]}}const hn=/(?:chrome-extension|moz-extension|safari-web-extension|safari-extension|ms-browser-extension|extension):\/\/[^\s)\]]+/i,wo=/https?:\/\/[^\s)\]]+/i,mn=/serviceWorker|allow-same-origin|IDBFactory|indexedDB|localStorage|sessionStorage|cookie|sandboxed/i;function ko(e,t){const r=hn.exec(e);if(r)return r[0];const n=hn.exec(t);return n?n[0]:null}function xo(e){const t=/^((?:chrome-extension|moz-extension|safari-web-extension|safari-extension|ms-browser-extension|extension):\/\/.+?):(\d+):(\d+)$/i.exec(e);return t?{url:t[1],line:Number(t[2])||void 0,column:Number(t[3])||void 0}:{url:e}}function jo(e,t,r){const n=Object.values(r);if(e){const s=e.replace(/^https?:\/\/[^/]+\//i,"").replace(/^\.\//,"");for(const a of n)if(a.path===e||a.path===s)return{file:a,exact:!0}}if(t){const s=[...n].sort((a,i)=>i.path.length-a.path.length);for(const a of t.split(`
`))for(const i of s){const c=a.indexOf(i.path);if(c===-1)continue;const d=a.slice(c+i.path.length),l=/^:(\d+):(\d+)/.exec(d);return{file:i,line:l&&Number(l[1])||void 0,column:l&&Number(l[2])||void 0,exact:!!l}}}return null}function So(e,t){const r=n=>{const s=wo.exec(n);if(!s)return null;const a=s[0];return/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\//i.test(a)?null:a};return r(e)??r(t)}function gn(e){const t=e.message||"Unknown runtime error.",r=e.filename??"",n=e.stack??"",s=e.lineno&&e.lineno>0?e.lineno:void 0,a=e.colno&&e.colno>0?e.colno:void 0,i=ko(r,n);if(i){const l=xo(i),u=[`Original error: ${t}`,`Extension source: ${l.url}`];return n&&u.push(n),{category:"browser-extension",severity:"warning",origin:"runtime",sourceLabel:"Extension",fileId:null,line:l.line??s,column:l.column??a,approximateLocation:!1,message:"Browser extension script attempted to access an API unavailable inside the isolated preview.",detail:u.join(`
`),fatalToPreview:!1}}const c=jo(r,n,e.files);if(c){const l=mn.test(t),u=e.isPromiseRejection?`Unhandled promise rejection: ${t}`:t;return{category:l?"sandbox-compatibility":"project-runtime",severity:l?"warning":"error",origin:"runtime",sourceLabel:l?"Compatibility":"Runtime",fileId:c.file.id,line:s??c.line,column:a??c.column,approximateLocation:!c.exact&&!s,message:u,detail:n,fatalToPreview:!l}}const d=So(r,n);return d?{category:"external-library",severity:"error",origin:"runtime",sourceLabel:"External",fileId:null,line:s,column:a,approximateLocation:!1,message:e.isPromiseRejection?`Unhandled promise rejection: ${t}`:t,detail:n||`External script: ${d}`,fatalToPreview:!0}:mn.test(t)?{category:"sandbox-compatibility",severity:"warning",origin:"runtime",sourceLabel:"Compatibility",fileId:null,line:s,column:a,approximateLocation:!1,message:`${t} (Preview sandbox restricts same-origin browser storage and service worker APIs.)`,detail:n||(r?`Source: ${r}`:""),fatalToPreview:!1}:r==="about:srcdoc"&&e.activePageId&&e.files[e.activePageId]?{category:"project-runtime",severity:"error",origin:"runtime",sourceLabel:"Runtime",fileId:e.activePageId,line:s,column:a,approximateLocation:!0,message:e.isPromiseRejection?`Unhandled promise rejection: ${t}`:t,detail:n,fatalToPreview:!0}:{category:"unknown",severity:"error",origin:"runtime",sourceLabel:"Unknown",fileId:null,line:s,column:a,approximateLocation:!1,message:e.isPromiseRejection?`Unhandled promise rejection: ${t}`:t,detail:n||(r?`Source: ${r}`:"Source location unavailable."),fatalToPreview:!0}}function vn(e){return{id:`runtime:${e.category}:${ce("problem")}`,severity:e.severity,origin:e.origin,sourceCategory:e.category,sourceLabel:e.sourceLabel,file:e.fileId,line:e.line,column:e.column,message:e.message,detail:e.detail||void 0,approximateLocation:e.approximateLocation}}function dr(e,t){return{id:`resource:${e.referencingFile}:${e.missingPath}`,severity:"warning",origin:"resource",sourceCategory:"project-resource",sourceLabel:e.kind==="css"?"Stylesheet":e.kind==="js"?"Script":"Asset",file:t,message:`Missing ${e.kind} resource: ${e.missingPath}`,detail:`Referenced from ${e.referencingFile}`}}function Po(){const e=O(R=>R.workspace),t=O(R=>R.assets),r=O(R=>R.previewBundle),n=O(R=>R.missingPageState),s=O(R=>R.currentHash),a=!!(r.activeWebsitePageId||n),i=G(R=>R.previewDebounce),c=G(R=>R.consolePreserveLogs),d=ie(R=>R.restartNonce),l=g.useRef(null),u=g.useRef(""),f=g.useRef(null),p=g.useRef(0),m=g.useRef(null),h=g.useRef(null),w=g.useRef(null),_=g.useRef(null),I=g.useRef(null),M=g.useRef({x:0,y:0}),P=g.useRef(!1),x=g.useRef(c),v=g.useRef(null),E=g.useRef(0),S=g.useRef(0),y=g.useRef("live"),T=g.useRef({instanceId:"",windowStart:0,count:0,warned:!1});x.current=c;const j=g.useCallback(R=>{const q=l.current;if(!q)return;R?.resetRecovery!==!1&&(E.current=0),S.current+=1,v.current!==null&&(window.clearTimeout(v.current),v.current=null),m.current!==null&&(window.clearTimeout(m.current),m.current=null),h.current!==null&&(window.clearTimeout(h.current),h.current=null),u.current&&xe.releaseRuntimeInstance(u.current);const K=O.getState(),N=K.workspace,$=K.previewBundle,k=K.missingPageState,V=$.activeWebsitePageId?N.files[$.activeWebsitePageId]:null;if(!V&&!k)return;const J=p.current+1;p.current=J;const B=pa();u.current=B,f.current=N.id,P.current=!1;try{let z="";const U=[];let Y="live";if(k&&!V){z=hi({requestedPath:k.requestedPath,fromPath:k.fromPath,instanceId:B,revision:J});const X=Ge(N,k.fromPath);U.push({id:`missing-page:${k.fromPath}:${k.requestedPath}`,severity:"warning",origin:"resource",sourceLabel:"Navigation",file:X?.id??null,message:`Missing local page: ${k.requestedPath}`,detail:`Linked from ${k.fromPath}`}),Y="missing-page"}else if(V){const X=fi({workspace:N,pageFile:V,assets:K.assets,instanceId:B,revision:J,restoreScroll:M.current,restoreHash:K.currentHash});if(z=X.html,k){const te=Ge(N,k.fromPath);U.push({id:`missing-page:${k.fromPath}:${k.requestedPath}`,severity:"warning",origin:"resource",sourceLabel:"Navigation",file:te?.id??null,message:`Missing local page: ${k.requestedPath} (showing ${V.path})`,detail:`Linked from ${k.fromPath}`}),Y="missing-page"}for(const te of X.missingResources){const pe=Ge(N,te.referencingFile);U.push(dr(te,pe?.id??null))}for(const te of X.warnings)U.push({id:`warn:${te}`,severity:"warning",origin:"resource",sourceLabel:"Runtime",file:V.id,message:te});Y==="live"&&U.length>0&&(Y="warning")}y.current=Y,ie.getState().beginRun(J,{preserveLogs:x.current}),he.getState().setRuntimeProblems(U),ie.getState().setLastError(null),ie.getState().setStatus("updating"),U.length>0&&ie.getState().addSystemLog(U[0].message,"warn"),q.srcdoc=z,w.current=$,_.current=N.id,I.current=k?`${k.fromPath}->${k.requestedPath}`:null}catch(z){ie.getState().setStatus("error"),ie.getState().addSystemLog(z instanceof Error?z.message:"The preview document could not be built.","error")}},[]),F=g.useCallback(R=>{const q=l.current,K=u.current;if(!q||!K)return!1;const N=q.contentWindow;if(!N||!P.current||v.current!==null)return!1;for(const $ of R)N.postMessage({__ccHost:1,instanceId:K,type:"css-update",stylesheetPath:$.stylesheetPath,css:$.css,hasAssetTokens:$.hasAssetTokens},"*");return ie.getState().setStatus("updating"),v.current=window.setTimeout(()=>{v.current=null,j()},750),!0},[j]),C=g.useCallback(()=>{M.current={x:0,y:0},j()},[j]),D=g.useCallback(R=>{if(h.current!==null&&(window.clearTimeout(h.current),h.current=null),E.current>=2){ie.getState().setStatus("error"),ie.getState().setLastError(R),ie.getState().addSystemLog(R,"error");return}E.current+=1,ie.getState().addSystemLog(R,"warn"),he.getState().addRuntimeProblem({id:`escape:${p.current}:${E.current}`,severity:"warning",origin:"runtime",sourceCategory:"sandbox-compatibility",sourceLabel:"Navigation",file:O.getState().previewBundle.activeWebsitePageId,message:R}),j({resetRecovery:!1})},[j]),L=g.useCallback(()=>{if(!u.current||P.current)return;h.current!==null&&window.clearTimeout(h.current);const R=u.current,q=p.current,K=S.current,N=f.current,$=l.current;try{$?.contentWindow?.postMessage({__ccHost:1,instanceId:R,type:"probe"},"*")}catch{}h.current=window.setTimeout(()=>{h.current=null,!(P.current||u.current!==R||p.current!==q||S.current!==K||f.current!==N)&&O.getState().previewBundle.activeWebsitePageId&&D("Preview navigated outside the virtual project without a valid runtime handshake. Restored active page.")},650)},[D]);g.useEffect(()=>{const R=q=>{const K=l.current;if(!K||q.source!==K.contentWindow)return;if(q.data&&typeof q.data=="object"&&q.data.__codeCompilerHostFallback===1){D("Blocked an unexpected navigation that attempted to load the host application inside preview. Restored virtual project page.");return}const N=yo(q.data);if(!N||N.instanceId!==u.current||N.revision!==p.current)return;const $=O.getState();if(f.current&&$.workspace.id!==f.current)return;const k=ie.getState(),V=he.getState();if(!(N.type==="preview-ready"||N.type==="css-applied"||N.type==="navigate"||N.type==="navigate-back"||N.type==="navigate-home")){const B=Date.now(),z=T.current;if((z.instanceId!==N.instanceId||B-z.windowStart>=1e3)&&(z.instanceId=N.instanceId,z.windowStart=B,z.count=0,z.warned=!1),z.count+=1,z.count>120){z.warned||(z.warned=!0,k.addSystemLog("Preview message rate limit reached; throttling noisy output.","warn"));return}}switch(N.type){case"console":{const B={id:ce("log"),level:N.payload.level,args:N.payload.args,timestamp:N.payload.timestamp,origin:"user"};k.addLog(B);break}case"console-clear":k.clearLogs();break;case"runtime-error":{const{message:B,filename:z,stack:U,lineno:Y,colno:X}=N.payload,te=gn({message:B,filename:z,lineno:Y,colno:X,stack:U,files:$.workspace.files,activePageId:$.previewBundle.activeWebsitePageId});k.addLog({id:ce("log"),level:te.fatalToPreview?"error":"warn",args:[{text:te.fatalToPreview?`Uncaught ${B}`:te.message,detail:te.detail||void 0}],timestamp:Date.now(),origin:te.category==="browser-extension"?"system":"user",stack:te.detail||void 0}),V.addRuntimeProblem(vn(te)),te.fatalToPreview?(k.setStatus("error"),k.setLastError(te.message)):k.status==="live"&&k.setStatus("warning");break}case"promise-rejection":{const{message:B,stack:z}=N.payload,U=gn({message:B,stack:z,files:$.workspace.files,activePageId:$.previewBundle.activeWebsitePageId,isPromiseRejection:!0});k.addLog({id:ce("log"),level:U.fatalToPreview?"error":"warn",args:[{text:U.message,detail:U.detail||void 0}],timestamp:Date.now(),origin:U.category==="browser-extension"?"system":"user",stack:U.detail||void 0}),V.addRuntimeProblem(vn(U)),U.fatalToPreview?(k.setStatus("error"),k.setLastError(U.message)):k.status==="live"&&k.setStatus("warning");break}case"missing-resource":{const B=dr({referencingFile:$.previewBundle.activeWebsitePagePath??"index.html",missingPath:N.payload.path,kind:"asset"},$.previewBundle.activeWebsitePageId);V.addRuntimeProblem(B),k.addSystemLog(B.message,"warn"),k.status==="live"&&k.setStatus("warning");break}case"resource-error":{const B={id:`resource:${ce("problem")}`,severity:"warning",origin:"resource",sourceCategory:"project-resource",sourceLabel:"Resource",file:$.previewBundle.activeWebsitePageId,message:`${N.payload.message} (${N.payload.tag})`,detail:N.payload.url||void 0};V.addRuntimeProblem(B),k.addLog({id:ce("log"),level:"warn",args:[{text:B.message,detail:B.detail}],timestamp:Date.now(),origin:"system"}),k.status==="live"&&k.setStatus("warning");break}case"unsupported-capability":{const B={id:`cap:${N.payload.capability}:${ce("problem")}`,severity:"warning",origin:"runtime",sourceCategory:"sandbox-compatibility",sourceLabel:"Compatibility",file:$.previewBundle.activeWebsitePageId,message:N.payload.message};V.addRuntimeProblem(B),k.addSystemLog(N.payload.message,"warn"),k.status==="live"&&k.setStatus("warning");break}case"navigate":{M.current={x:0,y:0},$.navigatePreview(N.payload.href,{replace:N.payload.replace});break}case"navigate-back":{M.current={x:0,y:0},$.navigateBack();break}case"navigate-home":{M.current={x:0,y:0},$.navigateHome();break}case"assets-request":{const B=$.workspace.id,z=N.instanceId,U=N.revision,Y=N.payload.paths;(async()=>{const X=O.getState();if(X.workspace.id!==B||u.current!==z||p.current!==U)return;const te=[],pe=[];for(const ye of Y){const _e=Object.values(X.assets).find(ke=>ke.path===ye&&ke.projectId===B);if(!_e){pe.push({path:ye,found:!1});continue}const le=await jt(_e.id);if(!le){pe.push({path:ye,found:!1});continue}const Ne=await Kn(le);te.push(Ne),pe.push({path:ye,found:!0,mimeType:_e.mimeType,buffer:Ne}),xe.recordRuntimeDelivery(B,z,_e)}const Ee=l.current?.contentWindow;!Ee||u.current!==z||p.current!==U||Ee.postMessage({__ccHost:1,instanceId:z,type:"assets-hydrate",assets:pe},"*",te)})();break}case"fetch-resource":{const{requestId:B,url:z,method:U}=N.payload,Y=$.workspace.id,X=N.instanceId,te=N.revision,pe=$.previewBundle.activeWebsitePagePath??"index.html",Ee=Be(z,pe)??z,ye=Ge($.workspace,Ee);let _e=404,le="application/json; charset=utf-8",Ne=JSON.stringify({error:`Not found: ${Ee}`});if(ye)_e=200,Ne=U==="HEAD"?"":ye.content,le=ye.language==="json"?"application/json; charset=utf-8":ye.language==="html"?"text/html; charset=utf-8":ye.language==="css"?"text/css; charset=utf-8":ye.language==="javascript"?"text/javascript; charset=utf-8":"text/plain; charset=utf-8";else{const ke=dr({referencingFile:pe,missingPath:Ee,kind:"asset"},$.previewBundle.activeWebsitePageId);V.addRuntimeProblem(ke),k.addSystemLog(`fetch("${z}") 404: ${Ee} not found in project.`,"warn"),k.status==="live"&&k.setStatus("warning")}u.current===X&&p.current===te&&O.getState().workspace.id===Y&&K.contentWindow?.postMessage({__ccHost:1,instanceId:X,type:"fetch-resource-response",requestId:B,status:_e,contentType:le,body:Ne},"*");break}case"history-state":break;case"preview-ready":{P.current=!0,h.current!==null&&(window.clearTimeout(h.current),h.current=null),k.lastError||k.setStatus(y.current);break}case"css-applied":if(v.current===null)break;window.clearTimeout(v.current),v.current=null,k.setStatus(k.lastError?"error":y.current);break;case"scroll-position":M.current={x:N.payload.x,y:N.payload.y};break}};return window.addEventListener("message",R),()=>window.removeEventListener("message",R)},[D]),g.useEffect(()=>{if(!a){m.current!==null&&(window.clearTimeout(m.current),m.current=null),v.current!==null&&(window.clearTimeout(v.current),v.current=null),h.current!==null&&(window.clearTimeout(h.current),h.current=null),w.current=null,_.current=null,I.current=null,P.current=!1,he.getState().clearRuntimeProblems(),ie.getState().setLastError(null),ie.getState().setStatus("paused");return}const R=w.current,q=n?`${n.fromPath}->${n.requestedPath}`:null;if(!R||_.current!==e.id||I.current!==q){j();return}const K=bo(R,r,e.id,_.current);if(K.kind!=="none")return m.current!==null&&window.clearTimeout(m.current),m.current=window.setTimeout(()=>{if(m.current=null,K.kind==="css"&&F(K.cssPatches)){w.current=r;return}j()},i),()=>{m.current!==null&&(window.clearTimeout(m.current),m.current=null)}},[a,e.id,t,r,n,s,i,j,F]);const W=g.useRef(d);return g.useEffect(()=>{if(d===W.current)return;W.current=d;const R=O.getState();!R.previewBundle.activeWebsitePageId&&!R.missingPageState||j()},[d,j]),g.useEffect(()=>()=>{m.current!==null&&window.clearTimeout(m.current),v.current!==null&&window.clearTimeout(v.current),h.current!==null&&window.clearTimeout(h.current),u.current&&xe.releaseRuntimeInstance(u.current)},[]),{iframeRef:l,reload:C,onIframeLoad:L}}const Ao="allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock",Eo={starting:"Starting",live:"Live",updating:"Updating",paused:"Paused",error:"Error",warning:"Warning","missing-page":"404"},yn={desktop:Os,tablet:Vs,mobile:Us,custom:En};function bn(e,t,r){return Number.isFinite(e)?Math.min(r,Math.max(t,Math.round(e))):t}function _o(){const{iframeRef:e,reload:t,onIframeLoad:r}=Po(),n=ie(A=>A.status),s=O(A=>A.workspace),a=O(A=>A.previewBundle),i=O(A=>A.missingPageState),c=O(A=>A.previewMode),d=O(A=>A.navigationHistory),l=O(A=>A.navigationIndex),u=O(A=>A.setActiveWebsitePage),f=O(A=>A.setPreviewMode),p=O(A=>A.navigateBack),m=O(A=>A.navigateForward),h=O(A=>A.navigateHome),w=G(A=>A.previewPresetId),_=G(A=>A.previewWidth),I=G(A=>A.previewHeight),M=G(A=>A.fitPreview),P=G(A=>A.update),x=g.useRef(null),v=g.useRef(null),E=g.useRef(null),S=g.useRef(null),y=g.useRef(null),[T,j]=g.useState({width:0,height:0}),[F,C]=g.useState("fixed"),[D,L]=g.useState(!1),[W,R]=g.useState(!1),[q,K]=g.useState(!1),[N,$]=g.useState(String(_)),[k,V]=g.useState(String(I)),[J,B]=g.useState(!1),z=g.useMemo(()=>ga(s),[s]),U=s.activeFileId?s.files[s.activeFileId]??null:null,Y=U?.language==="markdown",X=c==="markdown"&&Y&&U!==null,te=a.activeWebsitePageId?s.files[a.activeWebsitePageId]??null:null,pe=i?i.requestedPath:te?.path??"No HTML page",Ee=l>0,ye=l>=0&&l<d.length-1,_e=!!(s.entryFileId&&s.files[s.entryFileId]&&(s.activeWebsitePageId!==s.entryFileId||i)),le=g.useMemo(()=>It.find(A=>A.id===w)??null,[w]),Ne=le?yn[le.kind]:yn.custom;g.useEffect(()=>{const A=v.current;if(!A||typeof ResizeObserver>"u")return;const re=new ResizeObserver(Re=>{const Ve=Re[0]?.contentRect;Ve&&j({width:Ve.width,height:Ve.height})});return re.observe(A),()=>re.disconnect()},[]),g.useEffect(()=>{$(String(_)),V(String(I))},[_,I]),g.useEffect(()=>{if(!W&&!q)return;const A=Re=>{const Ve=Re.target;W&&!E.current?.contains(Ve)&&R(!1),q&&!S.current?.contains(Ve)&&K(!1)},re=Re=>{Re.key==="Escape"&&(R(!1),K(!1))};return document.addEventListener("pointerdown",A),document.addEventListener("keydown",re),()=>{document.removeEventListener("pointerdown",A),document.removeEventListener("keydown",re)}},[W,q]);const ke=g.useCallback(()=>{const A=y.current;A&&(y.current=null,C(A.viewportMode),P({previewPresetId:A.presetId,previewWidth:A.width,previewHeight:A.height,fitPreview:A.fitPreview}))},[P]),Ze=g.useCallback(()=>{if(!y.current){const A=G.getState();y.current={viewportMode:F,presetId:A.previewPresetId,width:A.previewWidth,height:A.previewHeight,fitPreview:A.fitPreview}}C("fill"),B(!0),L(!1),K(!1),R(!1)},[F]),De=g.useCallback(()=>{B(!1),ke()},[ke]);g.useEffect(()=>{const A=()=>{document.fullscreenElement===x.current?Ze():J&&!document.fullscreenElement&&De()};return document.addEventListener("fullscreenchange",A),()=>document.removeEventListener("fullscreenchange",A)},[Ze,De,J]),g.useEffect(()=>{if(!J)return;const A=re=>{re.key==="Escape"&&!document.fullscreenElement&&De()};return window.addEventListener("keydown",A),()=>window.removeEventListener("keydown",A)},[J,De]);const Xt=g.useCallback(async()=>{const A=x.current;if(A){if(J){document.fullscreenElement===A&&await document.exitFullscreen().catch(()=>{}),De();return}document.fullscreenElement&&await document.exitFullscreen().catch(()=>{}),Ze();try{await A.requestFullscreen()}catch{}}},[J,Ze,De]),at=A=>{if(K(!1),A==="fill"){C("fill"),L(!1);return}if(C("fixed"),A==="custom"){P({previewPresetId:"custom"});return}const re=It.find(Re=>Re.id===A);re&&(P({previewPresetId:re.id,previewWidth:re.width,previewHeight:re.height}),L(!1))},it=()=>{const A=bn(Number(N),be.minWidth,be.maxWidth),re=bn(Number(k),be.minHeight,be.maxHeight);$(String(A)),V(String(re)),C("fixed"),P({previewPresetId:"custom",previewWidth:A,previewHeight:re}),L(!1)},ae=F==="fill",b=J?0:28,Q=ae?1:M?Math.min(1,Math.max(.1,(T.width-b)/_),Math.max(.1,(T.height-b)/I)):1,de=ae?"Fill viewport":le?le.label:`Custom (${_} × ${I})`,Se=!!(a.activeWebsitePageId||i);return o.jsxs("section",{ref:x,className:`preview-shell${J&&!document.fullscreenElement?" is-pseudo-fullscreen":""}${ae||X?" is-fill-viewport":""}${X?" is-markdown-mode":""}`,"aria-label":X?"Markdown preview":"Live preview",children:[o.jsxs("div",{className:"preview-toolbar",children:[X?o.jsxs("div",{className:"preview-md-indicator",title:U.path,children:[o.jsx(Pn,{size:12,strokeWidth:1.8,"aria-hidden":"true"}),o.jsx("span",{className:"preview-md-indicator__name",children:U.path}),o.jsx("span",{className:"preview-page-tag",children:"Markdown"})]}):o.jsxs(o.Fragment,{children:[o.jsxs("div",{className:"preview-nav-group",role:"group","aria-label":"Page navigation",children:[o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":"Back to previous page","data-tooltip":"Back","data-tooltip-align":"left",disabled:!Ee,onClick:()=>p(),children:o.jsx(gs,{size:13,strokeWidth:1.8})}),o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":"Forward to next page","data-tooltip":"Forward","data-tooltip-align":"left",disabled:!ye,onClick:()=>m(),children:o.jsx(vs,{size:13,strokeWidth:1.8})}),o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":"Go to entry page","data-tooltip":"Entry page","data-tooltip-align":"left",disabled:!_e,onClick:()=>h(),children:o.jsx(Rs,{size:13,strokeWidth:1.8})})]}),o.jsxs("div",{className:"menu-anchor preview-page-picker",ref:E,children:[o.jsxs("button",{type:"button",className:"ui-button ui-button--bordered ui-button--small preview-page-trigger","aria-haspopup":"listbox","aria-expanded":W,"aria-label":`Current preview page: ${pe}`,disabled:z.length===0,onClick:()=>{R(A=>!A),K(!1),L(!1)},title:pe,children:[o.jsx(Sn,{size:12,strokeWidth:1.8,"aria-hidden":"true"}),o.jsx("span",{className:"preview-page-trigger__text",children:pe}),o.jsx(mt,{size:11,strokeWidth:1.8,"aria-hidden":"true"})]}),W?o.jsx("div",{className:"menu preview-dropdown-menu",role:"listbox","aria-label":"Select preview page",children:z.map(A=>{const re=!i&&A.id===a.activeWebsitePageId;return o.jsxs("button",{type:"button",role:"option","aria-selected":re,className:"menu__item",title:A.path,onClick:()=>{u(A.id),R(!1)},children:[o.jsx("span",{className:"editor-file-menu__path",children:A.path}),A.id===s.entryFileId?o.jsx("span",{className:"preview-page-tag",children:"entry"}):null,re?o.jsx(tt,{size:11,"aria-hidden":"true"}):null]},A.id)})}):null]}),o.jsxs("div",{className:"menu-anchor",ref:S,children:[o.jsxs("button",{type:"button",className:"ui-button ui-button--bordered ui-button--small preview-preset-trigger","aria-haspopup":"listbox","aria-expanded":q,"aria-label":"Preview viewport mode",onClick:()=>{K(A=>!A),R(!1),L(!1)},children:[o.jsx(Ne,{size:12,strokeWidth:1.8,"aria-hidden":"true"}),o.jsx("span",{className:"preview-preset-trigger__text",children:de}),o.jsx(mt,{size:11,strokeWidth:1.8,"aria-hidden":"true"})]}),q?o.jsxs("div",{className:"menu preview-dropdown-menu",role:"listbox","aria-label":"Preview viewport presets",children:[o.jsxs("button",{type:"button",role:"option","aria-selected":ae,className:"menu__item",onClick:()=>at("fill"),children:[o.jsx("span",{className:"editor-file-menu__path",children:"Fill viewport (responsive)"}),ae?o.jsx(tt,{size:11,"aria-hidden":"true"}):null]}),o.jsx("div",{className:"menu__separator",role:"separator"}),It.map(A=>{const re=!ae&&le?.id===A.id;return o.jsxs("button",{type:"button",role:"option","aria-selected":re,className:"menu__item",onClick:()=>at(A.id),children:[o.jsx("span",{className:"editor-file-menu__path",children:A.label}),re?o.jsx(tt,{size:11,"aria-hidden":"true"}):null]},A.id)}),o.jsxs("button",{type:"button",role:"option","aria-selected":!ae&&!le,className:"menu__item",onClick:()=>at("custom"),children:[o.jsxs("span",{className:"editor-file-menu__path",children:["Custom (",_," × ",I,")"]}),!ae&&!le?o.jsx(tt,{size:11,"aria-hidden":"true"}):null]})]}):null]}),o.jsxs("div",{className:"preview-toolbar__size",children:[o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":"Custom preview size","aria-expanded":D,"data-tooltip":"Custom size",onClick:()=>{L(A=>!A),R(!1),K(!1)},children:o.jsx(En,{size:13,strokeWidth:1.8})}),D?o.jsxs("div",{className:"size-popover",role:"dialog","aria-label":"Custom preview dimensions",children:[o.jsxs("div",{className:"size-popover__row",children:[o.jsx("span",{className:"size-popover__label",children:"Fill viewport"}),o.jsx("button",{type:"button",role:"switch","aria-checked":ae,"aria-label":"Fill available viewport",className:"switch",onClick:()=>C(ae?"fixed":"fill")})]}),o.jsxs("div",{className:"size-popover__row",children:[o.jsx("label",{className:"size-popover__label",htmlFor:"preview-width",children:"Width"}),o.jsx("input",{id:"preview-width",className:"ui-input ui-input--number",type:"number",min:be.minWidth,max:be.maxWidth,value:N,onChange:A=>$(A.target.value),onKeyDown:A=>{A.key==="Enter"&&it()}})]}),o.jsxs("div",{className:"size-popover__row",children:[o.jsx("label",{className:"size-popover__label",htmlFor:"preview-height",children:"Height"}),o.jsx("input",{id:"preview-height",className:"ui-input ui-input--number",type:"number",min:be.minHeight,max:be.maxHeight,value:k,onChange:A=>V(A.target.value),onKeyDown:A=>{A.key==="Enter"&&it()}})]}),o.jsxs("div",{className:"size-popover__row",children:[o.jsx("span",{className:"size-popover__label",children:"Fit to available space"}),o.jsx("button",{type:"button",role:"switch","aria-checked":M,"aria-label":"Fit preview to available space",className:"switch",onClick:()=>P({fitPreview:!M})})]}),o.jsxs("div",{className:"size-popover__row",children:[o.jsx("span",{className:"size-popover__label"}),o.jsx("button",{type:"button",className:"ui-button ui-button--bordered ui-button--small",onClick:it,children:"Apply size"})]})]}):null]}),ae?null:o.jsxs("button",{type:"button",className:`ui-button ui-button--small${M?" is-active":""}`,"aria-pressed":M,onClick:()=>P({fitPreview:!M}),"data-tooltip":"Scale the preview to fit",children:[Math.round(Q*100),"%"]})]}),Y?o.jsx("button",{type:"button",className:`ui-button ui-button--bordered ui-button--small preview-md-toggle${X?" is-active":""}`,"aria-pressed":X,"data-tooltip":X?"Show Website Preview":"Show Markdown Preview",onClick:()=>f(X?"website":"markdown"),children:X?o.jsxs(o.Fragment,{children:[o.jsx(Cs,{size:12,strokeWidth:1.8,"aria-hidden":"true"}),o.jsx("span",{children:"Show Website Preview"})]}):o.jsxs(o.Fragment,{children:[o.jsx(xn,{size:12,strokeWidth:1.8,"aria-hidden":"true"}),o.jsx("span",{children:"Show Markdown Preview"})]})}):null,o.jsx("span",{className:"preview-toolbar__spacer"}),X?null:o.jsxs(o.Fragment,{children:[o.jsxs("span",{className:"preview-status","data-status":n,"aria-live":"polite",children:[o.jsx("span",{className:"preview-status__dot","aria-hidden":"true"}),Eo[n]]}),o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":"Reload preview","data-tooltip":"Reload preview (Ctrl+Enter)",onClick:t,children:o.jsx(zs,{size:13,strokeWidth:1.8})})]}),o.jsx("button",{type:"button",className:"ui-button ui-button--icon ui-button--small","aria-label":J?"Exit fullscreen preview":"Fullscreen preview","data-tooltip":J?"Exit fullscreen (Esc)":"Fullscreen preview",onClick:()=>void Xt(),children:J?o.jsx(Ls,{size:13,strokeWidth:1.8}):o.jsx(Fs,{size:13,strokeWidth:1.8})})]}),!X&&a.unsupportedNotices.length>0&&Se?o.jsx("div",{className:"preview-notice",role:"status",children:a.unsupportedNotices.join(" · ")}):null,o.jsxs("div",{ref:v,className:"preview-canvas",children:[X?o.jsx(fo,{file:U,fullscreen:J}):null,!X&&!Se?o.jsxs("div",{className:"preview-empty",role:"status",children:[o.jsx("div",{className:"preview-empty__title",children:"No HTML entry page"}),o.jsx("p",{className:"preview-empty__text",children:Y?"Select Show Markdown Preview above to render the active Markdown document, or import/create an HTML page for website preview.":"Create or import an HTML file to preview the workspace."})]}):null,Se?o.jsxs("div",{className:"preview-stage",hidden:X,style:ae?{width:"100%",height:"100%",margin:0,display:X?"none":void 0}:{width:_*Q,height:I*Q,display:X?"none":void 0},children:[o.jsx("iframe",{ref:e,name:ls,className:"preview-frame",title:"Sandboxed live preview",sandbox:Ao,referrerPolicy:"no-referrer",onLoad:r,style:ae?{width:"100%",height:"100%",transform:"none",border:0}:{width:_,height:I,transform:`scale(${Q})`,transformOrigin:"top left"}}),!ae&&M&&Q<.99?o.jsxs("span",{className:"preview-scale-note",children:[Math.round(Q*100),"% · ",_," × ",I]}):null]}):null]})]})}function Io(){const e=G(t=>t.theme);g.useEffect(()=>{const t=document.documentElement;t.dataset.theme=e;const r=document.querySelector('meta[name="color-scheme"]');r&&r.setAttribute("content",e==="dark"?"dark light":"light dark")},[e])}const Co=g.lazy(()=>we(()=>import("./ImportDialog-Cir2cgJl.js"),__vite__mapDeps([11,12,13,14,15,16,17,18]),import.meta.url).then(e=>({default:e.ImportDialog}))),No=g.lazy(()=>we(()=>import("./AssetsDialog-BfkbULfu.js"),__vite__mapDeps([19,12,13,14,15,16,17,18]),import.meta.url).then(e=>({default:e.AssetsDialog}))),Ro=g.lazy(()=>we(()=>import("./NewProjectDialog-X2IjdTfu.js"),__vite__mapDeps([20,12,13,14,15,16,18]),import.meta.url).then(e=>({default:e.NewProjectDialog}))),Mo=g.lazy(()=>we(()=>import("./ProjectsDialog-B1_-fhyM.js"),__vite__mapDeps([21,12,13,14,15,16,18]),import.meta.url).then(e=>({default:e.ProjectsDialog}))),To=g.lazy(()=>we(()=>import("./SettingsDialog-CuaEDhqg.js"),__vite__mapDeps([22,12,13,14,15,16,18]),import.meta.url).then(e=>({default:e.SettingsDialog}))),Fo=g.lazy(()=>we(()=>import("./ShortcutsDialog-B0l1oazr.js"),__vite__mapDeps([23,12,13,14,15,16,18]),import.meta.url).then(e=>({default:e.ShortcutsDialog}))),Lo=120,Oo=520;function $o(){Io(),ti();const e=O(P=>P.hydrated),t=O(P=>P.hydrate),r=O(P=>P.resetWorkspace),n=O(P=>P.persistenceEnabled),s=O(P=>P.saveError),a=G(P=>P.splitRatio),i=G(P=>P.panelHeight),c=G(P=>P.panelOpen),d=G(P=>P.previewOpen),l=G(P=>P.mobileView),u=G(P=>P.update),f=ie(P=>P.requestRestart),[p,m]=g.useState(null),[h,w]=g.useState(!1),_=g.useCallback(()=>m(null),[]);g.useEffect(()=>{t()},[t]),g.useEffect(()=>{!e||n||fe("warning",s??"Local storage is unavailable. Changes will be lost when this tab closes. Export a ZIP to keep your work.")},[e,n,s]),g.useEffect(()=>{const P=()=>{const x=O.getState();x.persistenceEnabled&&x.activeProject&&x.saveNow({projectId:x.activeProject.id})};return window.addEventListener("pagehide",P),document.addEventListener("visibilitychange",P),()=>{window.removeEventListener("pagehide",P),document.removeEventListener("visibilitychange",P)}},[]);const I=g.useCallback(()=>{f()},[f]);g.useEffect(()=>{const P=x=>{if(!(x.ctrlKey||x.metaKey)||x.altKey)return;const v=x.key.toLowerCase();if(v==="s"){x.preventDefault();const E=O.getState();if(!E.activeProject)return;E.saveNow({explicit:!0}).then(S=>fe(S?"success":"warning",S?"Project saved locally.":"Could not save the project."));return}if(v==="enter"){x.preventDefault(),I();return}if(x.key==="`"){x.preventDefault();const E=G.getState();E.update({panelOpen:!E.panelOpen});return}if(v===","){x.preventDefault(),m(E=>E==="settings"?null:"settings");return}if(!x.shiftKey&&/^[1-9]$/.test(x.key)){const E=O.getState(),S=E.workspace.fileOrder[Number(x.key)-1];if(!S||!E.workspace.files[S])return;x.preventDefault(),E.selectFile(S),u({activeFile:S})}};return window.addEventListener("keydown",P,!0),()=>window.removeEventListener("keydown",P,!0)},[I,u]);const M=async()=>{h||(w(!0),await r(),w(!1),m(null),I(),fe("success","Current project reset to the starter template."))};return e?o.jsxs("div",{className:"app-shell",children:[o.jsx(Pi,{onNewProject:()=>m("new-project"),onOpenProjects:()=>m("projects"),onOpenAssets:()=>m("assets"),onOpenSettings:()=>m("settings"),onOpenShortcuts:()=>m("shortcuts"),onOpenImport:()=>m("import"),onRequestReset:()=>m("reset")}),o.jsxs("div",{className:"workspace",children:[o.jsx("div",{className:"editor-column","data-visible":!d||l==="editor",style:{width:d?`${a*100}%`:"100%",flex:d?void 0:"1 1 auto"},children:o.jsx(Oi,{onNewProject:()=>m("new-project"),onOpenImport:()=>m("import")})}),d&&o.jsxs(o.Fragment,{children:[o.jsx(Dr,{orientation:"vertical",value:a,min:.25,max:.75,label:"Resize editor and preview",onChange:P=>u({splitRatio:P})}),o.jsx("div",{className:"preview-column","data-visible":l==="preview",children:o.jsx(_o,{})})]})]}),c?o.jsxs(o.Fragment,{children:[o.jsx(Dr,{orientation:"horizontal",value:i,min:Lo,max:Oo,label:"Resize developer panel",onChange:P=>u({panelHeight:P})}),o.jsx("div",{style:{height:i,flex:"none",minHeight:0},children:o.jsx(Yi,{})})]}):null,o.jsx(ai,{onOpenShortcuts:()=>m("shortcuts"),onOpenProjects:()=>m("projects")}),o.jsxs(g.Suspense,{fallback:null,children:[p==="new-project"?o.jsx(Ro,{open:!0,onClose:_}):null,p==="projects"?o.jsx(Mo,{open:!0,onClose:_,onNewProject:()=>m("new-project")}):null,p==="assets"?o.jsx(No,{open:!0,onClose:_}):null,p==="settings"?o.jsx(To,{open:!0,onClose:_}):null,p==="shortcuts"?o.jsx(Fo,{open:!0,onClose:_}):null,p==="import"?o.jsx(Co,{open:!0,onClose:_}):null]}),o.jsx(Sr,{open:p==="reset",title:"Reset current project?",description:"This replaces all files and assets in the current project with the starter template (index.html, style.css, script.js).",onClose:_,footer:o.jsxs(o.Fragment,{children:[o.jsx("button",{type:"button",className:"ui-button ui-button--bordered",onClick:_,children:"Cancel"}),o.jsx("button",{type:"button",className:"ui-button ui-button--danger",disabled:h,onClick:()=>void M(),children:h?"Resetting…":"Reset project"})]}),children:o.jsx("div",{className:"dialog-note",children:"Export a ZIP first if you want to keep the current project. Reset cannot be undone."})}),o.jsx(oi,{})]}):o.jsxs("div",{className:"app-boot",role:"status","aria-live":"polite",children:[o.jsx("span",{className:"app-boot__spinner","aria-hidden":"true"}),"Loading workspace…"]})}const Jo=Object.freeze(Object.defineProperty({__proto__:null,App:$o},Symbol.toStringTag,{value:"Module"}));export{Bo as A,bs as B,Wr as C,Sr as D,Xo as E,Pn as F,Ua as G,Ns as H,Ms as I,Dn as J,G as K,vt as L,Qs as M,Uo as N,It as O,Hr as P,Jo as Q,zs as R,Vo as S,pr as T,Cn as X,As as a,Sn as b,H as c,Pe as d,xi as e,ji as f,Go as g,Xr as h,rt as i,et as j,ms as k,ie as l,Ko as m,fe as n,sa as o,Ae as p,Jt as q,Be as r,xe as s,jt as t,O as u,ki as v,Is as w,_s as x,ur as y,ys as z};
