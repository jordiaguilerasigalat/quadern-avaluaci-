/* ============================================================================
   Cuaderno del profesor · Accesibilidad y render principal
   js/ui/render-accesibilidad.js
   ============================================================================ */

/* =================================================================
   Arranque
   ================================================================= */
/* Conservación de scroll: al marcar un criterio, poner una nota, etc., la app
   se re-renderiza entera; sin esto, la página y las listas con scroll interno
   (como la lista de criterios) saltarían arriba con cada clic. Se conserva la
   posición solo cuando la vista es la misma; al navegar a otra pantalla o
   pestaña se empieza arriba, como es natural. */
let _lastViewSig=null;
/* =================================================================
   v3 · ACCESIBILIDAD
   Tras cada pintado: los botones que solo tienen un icono reciben un
   nombre legible para lectores de pantalla (VoiceOver, TalkBack); los
   elementos pulsables que no son botones (filas, tarjetas) se pueden
   alcanzar con Tab y activar con Intro/Espacio; Escape cierra la
   ventana que esté abierta.
   ================================================================= */
const _A11Y_ICONOS={"×":"Cerrar","✕":"Cerrar","🗑":"Eliminar","🗑️":"Eliminar","📋":"Copiar o pegar","⚡":"Rellenar vacíos","＋":"Añadir","+":"Añadir","👁️":"Ver evolución","✏️":"Editar","🖨️":"Imprimir","🔁":"Recuperación","⏱️":"Cronómetro","🌙":"Cambiar tema","☀️":"Cambiar tema","🖥️":"Cambiar ancho","↺":"Restablecer","▲":"Subir","▼":"Bajar","←":"Anterior","→":"Siguiente"};
function accesibilidadPasada(raiz){
  raiz.querySelectorAll("button:not([aria-label])").forEach(b=>{
    const t=(b.textContent||"").trim();
    const soloIcono=!/[A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/.test(t);
    if(b.title && soloIcono) b.setAttribute("aria-label",b.title);
    else if(soloIcono){ const k=_A11Y_ICONOS[t]; if(k) b.setAttribute("aria-label",k); }
  });
  raiz.querySelectorAll("[onclick]:not(button):not(a):not(input):not(select):not(label):not(option):not([role])").forEach(el=>{
    if(el.classList.contains("modal-overlay")) return;
    // Una fila o tarjeta que ya contiene botones o campos no se anuncia como botón
    // (un botón dentro de otro confunde al lector de pantalla); sus botones siguen accesibles.
    if(el.querySelector("button,a[href],input,select,textarea")) return;
    el.setAttribute("role","button");
    if(!el.hasAttribute("tabindex")) el.setAttribute("tabindex","0");
  });
  // v3: campos y desplegables sin nombre: el de su columna o el del texto que los acompaña.
  raiz.querySelectorAll('input:not([type="hidden"]):not([aria-label]),select:not([aria-label]),textarea:not([aria-label])').forEach(el=>{
    if(el.title || el.getAttribute("aria-labelledby") || (el.labels && el.labels.length)) return;
    let n=_a11yNombreCampo(el); if(n){ n=n.replace(/[⇅▲▼]/g,"").trim(); if(window.traduirText) n=window.traduirText(n); el.setAttribute("aria-label",n); }
  });
}
function _a11yTexto(nodo){
  const c=nodo.cloneNode(true); c.querySelectorAll("button,select,input").forEach(x=>x.remove());
  return (c.textContent||"").replace(/\s+/g," ").trim();
}
/* Campos sin texto visible al lado: el contexto lo da la pantalla, así que el nombre se pone aquí. */
const _A11Y_CAMPOS={fT:"Tipo de actividad",fB:"Bloque de calificación",gpNombre:"Nombre del grupo",calSel:"Actividad que se califica",
  convFiltroAlumno:"Filtrar por alumno/a",convFiltroTipo:"Filtrar por tipo",famFiltroAlumno:"Filtrar por alumno/a",famFiltroMedio:"Filtrar por medio de contacto",
  repGrupoSel:"Periodo del informe",trimSel:"Periodo",agMesInput:"Elegir mes",gpProgramacion:"Programación de aula del grupo",
  agFiltroSel:"Filtrar el calendario por grupo",agFiltroTipoSel:"Filtrar el calendario por tipo",rfFiltroInput:"Filtrar planes de refuerzo",
  rpFiltroInput:"Filtrar planes de repetición",reFiltroInput:"Filtrar reuniones"};
function _a11yNombreCampo(el){
  if(el.id && _A11Y_CAMPOS[el.id]) return _A11Y_CAMPOS[el.id];
  const td=el.closest("td");
  if(td){
    const tabla=td.closest("table"), filas=tabla && tabla.tHead && tabla.tHead.rows;
    if(filas && filas.length){
      let x=0; for(let c=td.previousElementSibling;c;c=c.previousElementSibling) x+=c.colSpan||1;
      for(let i=filas.length-1;i>=0;i--){ let pos=0;
        for(const th of filas[i].cells){ const w=th.colSpan||1; if(x>=pos && x<pos+w){ const t=_a11yTexto(th); if(t) return t; break; } pos+=w; } }
    }
  }
  if(el.placeholder) return el.placeholder;
  const prev=el.previousElementSibling, t=prev && _a11yTexto(prev);
  if(t && t.length<=40) return t.replace(/[:：]\s*$/,"");
  if(el.type==="month") return "Mes";
  if(el.type==="date") return "Fecha";
  return "";
}
document.addEventListener("keydown",e=>{
  const el=e.target;
  if((e.key==="Enter"||e.key===" ") && el && el.getAttribute && el.getAttribute("role")==="button" && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)){
    e.preventDefault(); el.click(); return;
  }
  if(e.key==="Escape" && !document.querySelector(".dlg-overlay") && !_buscarModalEl){
    const abiertas=[...document.querySelectorAll(".modal-overlay")];
    const top=abiertas[abiertas.length-1];
    if(top){ const x=top.querySelector(".modal-close"); if(x){ e.preventDefault(); x.click(); } }
  }
});
new MutationObserver(ms=>{ for(const m of ms) m.addedNodes.forEach(n=>{ if(n.nodeType===1 && n.classList && n.classList.contains("modal-overlay")) try{ accesibilidadPasada(n); }catch(e){} }); }).observe(document.body,{childList:true});
/* Posició de la pantalla entre repintats: desplaçament de la finestra, de cada
   caixa .scroll del contingut (no dels modals) i el camp on estava el cursor.
   Així, en editar un alumne/a de la llista, la pantalla no torna dalt i el
   cursor continua en el camp següent. */
function _clauFocus(el){
  if(!el || el===document.body || !el.tagName || !document.getElementById("app")?.contains(el)) return null;
  if(el.id) return {id:el.id};
  const anc=el.closest("[data-id]"); if(!anc) return null;
  const tots=[...anc.querySelectorAll("input,select,textarea,button")];
  return {dataId:anc.getAttribute("data-id"), tag:anc.tagName, i:tots.indexOf(el)};
}
function _tornarFocus(k){
  if(!k || document.querySelector(".modal-overlay")) return;
  let el=null;
  if(k.id) el=document.getElementById(k.id);
  else{
    const anc=[...document.querySelectorAll(k.tag+"[data-id]")].find(x=>x.getAttribute("data-id")===k.dataId);
    if(anc) el=[...anc.querySelectorAll("input,select,textarea,button")][k.i];
  }
  if(el && el!==document.activeElement){ try{ el.focus({preventScroll:true}); }catch(e){} }
}
function _cxScroll(){ return [...document.querySelectorAll("#app .scroll")].filter(el=>!el.closest(".modal-overlay")); }
function capturarPosicio(){
  return {y:window.scrollY||0, x:window.scrollX||0, inner:_cxScroll().map(el=>[el.scrollTop,el.scrollLeft]), focus:_clauFocus(document.activeElement)};
}
function restaurarPosicio(pos){
  if(!pos) return;
  _tornarFocus(pos.focus);
  _cxScroll().forEach((el,i)=>{ const v=pos.inner[i]; if(v){ el.scrollTop=v[0]; el.scrollLeft=v[1]; } });
  window.scrollTo(pos.x,pos.y);
}
/* Repinta el grup sense moure la pantalla (les funcions que criden
   renderShell() directament, sense passar per render()). */
function repintarGrupQuiet(){ const pos=capturarPosicio(); renderShell(); restaurarPosicio(pos); }
/* ---- «← Tornar»: historial de pantalles (només en memòria, no es guarda) ----
   Cada vegada que canvia la pantalla (mode, grup, secció, pestanya, examen, pla…)
   es guarda on estàvem; el botó «← Tornar» de la barra superior hi torna. */
const NAV_CLAUS=["appMode","grupoId","tab","corTab","corExamId","corVarId","calAct","reTab","reId","rfTab","rfId","rpTab","rpId","neTab","neId","progId","progTab","progDetTab","fichaAlumnoId","convId","convVista","docsTab","pdCurs","segAct"];
let _navPila=[], _navActual=null, _navTornant=false;
function _navFoto(){ const f={}; NAV_CLAUS.forEach(k=>{ f[k]=state.ui[k]; }); return f; }
function _navClau(f){ return NAV_CLAUS.map(k=>f[k]==null?"":String(f[k])).join("|"); }
function _navRegistrar(){
  if(_mostrarBienvenida) return;
  const f=_navFoto();
  if(_navActual && _navClau(f)!==_navClau(_navActual) && !_navTornant){
    _navPila.push(_navActual); if(_navPila.length>50) _navPila.shift();
  }
  _navTornant=false; _navActual=f;
}
function navPotTornar(){ return _navPila.length>0; }
/* Botó flotant «← Tornar» (baix a l'esquerra): sempre a la vista, encara que la barra
   de dalt haja quedat fora de la pantalla en fer scroll (p. ex. dins del Corrector). */
function navPintarFlotant(){
  let b=document.getElementById("navFab");
  const mostrar=!_mostrarBienvenida && navPotTornar();
  if(!mostrar){ if(b) b.hidden=true; return; }
  if(!b){ b=document.createElement("button"); b.id="navFab"; b.type="button"; b.className="home-fab nav-fab";
    b.title="Tornar a la pantalla anterior"; b.setAttribute("aria-label","Tornar a la pantalla anterior");
    b.innerHTML="←<span class=\"tb-txt\"> Tornar</span>"; b.onclick=()=>navTornar(); document.body.appendChild(b); }
  b.hidden=false;
}
/* En pantalles estretes, els botons flotants s'aparten mentre es baixa la pàgina
   (tapaven noms) i tornen en pujar o en arribar dalt de tot. */
(function(){
  let y0=0;
  window.addEventListener("scroll",()=>{
    const y=window.scrollY||0, d=y-y0;
    if(Math.abs(d)<12) return;
    document.body.classList.toggle("fab-amagat", d>0 && y>80);
    y0=y;
  },{passive:true});
})();
window.navTornar=()=>{
  while(_navPila.length){
    const f=_navPila.pop();
    // Un grup, examen o pla que ja no existeix no és un lloc on tornar.
    if(f.grupoId && !state.grupos.some(g=>g.id===f.grupoId)) continue;
    if(typeof cerrarImprimible==="function") cerrarImprimible();
    Object.assign(state.ui,f); _navTornant=true; save(); render(); return;
  }
  irInicio();
};
function render(){
  _invalidarCaches();
  try{ _navRegistrar(); }catch(e){}
  const sig=[_mostrarBienvenida?1:0,state.ui.appMode,state.ui.grupoId,state.ui.tab,state.ui.trim,
             state.ui.corTab,state.ui.corExamId,state.ui.corAlId,state.ui.calAct,
             state.ui.reTab,state.ui.reId,state.ui.reModalNueva,
             state.ui.rfTab,state.ui.rfId,state.ui.rfModalNueva,
             state.ui.rpTab,state.ui.rpId,state.ui.rpModalNueva,
             state.ui.neTab,state.ui.neId,state.ui.neModalCrear?1:0,state.ui.prepNuevoModal?1:0,state.ui.pdCurs].join("|");
  const mismaVista = sig===_lastViewSig;
  _lastViewSig=sig;
  const pos = mismaVista? capturarPosicio() : null;

  const tabs=document.getElementById("groupTabs"), bar=document.getElementById("backupBar"), header=document.getElementById("appHeader");
  try{
    if(_mostrarBienvenida){
      if(header) header.style.display="none";
      tabs.style.display="none"; bar.style.display="none";
      document.getElementById("app").innerHTML=renderBienvenidaHTML();
    }else if(state.ui.appMode==="inicio"){
      if(header) header.style.display="";
      tabs.style.display="none"; bar.style.display="";
      renderTopBar(); renderHome();
    }else if(state.ui.appMode==="corrector"){
      if(header) header.style.display="";
      tabs.style.display=""; bar.style.display="";
      renderCorrectorApp();
    }else if(state.ui.appMode==="reuniones"){
      if(header) header.style.display="";
      tabs.style.display="none"; bar.style.display="";
      renderTopBar(); renderReunionesApp();
    }else if(state.ui.appMode==="refuerzo"){
      if(header) header.style.display="";
      tabs.style.display="none"; bar.style.display="";
      renderTopBar(); renderRefuerzoApp();
    }else if(state.ui.appMode==="repeticion"){
      if(header) header.style.display="";
      tabs.style.display="none"; bar.style.display="";
      renderTopBar(); renderRepeticionApp();
    }else if(state.ui.appMode==="pendents"){
      if(header) header.style.display="";
      tabs.style.display=""; bar.style.display="";
      renderTopBar(); renderPendentsApp();
    }else if(state.ui.appMode==="nese"){
      if(header) header.style.display="";
      tabs.style.display="none"; bar.style.display="";
      renderTopBar(); renderNeseApp();
    }else if(state.ui.appMode==="programacion"){
      if(header) header.style.display="";
      tabs.style.display="none"; bar.style.display="";
      renderTopBar(); renderProgramacionApp();
    }else if(state.ui.appMode==="biblioteca"){
      if(header) header.style.display="";
      tabs.style.display="none"; bar.style.display="";
      renderTopBar(); renderBibliotecaApp();
    }else if(state.ui.appMode==="memoria"){
      if(header) header.style.display="";
      tabs.style.display="none"; bar.style.display="";
      renderTopBar(); renderMemoriaApp();
    }else{
      if(header) header.style.display="";
      tabs.style.display=""; bar.style.display="";
      renderShell();
    }
  }catch(err){
    const appEl=document.getElementById("app");
    if(appEl) appEl.innerHTML=`<div class="card" style="border-color:var(--danger)">
      <h2 style="color:var(--danger)">⚠️ Ha habido un problema al mostrar esta pantalla</h2>
      <p class="sub">Prueba a recargar la página, o vuelve a Inicio con el botón de arriba. Si sigue pasando, haz una captura de este mensaje (con el detalle técnico) y compártela para poder arreglarlo. Tus datos no se han perdido.</p>
      <details style="margin-top:8px"><summary style="cursor:pointer;font-size:13px;color:var(--mut)">Detalle técnico</summary>
        <pre style="white-space:pre-wrap;font-size:11.5px;color:var(--mut);background:var(--surface);padding:10px;border-radius:8px;margin-top:6px">Pantalla: ${esc(state.ui.appMode||"")}
${esc(err.message||String(err))}
${esc(err.stack||"")}</pre>
      </details>
    </div>`;
    console.error("Error al renderizar la pantalla '"+state.ui.appMode+"':", err);
  }

  try{ navPintarFlotant(); }catch(e){}
  try{ accesibilidadPasada(document); }catch(e){}
  if(mismaVista){
    restaurarPosicio(pos);
  }else{
    window.scrollTo(0,0);
    const appEl=document.getElementById("app");
    appEl.classList.remove("view-enter"); void appEl.offsetWidth; appEl.classList.add("view-enter");
  }
}
