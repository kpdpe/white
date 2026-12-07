export function saveChannelCart(channel:string, id:string, cart:any):void {
 try { sessionStorage.setItem('channel-cart:'+channel+':'+id, JSON.stringify(cart)); } catch {}
}
