// Keeps hold of the keyboard. The game often runs in a frame beside other things that take typing, and keys only arrive while the frame has focus.
export class Grip{
  constructor(g){this.g=g;this.view=document.getElementById('view');this.view.tabIndex=-1;this.sure=true;
    const b=this.box=document.createElement('button');b.id='grip';b.type='button';b.hidden=true;b.innerHTML='<b>Paused</b><span>Click here to carry on driving</span>';document.body.append(b);b.addEventListener('click',()=>this.take());
    addEventListener('pointerdown',()=>{if(!document.hasFocus())window.focus()},true);
    // a real key arriving while the browser says we have no focus means its answer can't be trusted, so never pause on it
    addEventListener('keydown',e=>{if(e.isTrusted&&!document.hasFocus())this.sure=false},true)}
  // focus goes to the picture, which is always there, rather than to a button that is about to be hidden
  take(){window.focus();this.view.focus({preventScroll:true});this.box.hidden=document.hasFocus()}
  // true while the race should wait. With a controller plugged in the race carries on without the keyboard
  away(){const g=this.g,off=this.sure&&(g.state==='race'||g.state==='count'||g.state==='fly')&&!document.hasFocus()&&!g.pads.on.length;if(this.box.hidden===off)this.box.hidden=!off;return off}
}
