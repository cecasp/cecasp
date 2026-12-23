/* Muestra en la portada y en noticias.html las noticias de la hoja de Google (data/noticias.json, que prepara noticias.py).
   Si no hay noticias, o el archivo no carga, la página se queda como está: con el recuadro de Facebook. */
(function(){
var MES=["ene","feb","mar","abr","may","jun","jul","ago","set","oct","nov","dic"];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e}
function enlace(t,h,fuera){var a=el("a","",t);a.href=h;if(fuera){a.target="_blank";a.rel="noopener noreferrer"}return a}
function titulo(t,b){var h=el(t,"",b[0]);h.appendChild(el("b","",b[1]));return h}
function tarjeta(n,portada,clase){
 var c=el("article","nw"+(clase?" "+clase:"")+(n.foto?" foto":"")),tx=el("div","nw-tx"),f=n.fecha.split("-"),url="noticias.html#"+n.id;
 if(!portada)c.id=n.id;
 if(n.foto){var ph=el("div","nw-ph"),im=el("img");im.src=n.foto;im.alt="";im.loading="lazy";ph.appendChild(im);c.appendChild(ph)}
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
 var sec=document.getElementById("noticias"),w=sec.querySelector(".wrap"),fb=sec.querySelector(".fbx-card"),head=el("div","nw-head"),d=el("div"),g=el("div","nw-home"+(N.length<3?" con"+N.length:""));
 d.appendChild(titulo("h2",["Actualidad y ","noticias"]));d.appendChild(el("p","","Lo que pasa en el centro: actividades, visitas y avances en campo."));
 var a=enlace("Ver todas las noticias →","noticias.html");a.className="nw-all";head.appendChild(d);head.appendChild(a);
 N.slice(0,3).forEach(function(n){g.appendChild(tarjeta(n,true,N.length===1?"sola":""))});
 if(N.length<3)g.appendChild(facebook(fb,520));
 w.replaceChildren(head,g)}
function pagina(N){
 var hd=document.querySelector("header"),m=document.querySelector("main"),fb=m.querySelector(".fbx-card"),w=el("div","wrap"),g=el("div","nw-page"+(N.length===1?" con1":"")),l=el("div","nw-list"),as=el("aside");
 w.appendChild(titulo("h1",["Actualidad y ","noticias"]));w.appendChild(el("p","","Actividades, visitas, capacitaciones y resultados del centro, de lo más reciente a lo más antiguo."));
 hd.className="nw-hero";hd.replaceChildren(w);m.className="nw-main";
 N.forEach(function(n,i){l.appendChild(tarjeta(n,false,N.length===1?"sola":i===0||(i===N.length-1&&N.length%2===0)?"ancha":""))});
 as.appendChild(facebook(fb,620));g.appendChild(l);g.appendChild(as);
 var c=el("div","wrap");c.appendChild(g);m.replaceChildren(c);
 medir();addEventListener("resize",medir);if(document.fonts)document.fonts.ready.then(medir);
 function ir(){var c=location.hash.length>1&&document.getElementById(decodeURIComponent(location.hash.slice(1)));if(c&&c.classList.contains("nw")){abrir(c,true);c.scrollIntoView()}}
 addEventListener("hashchange",ir);ir()}
var listo=function(){document.documentElement.classList.remove("nw-espera")};
setTimeout(listo,1500);
fetch("data/noticias.json?t="+Math.floor(Date.now()/3e5)).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
 if(!j.noticias.length)return;
 (document.getElementById("noticias")?portada:pagina)(j.noticias);dispatchEvent(new Event("resize"))
}).catch(function(){}).then(listo);
})();
