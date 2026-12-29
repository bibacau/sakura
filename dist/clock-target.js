(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClockTarget=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 function next(time,now=Date.now()){
  if(!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time||''))throw Error('Choose a valid alarm time.');
  const [h,m,s=0]=time.split(':').map(Number),due=new Date(now);due.setHours(h,m,s,0);
  if(due.getTime()<=now){due.setDate(due.getDate()+1);due.setHours(h,m,s,0);}
  return due.getTime();
 }
 function label(time,now=Date.now()){const due=new Date(next(time,now)),today=new Date(now),same=due.getFullYear()===today.getFullYear()&&due.getMonth()===today.getMonth()&&due.getDate()===today.getDate();return (same?'Today':'Tomorrow')+' · '+due.toLocaleDateString(undefined,{day:'numeric',month:'short'})+' at '+due.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit'});}
 return {next,label};
});
