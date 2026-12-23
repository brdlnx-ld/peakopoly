let tradeState=null,tradeBusy=false,tradeMessage='',tradeDraft=null;
const tq=s=>document.querySelector(s);
const te=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pounds=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0}).format(n);
const when=n=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'}).format(n);
const person=id=>tradeState.players[id]?.name||'Unavailable player';
const pendingTrade=()=>{try{return JSON.parse(localStorage.getItem('peak-pending')||'null');}catch{return {action:'unknown'};}};
const tradeButton=(text,action,id='',cls='')=>`<button class="${cls}" data-trade-action="${action}" data-id="${te(id)}">${text}</button>`;
function tradeAssets(ids,cash){return [...ids.map(id=>te(tradeState.board[id]?.name||'Unavailable asset')),pounds(cash)].join(' + ');}
function deskQuote(args){
 const value=ids=>ids.reduce((n,id)=>n+tradeState.board[id].price+tradeState.assets[id].level*(tradeState.board[id].upgrade||0),0);
 const gv=value(args.give),wv=value(args.want),barter=!!args.give.length&&!!args.want.length;
 return {fromFee:Math.ceil((barter?args.wantCash+gv:Math.max(args.wantCash,gv))/4),toFee:Math.ceil((barter?args.giveCash+wv:Math.max(args.giveCash,wv))/4)};
}
function tradeTerms(t){
 if(t.termsVersion!==2||!t.quote)return '<p>Old trade terms: counter or cancel this offer to review the current bank fees.</p>';
 const q=t.quote;return `<section class="card bank-breakdown"><h3>Bank cut · 25%</h3><p>${te(person(t.from))}: bank fee <b>${pounds(q.fromFee)}</b> · cash change ${pounds(t.wantCash-t.giveCash-q.fromFee)}<br>${te(person(t.to))}: bank fee <b>${pounds(q.toFee)}</b> · cash change ${pounds(t.giveCash-t.wantCash-q.toFee)}</p><p>Total to bank: <b>${pounds(q.fromFee+q.toFee)}</b>.</p><small>Sales pay 25% of cash received, with a minimum based on asset purchase cost plus upgrade investment. In swaps, each side pays 25% of the investment value they give plus cash received. Fees round up. Upgrades stay attached. Both players must cover their payment and fee; incoming trade cash can cover the fee.</small></section>`;
}
function tradeCard(t){
 const incoming=t.to===tradeState.me,available=t.status==='pending'&&t.expires>Date.now();
 return `<section class="card"><div class="row"><h2>${incoming?'From':'To'} ${te(person(incoming?t.from:t.to))}</h2><span class="tag">${te(t.status==='pending'&&!available?'expired':t.status)}</span></div><p>${te(person(t.from))} gives ${tradeAssets(t.give,t.giveCash)}<br>${te(person(t.to))} gives ${tradeAssets(t.want,t.wantCash)}</p>${tradeTerms(t)}<p><small>Expires ${when(t.expires)} London</small></p>${available?'<div class="actions">'+(incoming?tradeButton('Review & accept','review',t.id,'primary')+tradeButton('Reject','rejectReview',t.id)+tradeButton('Counter','counter',t.id):tradeButton('Cancel offer','cancelReview',t.id))+'</div>':''}</section>`;
}
function tradeRender(){
 const app=tq('#trade-app'),pending=pendingTrade();
 if(!localStorage.getItem('peak-session')){app.innerHTML='<h1>The trading desk</h1><p>Sign in to view your offers.</p><a href="index.html#home">Sign in to Peakopoly →</a>';return;}
 if(!tradeState){app.innerHTML='<h1>The trading desk</h1><p role="alert">'+te(tradeMessage||'Loading your offers…')+'</p>'+tradeButton('Try again','refresh');return;}
 const p=tradeState.players[tradeState.me],offers=tradeState.trades.filter(t=>t.to===p.id||t.from===p.id),open=offers.filter(t=>t.status==='pending'&&t.expires>Date.now()),history=offers.filter(t=>!open.includes(t));
 const waiting=tradeState.campaign?.advent?.doors?.filter(d=>d.ready&&d.status!=='done').length||0;
 app.innerHTML=`<h1>The trading desk</h1><p>${te(p.name)} · Cash <b>${pounds(p.cash)}</b></p>${tradeMessage?'<section class="card" role="alert">'+te(tradeMessage)+'</section>':''}${pending?'<section class="card"><h2>An action needs confirmation</h2><p>Retry it before starting another action.</p>'+(['offer','counter','accept','reject','cancel'].includes(pending.action)?tradeButton('Retry pending trade','retry','','primary'):'<a href="index.html#home">Return to the game to retry →</a>')+'</section>':''}${waiting?'<section class="card"><p>'+waiting+' Advent '+(waiting===1?'card is':'cards are')+' waiting. You can manage trades now. Complete your cards before rolling.</p><a href="index.html#campaigns">Open Advent cards →</a></section>':''}<p>Location, role and cash deals. Offers expire after 48 hours. Rolls cannot be traded.</p><div class="actions">${tradeButton('＋ Build an offer','build','','primary')}${tradeButton('Refresh','refresh')}</div><h2 style="margin-top:24px">Incoming offers</h2>${open.filter(t=>t.to===p.id).map(tradeCard).join('')||'<p>No incoming offers.</p>'}<h2>Outgoing offers</h2>${open.filter(t=>t.from===p.id).map(tradeCard).join('')||'<p>No outgoing offers.</p>'}<h2>Open to offers</h2>${Object.entries(tradeState.assets).filter(([,a])=>a.open&&a.owner!==p.id&&tradeState.players[a.owner]?.active).map(([id,a])=>'<section class="card"><h3>'+te(tradeState.board[id].name)+'</h3><p>'+te(person(a.owner))+' · asking '+pounds(tradeState.askingPrices?.[id]||0)+'</p>'+tradeButton('Make an offer','asset',id)+'</section>').join('')||'<p>No assets marked open.</p>'}<details class="card"><summary>Trade history (${history.length})</summary>${history.map(tradeCard).join('')||'<p>No previous offers.</p>'}</details>`;
 document.querySelectorAll('#trade-app button').forEach(b=>b.disabled=tradeBusy||!!pending&&b.dataset.tradeAction!=='retry');
}
async function tradeCall(action,args={},request=null){
 const session=localStorage.getItem('peak-session');if(!session)throw Error('Sign in to Peakopoly first.');
 const mutation=action!=='read',payload={action,args,request:request||crypto.randomUUID()};
 if(mutation){if(pendingTrade()&&!request)throw Error('Retry the pending action first.');localStorage.setItem('peak-pending',JSON.stringify(payload));}
 let response;try{response=await fetch(window.PEAKOPOLY_CONFIG.endpoint,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','x-session':session},body:JSON.stringify(payload)});}catch{throw Error('Connection interrupted. Retry the pending trade to confirm the result.');}
 const data=await response.json();if(!response.ok){if(mutation&&response.status<500)localStorage.removeItem('peak-pending');if(response.status===401){localStorage.removeItem('peak-session');tradeState=null;}throw Error(data.error||'Unable to process this trade.');}
 if(mutation)localStorage.removeItem('peak-pending');if(data.state)tradeState=data.state;return data;
}
async function tradeRefresh(){if(tradeBusy)return;tradeBusy=true;try{await tradeCall('read');tradeMessage='';}catch(e){tradeMessage=e.message;}finally{tradeBusy=false;tradeRender();}}
function tradeModal(html){tq('#trade-detail').innerHTML=html;tq('#trade-review').scrollTop=0;if(!tq('#trade-review').open)tq('#trade-review').showModal();}
function tradeBuild(to=null,old=null,preset=null){
 const p=tradeState.players[tradeState.me],people=Object.values(tradeState.players).filter(x=>x.active&&!x.observer&&!x.inactivityFrozen&&x.id!==p.id);
 to=to||people[0]?.id;if(!to){tradeMessage='No other active players are available.';tradeRender();return;}
 const args=old?{to:old.from,give:old.want,want:old.give,giveCash:old.wantCash,wantCash:old.giveCash,trade:old.id}:{to,give:[],want:preset===null?[]:[Number(preset)],giveCash:0,wantCash:0};
 tradeDraft={action:old?'counter':'offer',args:{...args,termsVersion:2}};
 tradeModal('<h2 id="trade-review-title">'+(old?'Counter offer':'Build an offer')+'</h2><form id="trade-builder"><label>Trade with<select name="to" '+(old?'disabled':'')+'>'+people.map(x=>'<option value="'+te(x.id)+'" '+(x.id===args.to?'selected':'')+'>'+te(x.name)+'</option>').join('')+'</select></label><div id="trade-assets"></div><label>You give cash (£)<input name="giveCash" type="number" min="0" step="1" max="1000000" required value="'+args.giveCash+'"></label><label>You receive cash (£)<input name="wantCash" type="number" min="0" step="1" max="1000000" required value="'+args.wantCash+'"></label><button class="primary">Review offer and bank fees</button></form>');tradeBuilderAssets(args.to,args.give,args.want);
}
function tradeBuilderAssets(to,give=[],want=[]){
 const options=(owner,name,selected)=>Object.entries(tradeState.assets).filter(([,a])=>a.owner===owner).map(([id,a])=>'<label style="padding:8px 0"><input style="width:auto;margin:0 8px 0 0" type="checkbox" name="'+name+'" value="'+id+'" '+(selected.includes(Number(id))?'checked':'')+'>'+te(tradeState.board[id].name)+' · '+(tradeState.board[id].type==='role'?'Role':'Level '+a.level)+'</label>').join('')||'<p>No assets owned.</p>';
 tq('#trade-assets').innerHTML='<fieldset><legend>You give</legend>'+options(tradeState.me,'give',give)+'</fieldset><fieldset><legend>You receive</legend>'+options(to,'want',want)+'</fieldset>';
}
async function tradeReview(id,action='accept'){
 if(tradeBusy||pendingTrade())return;tradeBusy=true;try{
  await tradeCall('read');const t=tradeState.trades.find(x=>x.id===id);if(!t||t.status!=='pending'||t.expires<=Date.now())throw Error('Offer unavailable. Refresh to see the latest status.');
  const mine=action==='cancel'?t.from:t.to;if(mine!==tradeState.me)throw Error('Not your offer.');
  tradeDraft={action,args:{trade:id}};
  tradeModal(`<h2 id="trade-review-title">${action==='accept'?'Review trade':action==='reject'?'Reject this offer?':'Cancel this offer?'}</h2><p>${te(person(t.from))} gives ${tradeAssets(t.give,t.giveCash)}<br>${te(person(t.to))} gives ${tradeAssets(t.want,t.wantCash)}</p>${tradeTerms(t)}${action==='accept'&&t.termsVersion!==2?'':tradeButton(action==='accept'?'Accept these terms':action==='reject'?'Confirm rejection':'Confirm cancellation','confirm','','primary')}`);
 }catch(e){tradeMessage=e.message;}finally{tradeBusy=false;tradeRender();}
}
async function tradeSubmit(payload){
 if(tradeBusy)return;tradeBusy=true;document.querySelectorAll('#trade-review button').forEach(b=>b.disabled=true);
 try{await tradeCall(payload.action,payload.args,payload.request);tradeMessage='Trade '+({offer:'offer sent.',counter:'counter sent.',accept:'accepted.',reject:'rejected.',cancel:'cancelled.'}[payload.action]||'processed.');tq('#trade-review').close();tradeDraft=null;}
 catch(e){tradeMessage=e.message;tq('#trade-review').close();}
 finally{tradeBusy=false;document.querySelectorAll('#trade-review button').forEach(b=>b.disabled=false);tradeRender();}
}
document.addEventListener('change',e=>{if(e.target.matches('#trade-builder select[name="to"]')){tradeDraft.args.to=e.target.value;tradeBuilderAssets(e.target.value);}});
document.addEventListener('submit',e=>{
 if(e.target.id!=='trade-builder')return;e.preventDefault();if(tradeBusy||pendingTrade())return;
 const f=new FormData(e.target),args={...tradeDraft.args,to:f.get('to')||tradeDraft.args.to,give:f.getAll('give').map(Number),want:f.getAll('want').map(Number),giveCash:Number(f.get('giveCash')),wantCash:Number(f.get('wantCash'))};
 if(![args.giveCash,args.wantCash].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000))return;
 tradeDraft={action:tradeDraft.action,args};const t={...args,from:tradeState.me,quote:deskQuote(args)};
 tradeModal('<h2 id="trade-review-title">Review offer</h2><p>You give '+tradeAssets(t.give,t.giveCash)+'<br>You receive '+tradeAssets(t.want,t.wantCash)+'</p>'+tradeTerms(t)+tradeButton('Send these terms','confirm','','primary'));
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-trade-action]');if(!b||tradeBusy)return;
 const a=b.dataset.tradeAction,id=b.dataset.id;if(a==='refresh'){await tradeRefresh();return;}
 if(pendingTrade()&&a!=='retry'){tradeMessage='Retry the pending action first.';tradeRender();return;}
 if(a==='review'||a==='rejectReview'||a==='cancelReview')await tradeReview(id,a==='review'?'accept':a==='rejectReview'?'reject':'cancel');
 else if(a==='build')tradeBuild();else if(a==='asset')tradeBuild(tradeState.assets[id].owner,null,id);
 else if(a==='counter'){const t=tradeState.trades.find(x=>x.id===id);if(t?.to===tradeState.me&&t.status==='pending')tradeBuild(t.from,t);}
 else if(a==='confirm'&&tradeDraft)await tradeSubmit(tradeDraft);
 else if(a==='retry'){const p=pendingTrade();if(p&&['offer','counter','accept','reject','cancel'].includes(p.action))await tradeSubmit(p);}
});
tq('#trade-close').onclick=()=>tq('#trade-review').close();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!tq('#trade-review').open)tradeRefresh();});
setInterval(()=>{if(!document.hidden&&!tq('#trade-review').open)tradeRefresh();},60000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
tradeRefresh();
