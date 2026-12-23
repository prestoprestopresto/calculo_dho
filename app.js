"use strict";
const L=DHO,$=id=>document.getElementById(id);
const names=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const localKey="dho-calendario-v1";
const now=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()];};
let [year,month]=now(),state=L.initial(year,month),mode="vacation",toastTimer,startupRemoved=0;
try{const saved=localStorage.getItem(localKey);if(saved){const restored=L.validate(JSON.parse(saved));state=restored.state;startupRemoved=restored.removed;}}catch(e){/* use clean state */}
function persist(){
 try{localStorage.setItem(localKey,JSON.stringify(state));$("storage-status").textContent="Dados armazenados neste navegador";}catch(e){$("storage-status").textContent="Salvamento local indisponível; use o arquivo .dho.";}
}
function notice(text){
 $("toast").textContent=text;$("toast").classList.add("show");clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$("toast").classList.remove("show"),4200);
}
function period(y,m){return names[m-1]+" de "+y;}
function dateLabel(date){const [y,m,d]=date.split("-");return d+"/"+m+"/"+y;}
function element(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function render(){
 const y=state.year,m=state.month,s=L.calculate(y,m,state.marks,state.options,state.custom);
 $("month").value=m;$("year").value=y;$("calendar-title").textContent=period(y,m);$("summary-month").textContent=period(y,m);
 $("prev").disabled=y===2000&&m===1;$("next").disabled=y===2100&&m===12;
 const grid=$("calendar"),offset=L.dayOfWeek(y,m,1),current=L.key(...now());grid.replaceChildren();
 for(let i=0;i<offset;i++)grid.append(element("div","empty"));
 for(const day of s.days){
  const cls=day.holiday?"holiday":day.weekend?"weekend":day.mark;
  const b=element("button","day"+(cls?" "+cls:"")+(day.date===current?" today":""));
  b.type="button";b.disabled=!day.work;
  const number=element("span","number",String(day.d));b.append(number);
  const label=day.holiday||(day.weekend?"FDS":day.mark==="vacation"?"Férias":day.mark==="leave"?"Abono":"");
  if(label)b.append(element("span","label",label));
  const desc=day.holiday?"Feriado: "+day.holiday:day.weekend?"Fim de semana":label||"Dia útil";
  b.setAttribute("aria-label",dateLabel(day.date)+", "+desc);b.title=desc;b.dataset.date=day.date;
  if(day.work){b.setAttribute("aria-pressed",String(!!day.mark));b.addEventListener("click",()=>markDay(day.date));}
  grid.append(b);
 }
 for(let i=offset+s.days.length;i%7!==0;i++)grid.append(element("div","empty"));
 for(const [id,value] of Object.entries({working:s.working,"original-target":s.originalTarget,vacations:s.vacations,leaves:s.leaves,absences:s.absences,net:s.net,target:s.target}))$(id).textContent=value;
 $("working-count").textContent=s.working+" dias";
 for(const [id,v] of [["bar-net",s.net],["bar-vacation",s.vacations],["bar-leave",s.leaves]])$(id).style.width=(s.working?v/s.working*100:0)+"%";
 $("bar").setAttribute("aria-label",s.net+" dias restantes, "+s.vacations+" férias, "+s.leaves+" abonos");
 $("clear").disabled=s.absences===0;
 const preview=$("holiday-preview");preview.replaceChildren();
 for(const day of s.days.filter(d=>d.holiday)){
  const tag=element("span","holiday-tag");tag.append(element("strong","",L.pad(day.d)+"/"+L.pad(m)),element("span","",day.holiday+(day.weekend?" · fim de semana":"")));preview.append(tag);
 }
 if(!preview.children.length)preview.append(element("span","no-holidays","Nenhum feriado configurado neste mês."));
 const predefined=L.hasPredefined(y);
 $("holiday-options-note").textContent=predefined?"Em "+y+", Carnaval, Paixão de Cristo e Corpus Christi já estão incluídos na relação predefinida de feriados. Estas opções só alteram os demais anos.":"Marque somente as datas sem expediente aplicáveis à sua localidade ou empresa.";
 document.querySelectorAll("[data-option]").forEach(el=>{el.checked=predefined||state.options[el.dataset.option];el.disabled=predefined;});
 const list=$("custom-holidays");list.replaceChildren();
 for(const [date,name] of Object.entries(state.custom).sort((a,b)=>a[0].localeCompare(b[0]))){
  const row=element("div","custom-row");const time=element("time","",dateLabel(date));time.dateTime=date;
  const remove=element("button","text-btn","Remover");remove.type="button";remove.setAttribute("aria-label","Remover feriado "+name+" em "+dateLabel(date));
  remove.onclick=()=>{delete state.custom[date];persist();render();notice("Data personalizada removida.");};
  row.append(time,element("span","",name),remove);list.append(row);
 }
}
function changePeriod(y,m){
 if(!L.validYear(y)||!L.validMonth(m)){notice("Informe um ano entre 2000 e 2100.");render();return;}
 state.year=y;state.month=m;persist();render();
}
function shift(step){let y=state.year,m=state.month+step;if(m===0){y--;m=12;}if(m===13){y++;m=1;}changePeriod(y,m);}
function markDay(date){
 if(!L.isWorking(date,state.options,state.custom))return;
 if(mode==="erase"||state.marks[date]===mode)delete state.marks[date];else state.marks[date]=mode;
 persist();render();const node=document.querySelector('[data-date="'+date+'"]');if(node)node.focus({preventScroll:true});
}
for(let i=0;i<names.length;i++){const option=element("option","",names[i]);option.value=i+1;$("month").append(option);}
$("month").onchange=e=>changePeriod(state.year,Number(e.target.value));
$("year").onchange=e=>changePeriod(Number(e.target.value),state.month);
$("year").addEventListener("keydown",e=>{if(e.key==="Enter")e.target.blur();});
$("prev").onclick=()=>shift(-1);$("next").onclick=()=>shift(1);
$("today").onclick=()=>{const [y,m]=now();changePeriod(y,m);};
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll("[data-mode]").forEach(el=>{const active=el===b;el.classList.toggle("selected",active);el.setAttribute("aria-pressed",String(active));});});
$("clear").onclick=()=>{if(!confirm("Remover todas as marcações de férias e abonos deste mês?"))return;const prefix=state.year+"-"+L.pad(state.month)+"-";for(const date of Object.keys(state.marks))if(date.startsWith(prefix))delete state.marks[date];persist();render();notice("Marcações do mês removidas.");};
$("toggle-holidays").onclick=()=>{const hidden=$("settings").hidden;$("settings").hidden=!hidden;$("toggle-holidays").setAttribute("aria-expanded",String(hidden));if(hidden&&!$("holiday-date").value)$("holiday-date").value=L.key(state.year,state.month,1);};
function reconcile(message){const removed=L.cleanMarks(state);persist();render();notice(message+(removed?" "+removed+" marcação(ões) de ausência removida(s) em dias não úteis.":""));}
document.querySelectorAll("[data-option]").forEach(el=>el.onchange=()=>{state.options[el.dataset.option]=el.checked;reconcile("Configuração de feriados atualizada.");});
$("holiday-form").onsubmit=e=>{e.preventDefault();const date=$("holiday-date").value,name=$("holiday-name").value.trim();if(!L.validDate(date)||!name){notice("Informe uma data e um nome válidos.");return;}state.custom[date]=name;$("holiday-name").value="";reconcile("Data personalizada salva.");};
$("open").onclick=()=>$("file").click();
$("file").onchange=async()=>{
 const f=$("file").files[0];$("file").value="";if(!f)return;
 try{
  if(f.size>10*1024*1024)throw new Error("Arquivo muito grande.");
  const {state:imported,removed}=L.validate(JSON.parse(await f.text()));
  if(!confirm("Abrir este arquivo e substituir os dados atuais do calendário?"))return;
  state=imported;persist();render();notice("Arquivo DHO recuperado."+(removed?" "+removed+" marcação(ões) inválida(s) removida(s).":""));
 }catch(e){notice("Não foi possível abrir: "+e.message);}
};
$("save").onclick=()=>{
 const data=JSON.stringify(state,null,2),url=URL.createObjectURL(new Blob([data],{type:"application/octet-stream"})),a=element("a");a.href=url;a.download="DHO_"+state.year+"-"+L.pad(state.month)+".dho";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notice("Arquivo .dho preparado com todos os meses e configurações.");
};
render();persist();
if(startupRemoved)notice(startupRemoved+" marcação(ões) de ausência removida(s) por coincidirem com dias não úteis.");
