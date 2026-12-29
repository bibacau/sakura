(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.StopwatchClock=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const empty=()=>({version:1,elapsedMs:0,running:false,engaged:false,laps:[]});
 function restore(raw){if(!raw||raw.version!==1||!Number.isFinite(raw.elapsedMs)||raw.elapsedMs<0)return empty();return {...empty(),...raw,running:raw.running===true&&Number.isFinite(raw.startedMono)&&Number.isFinite(raw.startedWall)&&typeof raw.clockId==='string',engaged:!!raw.engaged,laps:Array.isArray(raw.laps)?raw.laps.filter(n=>Number.isFinite(n)&&n>=0).slice(0,50):[]};}
 function elapsed(s,c){return s.elapsedMs+(s.running?Math.max(0,s.clockId===c.id?c.mono-s.startedMono:c.wall-s.startedWall):0);}
 function start(s,c){if(s.running)return s;return {...s,engaged:true,running:true,startedMono:c.mono,startedWall:c.wall,clockId:c.id};}
 function pause(s,c){return {...s,elapsedMs:elapsed(s,c),running:false};}
 function reset(){return {...empty(),engaged:true};}
 function lap(s,c){return s.running?{...s,laps:[elapsed(s,c),...s.laps].slice(0,50)}:s;}
 function format(ms){const total=Math.max(0,Math.floor(ms/10)),cs=total%100,seconds=Math.floor(total/100),h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;return [h,m,s].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(cs).padStart(2,'0');}
 return {empty,restore,elapsed,start,pause,reset,lap,format};
});
