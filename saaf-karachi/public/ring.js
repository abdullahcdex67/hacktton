// Home page: rotating ring of pictures. To change pictures, edit this list.
const PICTURES=[
 "https://i.pinimg.com/736x/60/78/b8/6078b88e25bfc4aafa6d15ed72ac6476.jpg",
 "https://i.pinimg.com/1200x/8d/76/34/8d763455ec03d004365094da77f949a7.jpg",
 "https://i.pinimg.com/1200x/8a/48/b6/8a48b602e893325992aff13ce46958e2.jpg",
 "https://i.pinimg.com/736x/d2/4f/97/d24f9745f82420aebe3601e7a36f56ba.jpg",
 "https://i.pinimg.com/1200x/22/52/b3/2252b38ae5b99ddc75cbbb5007b28239.jpg"
];
const ring=document.getElementById("ring"),COUNT=20;
const tiles=Array.from({length:COUNT},(_,i)=>{
 const tile=document.createElement("div"),img=new Image();
 tile.className="tile3d";img.alt="";img.referrerPolicy="no-referrer";
 img.onerror=()=>img.remove();   // a plain tile stays if a picture can't load
 img.src=PICTURES[i%PICTURES.length];
 tile.append(img);ring.append(tile);return tile;
});
let turn=0,last=0,paused=false;
function place(){
 const radius=Math.min(470,ring.clientWidth*.55),size=Math.min(1,.35+radius/720);
 tiles.forEach((tile,i)=>{
  const a=(i/COUNT)*Math.PI*2+turn,depth=Math.cos(a);   // 1 = front, -1 = back
  const scale=size*(.82+.23*depth);
  tile.style.transform=`translate(${Math.sin(a)*radius}px,${depth*radius*.13}px) perspective(600px) rotateY(${Math.sin(a)*42}deg) scale(${scale})`;
  tile.style.filter=`brightness(${.25+.75*Math.max(0,(depth+1)/2)**1.6})`;
  tile.style.zIndex=Math.round((depth+1)*100);
 });
}
ring.onpointerenter=()=>paused=true;ring.onpointerleave=()=>paused=false;
const still=matchMedia("(prefers-reduced-motion: reduce)");
function frame(now){
 if(!paused&&!still.matches)turn+=Math.min(now-last,50)*.00009;
 last=now;place();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
