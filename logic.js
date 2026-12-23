(function(root){
"use strict";
const pad=n=>String(n).padStart(2,"0");
const key=(y,m,d)=>y+"-"+pad(m)+"-"+pad(d);
const dayOfWeek=(y,m,d)=>new Date(Date.UTC(y,m-1,d)).getUTCDay();
const length=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const validYear=y=>Number.isInteger(y)&&y>=2000&&y<=2100;
const validMonth=m=>Number.isInteger(m)&&m>=1&&m<=12;
function validDate(s){
 if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const [y,m,d]=s.split("-").map(Number);
 return validYear(y)&&validMonth(m)&&d>=1&&d<=length(y,m);
}
function easter(y){
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
 const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),p=h+l-7*m+114;
 return new Date(Date.UTC(y,Math.floor(p/31)-1,p%31+1));
}
function relativeDate(y,offset){
 const e=easter(y); e.setUTCDate(e.getUTCDate()+offset);
 return key(e.getUTCFullYear(),e.getUTCMonth()+1,e.getUTCDate());
}
const optionDefaults={goodFriday:true,carnival:false,corpus:false};
// Datas de expediente fornecidas pelo usuário, válidas independentemente das opções.
const predefinedMovable={
 2026:{"02-16":"Carnaval","02-17":"Carnaval","04-03":"Paixão de Cristo","06-04":"Corpus Christi"},
 2027:{"02-08":"Carnaval","02-09":"Carnaval","03-26":"Paixão de Cristo","05-27":"Corpus Christi"},
 2028:{"02-28":"Carnaval","02-29":"Carnaval","04-14":"Paixão de Cristo","06-15":"Corpus Christi"}
};
const hasPredefined=y=>Object.hasOwn(predefinedMovable,y);
function holidays(y,options,custom){
 const h={
 [key(y,1,1)]:"Confraternização Universal",
 [key(y,4,21)]:"Tiradentes",
 [key(y,5,1)]:"Dia do Trabalho",
 [key(y,9,7)]:"Independência do Brasil",
 [key(y,10,12)]:"Nossa Senhora Aparecida",
 [key(y,11,2)]:"Finados",
 [key(y,11,15)]:"Proclamação da República",
 [key(y,12,25)]:"Natal"
 };
 if(y>=2024)h[key(y,11,20)]="Consciência Negra";
 if(hasPredefined(y)){
  h[key(y,1,25)]="Aniversário de São Paulo";
  h[key(y,7,9)]="Revolução Constitucionalista";
  h[key(y,12,31)]="Véspera de Ano Novo (sem expediente)";
  for(const [md,name] of Object.entries(predefinedMovable[y]))h[y+"-"+md]=name;
 }else{
  if(options.goodFriday)h[relativeDate(y,-2)]="Paixão de Cristo";
  if(options.carnival){h[relativeDate(y,-48)]="Carnaval";h[relativeDate(y,-47)]="Carnaval";}
  if(options.corpus)h[relativeDate(y,60)]="Corpus Christi";
 }
 for(const [date,name] of Object.entries(custom))if(date.startsWith(y+"-"))h[date]=h[date]&&h[date]!==name?h[date]+" • "+name:name;
 return h;
}
function isWorking(date,options,custom){
 if(!validDate(date))return false;
 const [y,m,d]=date.split("-").map(Number);
 return ![0,6].includes(dayOfWeek(y,m,d))&&!holidays(y,options,custom)[date];
}
function calculate(y,m,marks,options,custom){
 const h=holidays(y,options,custom); let working=0,vacations=0,leaves=0;
 const days=[];
 for(let d=1;d<=length(y,m);d++){
  const date=key(y,m,d),weekend=[0,6].includes(dayOfWeek(y,m,d)),holiday=h[date]||"",work=!weekend&&!holiday;
  const mark=work?marks[date]||"":""; if(work){working++;if(mark==="vacation")vacations++;if(mark==="leave")leaves++;}
  days.push({date,d,weekend,holiday,work,mark});
 }
 const absences=vacations+leaves,net=working-absences;
 return {days,working,vacations,leaves,absences,net,originalTarget:Math.round(working*.6),target:Math.round(net*.6)};
}
function cleanMarks(state){
 let count=0;const byYear={};for(const date of Object.keys(state.marks)){
  const [y,m,d]=date.split("-").map(Number);
  byYear[y]??=holidays(y,state.options,state.custom);
  if(!validDate(date)||[0,6].includes(dayOfWeek(y,m,d))||byYear[y][date]){delete state.marks[date];count++;}
 }return count;
}
function initial(y,m){return {format:"DHO",version:1,year:y,month:m,options:{...optionDefaults},custom:{},marks:{}};}
function validate(data){
 if(!data||typeof data!=="object"||data.format!=="DHO"||data.version!==1||!validYear(data.year)||!validMonth(data.month))throw new Error("Formato DHO inválido ou versão incompatível.");
 for(const field of ["options","custom","marks"])if(!data[field]||typeof data[field]!=="object"||Array.isArray(data[field]))throw new Error("Arquivo DHO incompleto.");
 const state=initial(data.year,data.month);
 for(const option of Object.keys(optionDefaults)){if(typeof data.options[option]!=="boolean")throw new Error("Configuração de feriados inválida.");state.options[option]=data.options[option];}
 for(const [date,name] of Object.entries(data.custom)){if(!validDate(date)||typeof name!=="string"||!name.trim()||name.length>100)throw new Error("Feriado personalizado inválido.");state.custom[date]=name.trim();}
 for(const [date,value] of Object.entries(data.marks)){if(!validDate(date)||!["vacation","leave"].includes(value))throw new Error("Marcação de ausência inválida.");state.marks[date]=value;}
 const removed=cleanMarks(state);return {state,removed};
}
const api={pad,key,dayOfWeek,length,validYear,validMonth,validDate,easter,relativeDate,hasPredefined,holidays,isWorking,calculate,cleanMarks,initial,validate};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.DHO=api;
})(globalThis);
