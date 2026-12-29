(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WidgetDisplay=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const ids=['sakura','graphite','moss','cats','forest','ocean'],legacy={blossom:'sakura',aurora:'ocean',paper:'moss',stars:'graphite'};
 function theme(id,app='sakura'){id=!id||id==='app'?app:legacy[id]||id;return ids.includes(id)?id:'sakura';}
 function labels(kind,due,zone){if(!due)return {primary:'—',day:'',symbol:'sun'};const d=new Date(due),opts=zone?{timeZone:zone}:{};const hour=Number(new Intl.DateTimeFormat('en-GB',{...opts,hour:'numeric',hourCycle:'h23'}).format(d));return {primary:new Intl.DateTimeFormat('en-GB',kind==='date'?{...opts,day:'numeric',month:'short'}:{...opts,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d),day:new Intl.DateTimeFormat('en-GB',kind==='date'?{...opts,weekday:'short'}:{...opts,weekday:'short',day:'numeric',month:'short'}).format(d),symbol:hour<12?'sun':'moon'};}
 function relative(due,now=Date.now()){const minutes=Math.max(1,Math.ceil((due-now)/60000));return minutes<60?'in '+minutes+' min':minutes<1440?'in '+Math.floor(minutes/60)+' h'+(minutes%60?' '+minutes%60+' min':''):'in '+Math.ceil(minutes/1440)+' days';}
 return {ids,theme,labels,relative};
});
