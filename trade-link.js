// Keep the trading desk accessible while mandatory game events are waiting.
function linkTradingDesk(){
 document.querySelectorAll('a[href="#trade"]').forEach(a=>a.setAttribute('href','trade.html'));
}
linkTradingDesk();
new MutationObserver(linkTradingDesk).observe(document.querySelector('#app'),{childList:true,subtree:true});
new MutationObserver(linkTradingDesk).observe(document.querySelector('#nav'),{childList:true,subtree:true});
function routeTradingDesk(){if(location.hash==='#trade')location.replace('trade.html');}
window.addEventListener('hashchange',routeTradingDesk);routeTradingDesk();
