/* Muestra en la portada y en noticias.html las noticias de la hoja de Google.
   1. Pinta enseguida la copia guardada (data/noticias.json y data/noticias/, que prepara noticias.py).
   2. Pide a la hoja las noticias marcadas «Publicar»: si algo cambió, lo muestra al momento, sin esperar a esa copia.
   Si Google no responde o la hoja no se puede leer, se queda la copia guardada.
   Si no hay noticias, la página muestra solo el recuadro de Facebook. */
(function(){
var API="https://script.google.com/macros/s/AKfycbyRFn3TsOS9m9U4CeNESvnAQyCGTpRdkZQVfUfuxCOpmX88ntduXyJPkD-xHH-uQoukjg/exec";   /* programa de la hoja: apps-script/Codigo.gs */
var MES=["ene","feb","mar","abr","may","jun","jul","ago","set","oct","nov","dic"];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e}
function enlace(t,h,fuera){var a=el("a","",t);a.href=h;if(fuera){a.target="_blank";a.rel="noopener noreferrer"}return a}
function titulo(t,b){var h=el(t,"",b[0]);h.appendChild(el("b","",b[1]));return h}
/* foto que todavía no está copiada en la web: la entrega el programa de la hoja */
var PF={};
function privada(id){return PF[id]||(PF[id]=pedir(API+"?foto="+id,20000,"json").then(function(j){if(!/^image\//.test(j.tipo))throw new Error(j.error);return"data:"+j.tipo+";base64,"+j.datos}))}
function tarjeta(n,portada,clase){
 var c=el("article","nw"+(clase?" "+clase:"")+(n.foto?" foto":"")),tx=el("div","nw-tx"),f=n.fecha.split("-"),url="noticias.html#"+n.id;
 if(!portada)c.id=n.id;
 if(n.foto){var ph=el("div","nw-ph"),im=el("img");im.alt="";im.loading="lazy";im.onerror=function(){ph.remove();c.classList.remove("foto")};ph.appendChild(im);
  if(n.foto.indexOf("drive:"))im.src=n.foto;else privada(n.foto.slice(6)).then(function(u){im.src=u},im.onerror);c.appendChild(ph)}
 var tm=el("time","",+f[2]+" "+MES[f[1]-1]+" "+f[0]);tm.dateTime=n.fecha;tx.appendChild(tm);
 var h=el("h3","",portada?"":n.titulo);if(portada)h.appendChild(enlace(n.titulo,url));tx.appendChild(h);
 if(n.texto)tx.appendChild(el("p","nw-p corta",n.texto));
 var ac=el("div","nw-ac");
 if(portada)ac.appendChild(enlace("Leer la noticia →",url));
 else{
  if(n.texto){var b=el("button","","Leer más");b.type="button";b.hidden=true;b.setAttribute("aria-expanded","false");b.onclick=function(){abrir(c,b.getAttribute("aria-expanded")!=="true")};ac.appendChild(b)}
  if(n.facebook)ac.appendChild(enlace("Ver en Facebook ↗",n.facebook,true));
 }
 tx.appendChild(ac);c.appendChild(tx);return c}
function abrir(c,si){var p=c.querySelector(".nw-p"),b=c.querySelector("button");if(!p||!b)return;p.classList.toggle("corta",!si);b.textContent=si?"Leer menos":"Leer más";b.setAttribute("aria-expanded",si);if(si)b.hidden=false}
/* «Leer más» solo aparece si el texto no entra completo */
function medir(){document.querySelectorAll(".nw-page .nw").forEach(function(c){var p=c.querySelector(".nw-p.corta"),b=c.querySelector("button");if(p&&b)b.hidden=p.scrollHeight<=p.clientHeight+2})}
/* el recuadro de Facebook se vuelve a dibujar con su ancho y alto nuevos */
function facebook(card,alto){card.querySelector(".fbx-top b").textContent="También en Facebook";card.querySelector(".fbx-top span").textContent="Se actualiza solo";
 var fr=card.querySelector(".fbx-fr");fr.dataset.fb="home";fr.dataset.h=alto;return card}
function portada(N){
 var w=O.w,fb=O.fb,head=el("div","nw-head"),d=el("div"),g=el("div","nw-home"+(N.length<3?" con"+N.length:""));
 d.appendChild(titulo("h2",["Actualidad y ","noticias"]));d.appendChild(el("p","","Lo que pasa en el centro: actividades, visitas y avances en campo."));
 var a=enlace("Ver todas las noticias →","noticias.html");a.className="nw-all";head.appendChild(d);head.appendChild(a);
 N.slice(0,3).forEach(function(n){g.appendChild(tarjeta(n,true,N.length===1?"sola":""))});
 if(N.length<3)g.appendChild(facebook(fb,520));
 w.replaceChildren(head,g)}
function pagina(N){
 var hd=O.hd,m=O.m,fb=O.fb,w=el("div","wrap"),g=el("div","nw-page"+(N.length===1?" con1":"")),l=el("div","nw-list"),as=el("aside");
 w.appendChild(titulo("h1",["Actualidad y ","noticias"]));w.appendChild(el("p","","Actividades, visitas, capacitaciones y resultados del centro, de lo más reciente a lo más antiguo."));
 hd.className="nw-hero";hd.replaceChildren(w);m.className="nw-main";
 N.forEach(function(n,i){l.appendChild(tarjeta(n,false,N.length===1?"sola":i===0||(i===N.length-1&&N.length%2===0)?"ancha":""))});
 as.appendChild(facebook(fb,620));g.appendChild(l);g.appendChild(as);
 var c=el("div","wrap");c.appendChild(g);m.replaceChildren(c);
 medir();if(document.fonts)document.fonts.ready.then(medir);ir()}
function ir(){var c=location.hash.length>1&&document.getElementById(decodeURIComponent(location.hash.slice(1)));if(c&&c.classList.contains("nw")){abrir(c,true);c.scrollIntoView()}}
/* ===== Lectura de la hoja: las mismas reglas que noticias.py ===== */
function simple(t){return t.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
function fecha(t){
 var m=/^(\d{1,2})([\/-])(\d{1,2})\2(\d{4})$/.exec(t),y,me,d;
 if(m){d=+m[1];me=+m[3];y=+m[4]}
 else if(m=/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/.exec(t)){d=+m[1];me=+m[2];y=2000+ +m[3]}
 else if(m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t)){d=+m[3];me=+m[2];y=+m[1]}
 else return null;
 var k=new Date(Date.UTC(y,me-1,d));return k.getUTCMonth()===me-1&&k.getUTCDate()===d?k.toISOString().slice(0,10):null}
function leer(F,fotos){
 var cab=F[0].map(simple),C=["fecha","titulo","texto","foto","facebook","publicar"],usados={},N=[];
 if(C.some(function(c){return cab.indexOf(c)<0}))throw new Error("faltan columnas");
 F.slice(1).forEach(function(f){
  var d={};C.forEach(function(c){d[c]=(f[cab.indexOf(c)]||"").trim()});
  if(["true","verdadero","si","x","1"].indexOf(simple(d.publicar))<0)return;
  var fe=fecha(d.fecha);if(!d.titulo||!fe)return;
  var base=fe+"-"+simple(d.titulo).replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,50).replace(/^-+|-+$/g,""),id=base,k=2,m;
  while(usados[id])id=base+"-"+k++;usados[id]=1;
  m=/(?:\/d\/|[?&]id=)([\w-]{20,})/.exec(d.foto);
  N.push({id:id,fecha:fe,titulo:d.titulo,texto:d.texto.replace(/\r/g,"").replace(/\n{2,}/g,"\n"),
   /* la foto copiada en la web, si ya está; si no, se pide al programa de la hoja */
   foto:m?fotos[m[1]]||"drive:"+m[1]:null,
   facebook:/^https:\/\/([\w-]+\.)*(facebook\.com|fb\.watch|fb\.com)\//.test(d.facebook)?d.facebook:""})});
 return N.map(function(n,i){return[n,i]}).sort(function(a,b){return a[0].fecha<b[0].fecha?1:a[0].fecha>b[0].fecha?-1:a[1]-b[1]}).map(function(x){return x[0]})}
/* ===== Arranque ===== */
var sec=document.getElementById("noticias"),O={fb:document.querySelector(".fbx-card")},visto="[]";
if(sec)O.w=sec.querySelector(".wrap");else{O.hd=document.querySelector("header");O.m=document.querySelector("main")}
[["w"],["hd"],["m"]].forEach(function(k){k=k[0];if(O[k])O[k+"0"]=[O[k].className,[].slice.call(O[k].childNodes)]});
var fr=O.fb.querySelector(".fbx-fr"),pa=O.fb.parentNode,sig=O.fb.nextSibling,F0=[O.fb.querySelector(".fbx-top b").textContent,O.fb.querySelector(".fbx-top span").textContent,fr.dataset.fb,fr.dataset.h];
function original(){
 ["w","hd","m"].forEach(function(k){if(O[k]){O[k].className=O[k+"0"][0];O[k].replaceChildren.apply(O[k],O[k+"0"][1])}});
 pa.insertBefore(O.fb,sig);O.fb.querySelector(".fbx-top b").textContent=F0[0];O.fb.querySelector(".fbx-top span").textContent=F0[1];fr.dataset.fb=F0[2];if(F0[3])fr.dataset.h=F0[3];else delete fr.dataset.h}
function mostrar(N){
 var s=JSON.stringify(N);if(s===visto)return;visto=s;
 if(!N.length)original();else(sec?portada:pagina)(N);
 dispatchEvent(new Event("resize"))}
function pedir(u,ms,como){
 var a=new AbortController(),t=setTimeout(function(){a.abort()},ms);
 return fetch(u,{signal:a.signal,credentials:"omit"}).then(function(r){if(!r.ok)throw new Error(r.status);return r[como]()}).finally(function(){clearTimeout(t)})}
function listo(){document.documentElement.classList.remove("nw-espera")}
if(!sec){addEventListener("resize",medir);addEventListener("hashchange",ir)}
setTimeout(listo,1500);
var hoja=pedir(API,12000,"json");hoja.catch(function(){});
pedir("data/noticias.json?t="+Math.floor(Date.now()/3e5),8000,"json").then(function(j){return j.noticias},function(){return[]}).then(function(G){
 var fotos={};G.forEach(function(n){if(n.foto)fotos[n.foto.replace(/^.*\/|\.jpg$/g,"")]=n.foto});
 mostrar(G);if(G.length)listo();
 return hoja.then(function(t){mostrar(leer(t.filas,fotos))})
}).catch(function(e){console.warn("Noticias: se usa la copia guardada.",e)}).then(listo);
})();
