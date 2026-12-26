"use strict";
const $ = selector => document.querySelector(selector);
const paths = {
  All:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  Top:"M8 3q4 6 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5z",
  Bottom:"M6 3h12l2 18h-6l-2-12-2 12H4z M6 6h12",
  Dress:"M8 3h2q2 4 4 0h2l-1 7 5 10q-8 3-16 0l5-10z M9 10h6",
  Outerwear:"M9 3h6l5 4 2 12-4 1-2-10v11H8V10L6 20l-4-1L4 7z M9 3l3 5 3-5M12 8v13",
  Shoes:"M3 9q4 3 8-2l5 5 5 2 1 5H2z M3 16h18m-9-7-2 2m5 0-2 2",
  Accessory:"M5 8h14l2 13H3z M8 10V6a4 4 0 0 1 8 0v4",
  plus:"M12 4v16M4 12h16", filter:"M3 7h5m4 0h9M3 17h10m4 0h4M8 4v6h4V4zM13 14v6h4v-6z",
  lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
  camera:"M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  heart:"M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6z",
  edit:"M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4",
  rotate:"M4 4v6h6M4 10a9 9 0 1 1 1 8"
};
function icon(key){
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>';
}
function button(label, action, css=""){
  const b=document.createElement("button");
  b.type="button";
  b.className=css;
  b.innerHTML=label;
  b.onclick=action;
  return b;
}
const categories=["Top","Bottom","Dress","Outerwear","Shoes","Accessory"];
const seasons=["Spring","Summer","Fall","Winter"];
const fields={
  Category:categories,
  Color:"Black White Gray Charcoal Cream Beige Tan Brown Burgundy Red Orange Yellow Green Olive Teal Blue Navy Purple Pink Gold Silver Multicolor Other".split(" "),
  Temperature:["Hot (80°F+)","Warm (65–79°F)","Cool (50–64°F)","Cold (below 50°F)"],
  Style:["Casual","School","Work","Dressy","Lounge","Date night","Going out",
    "Business casual","Formal","Streetwear","Gym","Travel"]
};
// Earlier closets and backups stored a single style as a string.
function occasionsFor(item){
  return Array.isArray(item.Style)?item.Style:item.Style?[item.Style]:[];
}
let category="All", items=[], urls=[], draft, db;
const panel=$("#panel"), editor=$("#editor"), crop=$("#crop"), form=$("#item");
function selectField(container,key,choices){
  const label=document.createElement("label");
  label.textContent=key==="Style"?"Occasion":key;
  const select=document.createElement("select");
  select.name=key;
  select.required=container!==panel;
  select.add(new Option(select.required?"Choose…":"Any",""));
  for(const value of choices)select.add(new Option(value,value));
  label.append(select);
  container.append(label);
}
for(const [key,choices] of Object.entries(fields)){
  if(key!=="Style")selectField($("#details"),key,choices);
}
for(const value of fields.Style){
  const label=document.createElement("label");
  const input=document.createElement("input");
  input.type="checkbox";
  input.value=value;
  label.append(input,value);
  $("#occasions").append(label);
}
for(const season of seasons){
  $("#seasons").insertAdjacentHTML("beforeend",'<label><input type="checkbox" value="'+season+'">'+season+'</label>');
}
for(const key of ["Color","Season","Temperature","Style","Status"]){
  selectField(panel,key,key==="Season"?seasons:key==="Status"?["Favorites","In the laundry","Available"]:fields[key]);
}
panel.append(button("Clear filters",clearFilters));
panel.onchange=render;
$("#reset").onclick=clearFilters;
function clearFilters(){
  panel.reset();
  category="All";
  render();
}
$("#filters").onclick=()=>{
  panel.hidden=!panel.hidden;
  $("#filters").setAttribute("aria-expanded",String(!panel.hidden));
};
["All items","Tops","Bottoms","Dresses","Outerwear","Shoes","Accessories"].forEach((label,i)=>{
  const key=["All",...categories][i];
  const tab=button(icon(key)+label,()=>{
    category=key;
    render();
    tab.scrollIntoView({block:"nearest",inline:"nearest"});
  });
  tab.dataset.category=key;
  $("nav").append(tab);
});
function matches(item,filters){
  if(category!=="All" && item.Category!==category)return false;
  return filters.every(([key,value])=>{
    if(key==="Style")return occasionsFor(item).includes(value);
    if(key==="Season")return item.seasons.includes(value);
    if(key==="Status")return value==="Favorites"?item.favorite:value==="Available"?!item.laundry:item.laundry;
    return item[key]===value;
  });
}
function showImage(img,blob,list){
  const url=URL.createObjectURL(blob);
  list.push(url);
  img.src=url;
}
function card(item){
  const el=document.createElement("article");
  el.innerHTML='<button class="photo"><img loading="lazy"></button><div class="row"><strong></strong></div><p></p>';
  const photo=el.querySelector(".photo"), img=photo.firstChild;
  let back=false;
  function flip(){
    showImage(img,back?item.back:item.front,urls);
    img.alt=item.name+(back?", back":", front");
    if(item.back){
      photo.querySelector("span").textContent=back?"↻ Front":"↻ Back";
    }else photo.setAttribute("aria-label","Edit "+item.name);
  }
  if(item.back)photo.append(document.createElement("span"));
  photo.onclick=()=>{
    if(!item.back)return openItem(item);
    back=!back;
    URL.revokeObjectURL(img.src);
    flip();
  };
  flip();
  if(item.laundry)el.insertAdjacentHTML("beforeend",'<span class="badge">In laundry</span>');
  el.querySelector("strong").textContent=item.name;
  el.querySelector("p").textContent=[item.Color,item.Category,occasionsFor(item).join(", ")].join(" · ");
  const heart=button(icon("heart"),()=>commit("put",{...item,favorite:!item.favorite}));
  heart.setAttribute("aria-label","Favorite "+item.name);
  heart.setAttribute("aria-pressed",String(item.favorite));
  const edit=button(icon("edit"),()=>openItem(item));
  edit.setAttribute("aria-label","Edit "+item.name);
  el.querySelector(".row").append(heart,edit);
  return el;
}
function render(){
  urls.forEach(url=>URL.revokeObjectURL(url));
  urls=[];
  for(const tab of document.querySelectorAll("nav button")){
    const active=tab.dataset.category===category;
    tab.classList.toggle("active",active);
    tab.setAttribute("aria-pressed",String(active));
  }
  const filters=[...new FormData(panel)].filter(([,v])=>v);
  $("#filters").innerHTML=icon("filter")+"Filters"+(filters.length?" ("+filters.length+")":"");
  const visible=items.filter(item=>matches(item,filters));
  $("#count").textContent=items.length+(items.length===1?" item":" items");
  $("#empty").hidden=items.length>0;
  $("#none").hidden=!items.length||visible.length>0;
  $("#grid").replaceChildren(...visible.map(card));
}

// Update the screen only once the IndexedDB transaction completes.
function transact(method,value){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("items",method==="getAll"?"readonly":"readwrite");
    const store=tx.objectStore("items");
    const request=method==="getAll"?store.getAll():store[method](value);
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
  });
}
function failStorage(){
  $("#storage").textContent="Storage unavailable";
  $("#error").textContent="Can’t open your closet. Allow browser storage and reopen this page.";
}
async function commit(method,value){
  $("#save").disabled=true;
  try{
    await transact(method,value);
    items=(await transact("getAll")).reverse();
    $("#error").textContent="";
    if(editor.open){
      editor.close();
      clearFilters();
    }else render();
  }catch{
    const target=editor.open?$("#problem"):$("#error");
    target.textContent="Couldn’t save changes. Check browser storage permissions and available space.";
    target.scrollIntoView({block:"center"});
  }finally{$("#save").disabled=false}
}
document.querySelectorAll(".add").forEach(b=>{
  b.innerHTML=icon("plus")+b.textContent;
  b.onclick=()=>openItem();
  b.disabled=true;
});
render();
try{
  const request=indexedDB.open("PersonalWardrobe",1);
  request.onupgradeneeded=()=>request.result.createObjectStore("items",{keyPath:"id",autoIncrement:true});
  request.onerror=failStorage;
  request.onsuccess=async()=>{
    db=request.result;
    try{
      items=(await transact("getAll")).reverse();
      render();
      $("#backup").disabled=false;
      $("#plan").disabled=$("#collection").disabled=false;
      $("#storage").innerHTML=icon("lock")+"Saved on this device";
      document.querySelectorAll(".add").forEach(b=>b.disabled=false);
    }catch{failStorage()}
  };
}catch{failStorage()}

let previews=[], side, source, fileURL;
const file=$("#file"), problem=$("#problem");
function clearPreviews(){
  previews.forEach(url=>URL.revokeObjectURL(url));
  previews=[];
}
editor.onclose=()=>{clearPreviews();draft=null};
document.querySelectorAll(".close").forEach(b=>b.onclick=()=>b.closest("dialog").close());
function openItem(item={}){
  draft={...item};
  form.reset();
  problem.textContent="";
  $("#title").textContent=item.id?"Edit item":"Add item";
  $("#delete").hidden=!item.id;
  $("#name").value=item.name||"";
  for(const key in fields)if(key!=="Style")form.elements[key].value=item[key]||"";
  for(const input of document.querySelectorAll("#occasions input"))input.checked=occasionsFor(item).includes(input.value);
  for(const input of document.querySelectorAll("#seasons input"))input.checked=!!item.seasons?.includes(input.value);
  $("#favorite").checked=!!item.favorite;
  $("#laundry").checked=!!item.laundry;
  renderSlots();
  editor.showModal();
  editor.scrollTop=0;
}
function renderSlots(){
  clearPreviews();
  $("#photos").replaceChildren();
  for(const key of ["front","back"]){
    const box=document.createElement("div");
    const choose=()=>{side=key;
      if(matchMedia("(pointer: coarse)").matches||navigator.maxTouchPoints){
        $("#pickTitle").textContent=label;
        $("#picker").showModal();
      }else selectPhoto(file)};
    const label=key==="front"?"Front photo":"Back photo";
    const slot=button(icon("camera")+label+"<span>"+(key==="front"?"Required":"Optional")+"</span>",choose,"slot");
    box.append(slot);
    if(draft[key]){
      const img=new Image();
      img.alt=label;
      showImage(img,draft[key],previews);
      slot.replaceChildren(img);
      slot.onclick=()=>adjust(draft[key],key);
      const row=document.createElement("div");
      row.className="row";
      row.append(button("Replace",choose,"link"));
      if(key==="back")row.append(button("Remove",()=>{delete draft.back;renderSlots()},"link"));
      box.append(row);
    }
    $("#photos").append(box);
  }
}
$("#delete").onclick=()=>{
  if(confirm('Delete “'+draft.name+'” and its photos?'))commit("delete",draft.id);
};
form.onsubmit=e=>{
  e.preventDefault();
  const selected=[...document.querySelectorAll("#seasons input:checked")].map(el=>el.value);
  const styles=[...document.querySelectorAll("#occasions input:checked")].map(el=>el.value);
  if(!draft.front||!selected.length||!styles.length){
    problem.textContent=!draft.front?"Add a front photo first.":!styles.length?"Choose at least one occasion.":"Choose at least one season.";
    problem.scrollIntoView({block:"center"});
    return;
  }
  commit("put",{...draft,...Object.fromEntries(new FormData(form)),name:$("#name").value.trim(),
    Style:styles,seasons:selected,favorite:$("#favorite").checked,laundry:$("#laundry").checked});
};

// Work on a square white canvas, preserving the entire image at minimum zoom.
const canvas=$("canvas"), ctx=canvas.getContext("2d"), zoom=$("#zoom");
let angle,x,y;
function selectPhoto(input){
  input.value="";
  input.click();
}
$("#take").onclick=()=>{$("#picker").close();selectPhoto($("#camera"))};
$("#browse").onclick=()=>{$("#picker").close();selectPhoto(file)};
$("#camera").onchange=e=>{
  const photo=e.target.files[0];
  if(photo)adjust(photo,side);
};
file.onchange=()=>{if(file.files.length)adjust(file.files[0],side)};
async function adjust(blob,key){
  const current=draft, image=new Image(), url=URL.createObjectURL(blob);
  problem.textContent="";
  image.src=url;
  try{
    await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)throw Error();
  }catch{
    URL.revokeObjectURL(url);
    problem.textContent="Can’t open this photo. If your phone uses HEIC or HEIF, export it as JPEG or PNG and try again.";
    problem.scrollIntoView({block:"center"});
    return;
  }
  if(current!==draft||crop.open){URL.revokeObjectURL(url);return}
  fileURL=url;
  source=image;
  side=key;
  angle=x=y=0;
  zoom.value=1;
  $("#cropTitle").textContent="Adjust "+key+" photo";
  crop.showModal();
  draw();
}
function draw(){
  const size=canvas.width, half=size/2;
  const scale=size*Number(zoom.value)/Math.max(source.naturalWidth,source.naturalHeight);
  const w=source.naturalWidth*scale,h=source.naturalHeight*scale;
  const bound=(n,d)=>Math.sign(n)*Math.min(Math.abs(n),Math.abs(d-size)/2);
  x=bound(x,angle%2?h:w);
  y=bound(y,angle%2?w:h);
  ctx.fillStyle="white";
  ctx.fillRect(0,0,size,size);
  ctx.save();
  ctx.translate(half+x,half+y);
  ctx.rotate(angle*Math.PI/2);
  ctx.drawImage(source,-w/2,-h/2,w,h);
  ctx.restore();
}
zoom.oninput=draw;
$("#rotate").innerHTML=icon("rotate")+"Rotate";
$("#rotate").onclick=()=>{angle++;[x,y]=[-y,x];draw()};
// Use the midpoint as the pinch anchor, even as the fingers move.
const fingers=new Map();
function gesture(){
  const [a,b]=fingers.values();
  if(!b)return {...a,d:0};
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
}
function point(e){
  const box=canvas.getBoundingClientRect();
  return {x:((e.clientX-box.left)/box.width-.5)*canvas.width,
          y:((e.clientY-box.top)/box.height-.5)*canvas.height};
}
canvas.onpointerdown=e=>{
  if(fingers.size>=2)return;
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,point(e));
};
canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const before=gesture(), oldZoom=Number(zoom.value);
  fingers.set(e.pointerId,point(e));
  const after=gesture();
  if(before.d>1)zoom.value=oldZoom*after.d/before.d;
  const ratio=Number(zoom.value)/oldZoom;
  x=after.x+(x-before.x)*ratio;
  y=after.y+(y-before.y)*ratio;
  draw();
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId);
canvas.onkeydown=e=>{
  if(!e.key.startsWith("Arrow"))return;
  e.preventDefault();
  x+=15*((e.key==="ArrowRight")-(e.key==="ArrowLeft"));
  y+=15*((e.key==="ArrowDown")-(e.key==="ArrowUp"));
  draw();
};
crop.onclose=()=>{
  URL.revokeObjectURL(fileURL);
  source=null;
  fingers.clear();
  $("#apply").disabled=false;
};
$("#apply").onclick=()=>{
  const original=source;
  $("#apply").disabled=true;
  canvas.toBlob(blob=>{
    if(!crop.open||original!==source)return;
    if(blob){draft[side]=blob;renderSlots()}
    else problem.textContent="Couldn’t process the photo. Try a smaller JPEG.";
    crop.close();
  },"image/jpeg",.88);
};

// Build the icon and manifest locally so the same three files work at any Pages path.
function homeScreen(){
  function makeIcon(size){
    const c=document.createElement("canvas"), pen=c.getContext("2d");
    c.width=c.height=size;
    pen.scale(size/100,size/100);
    pen.fillStyle="#80364a";
    pen.fillRect(0,0,100,100);
    pen.strokeStyle="#fffaf4";
    pen.lineWidth=5;
    pen.lineCap=pen.lineJoin="round";
    pen.stroke(new Path2D("M40 34a10 10 0 1 1 14 9Q50 45 50 49L16 68Q12 73 18 73H82Q88 73 84 68L50 49"));
    return {src:c.toDataURL(),sizes:size+"x"+size,type:"image/png"};
  }
  function link(rel,href){
    const l=document.createElement("link");
    l.rel=rel;l.href=href;document.head.append(l);
  }
  link("apple-touch-icon",makeIcon(180).src);
  link("icon",makeIcon(64).src);
  if(location.protocol==="file:")return;
  const root=new URL("./",location.href).href;
  const manifest={name:"My Closet",short_name:"My Closet",start_url:root,scope:root,
    display:"standalone",theme_color:"#80364a",background_color:"#fffefd",
    icons:[makeIcon(192),makeIcon(512)]};
  link("manifest","data:application/manifest+json;charset=utf-8,"+encodeURIComponent(JSON.stringify(manifest)));
}
homeScreen();

// A small JSON index followed by JPEG bytes. Process one photo at a time
// instead of converting the whole closet to an in-memory base64 string.
const backups=$("#backups"), result=$("#result"), download=$("#download"), restore=$("#restore");
const encoder=new TextEncoder();
const magic="WARDROBE-1\n";
let busy=false;
function clearDownload(){
  if(download.hasAttribute("href"))URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
  download.hidden=true;
  $("#export").hidden=false;
}
function setBusy(value){
  busy=value;
  for(const b of backups.querySelectorAll("button"))b.disabled=value;
}
backups.oncancel=e=>{if(busy)e.preventDefault()};
backups.onclose=()=>{clearDownload();restore.value=""};
$("#backup").onclick=()=>{
  result.textContent="";
  backups.showModal();
};
async function checksum(blob){
  const hash=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
}
function check(condition){
  if(!condition)throw Error("Invalid backup");
}
async function describe(item){
  const {name,Category,Color,Temperature,seasons:chosen,favorite,laundry,front,back}=item;
  const styles=[...occasionsFor(item)].sort();
  const Style=styles.length===1?styles[0]:styles;
  const photo=async blob=>({size:blob.size,hash:await checksum(blob)});
  return {name,Category,Color,Temperature,Style,seasons:[...chosen].sort(),favorite,laundry,
    front:await photo(front),back:back?await photo(back):null};
}
async function makeBackup(records){
  const index=[],photos=[];
  for(const item of records){
    index.push(await describe(item));
    photos.push(item.front);
    if(item.back)photos.push(item.back);
  }
  const header=new Blob([JSON.stringify(index)]);
  const prefix=magic+String(header.size).padStart(10,"0")+await checksum(header);
  return new Blob([prefix,header,...photos],{type:"application/octet-stream"});
}
$("#export").onclick=async()=>{
  clearDownload();
  setBusy(true);
  result.textContent="Preparing your backup…";
  try{
    const records=await transact("getAll");
    if(!records.length){result.textContent="Add an item before exporting.";return}
    const data=await makeBackup(records);
    download.href=URL.createObjectURL(data);
    download.download="My-Closet-"+new Date().toISOString().slice(0,19).replace(/:/g,"-")+".wardrobe";
    $("#export").hidden=true;
    download.hidden=false;
    result.textContent=records.length+" item(s) ready. Tap Save backup file, then check your local downloads.";
  }catch{
    result.textContent="Couldn’t prepare a backup. Open your HTTPS site in an up-to-date browser and try again.";
  }finally{setBusy(false)}
};
async function readBackup(data){
  const start=magic.length+74;
  const prefix=await data.slice(0,start).text();
  check(prefix.startsWith(magic));
  const length=Number(prefix.slice(magic.length,magic.length+10));
  check(Number.isSafeInteger(length)&&length>0&&length<=32*1024*1024&&start+length<=data.size);
  const header=data.slice(start,start+length);
  check(await checksum(header)===prefix.slice(-64));
  const index=JSON.parse(await header.text());
  check(Array.isArray(index)&&index.length>0);
  let pos=start+length;
  async function photo(meta){
    check(Number.isSafeInteger(meta.size)&&meta.size>0&&meta.size<=10000000&&pos+meta.size<=data.size);
    const slice=data.slice(pos,pos+meta.size);
    pos+=meta.size;
    // Detach the saved image from the selected file before writing to IndexedDB.
    const bytes=new Uint8Array(await slice.arrayBuffer());
    check(bytes[0]===255&&bytes[1]===216);
    const blob=new Blob([bytes],{type:"image/jpeg"});
    check(await checksum(blob)===meta.hash);
    const image=new Image(), url=URL.createObjectURL(blob);
    try{
      image.src=url;
      await image.decode();
      check(image.naturalWidth===1080&&image.naturalHeight===1080);
    }finally{URL.revokeObjectURL(url)}
    return blob;
  }
  const records=[];
  for(const row of index){
    const {name,favorite,laundry,seasons:chosen}=row;
    check(typeof name==="string"&&name.trim()&&name.length<=90);
    check(typeof favorite==="boolean"&&typeof laundry==="boolean");
    check(Array.isArray(chosen)&&chosen.length&&chosen.length<=4&&chosen.every(s=>seasons.includes(s)));
    const item={name,favorite,laundry,seasons:chosen};
    for(const key in fields){
      if(key==="Style"){
        const styles=occasionsFor(row);
        check(styles.length>0&&styles.length<=fields.Style.length&&
          styles.every(value=>fields.Style.includes(value))&&new Set(styles).size===styles.length);
        item.Style=fields.Style.filter(value=>styles.includes(value));
        continue;
      }
      check(fields[key].includes(row[key]));
      item[key]=row[key];
    }
    item.front=await photo(row.front);
    if(row.back!==null)item.back=await photo(row.back);
    records.push(item);
  }
  check(pos===data.size);
  return records;
}
async function missingItems(current,incoming){
  // Counts preserve two deliberately identical pieces across a round trip.
  const counts=new Map(), additions=[];
  for(const item of current){
    const key=JSON.stringify(await describe(item));
    counts.set(key,(counts.get(key)||0)+1);
  }
  for(const item of incoming){
    const key=JSON.stringify(await describe(item));
    if(counts.get(key))counts.set(key,counts.get(key)-1);
    else additions.push(item);
  }
  return additions;
}
function addTogether(records){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("items","readwrite");
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error);
    const store=tx.objectStore("items");
    try{for(const record of records)store.add(record)}
    catch(error){tx.abort();reject(error)}
  });
}
$("#import").onclick=()=>{
  restore.value="";
  restore.click();
};
restore.onchange=async()=>{
  const data=restore.files[0];
  if(!data)return;
  clearDownload();
  setBusy(true);
  result.textContent="Checking photos and item details…";
  let stage="read";
  try{
    const incoming=await readBackup(data);
    stage="write";
    const additions=await missingItems(await transact("getAll"),incoming);
    const skipped=incoming.length-additions.length;
    if(!additions.length){result.textContent="All items are already in your closet.";return}
    if(!confirm("Add "+additions.length+" item(s) and skip "+skipped+" identical item(s)? Your current items will stay.")){
      result.textContent="Import canceled.";return;
    }
    await addTogether(additions);
    stage="refresh";
    items=(await transact("getAll")).reverse();
    clearFilters();
    result.textContent="Added "+additions.length+" item(s). Skipped "+skipped+" identical item(s).";
  }catch{
    result.textContent=stage==="read"?"Can't read this backup. Choose an intact .wardrobe file. Nothing changed.":
      stage==="write"?"Couldn’t import. Check your free space. No items were added.":
      "Import saved. Reopen the closet to see your items.";
  }finally{setBusy(false);restore.value=""}
};

// Weather preferences live independently of the clothing store and its backup.
const weatherBox=$("#weatherBox"), editWeather=$("#weatherEdit");
const cityInput=$("#city"), cityResults=$("#cities"), searchStatus=$("#searchStatus");
const manualInput=$("#degrees"), autoButton=$("#automatic");
let settingsDB, cityChoice=null, manual=null, temperature=null;
let weatherRequest=0, searchRequest=0, lastAttempt=0, pendingWeather=false;
let storageNotice="", weatherError="";
function dayKey(){return new Date().toDateString()}
function temperatureLabel(f){
  return f>=80?"Hot":f>=65?"Warm":f>=50?"Cool":"Cold";
}
function preference(value,key="weather"){
  return new Promise((resolve,reject)=>{
    const tx=settingsDB.transaction("preferences",value?"readwrite":"readonly");
    const store=tx.objectStore("preferences");
    const op=value?store.put(value,key):store.get(key);
    tx.oncomplete=()=>resolve(op.result);
    tx.onabort=()=>reject(tx.error);
  });
}
async function rememberWeather(){
  try{
    await preference({cityChoice,manual});
    storageNotice="";
  }catch{
    storageNotice="Weather settings couldn’t be saved. They’ll work for this session.";
  }
  paintWeather();
}
function paintWeather(){
  if($("#planner").open&&lookDegrees!==temperature)resetLook();
  const reading=temperature===null?"":temperature+"°F · "+temperatureLabel(temperature);
  const name=cityChoice?.label||"";
  $("#reading").textContent=reading||(pendingWeather?"Checking weather…":weatherError?"Weather unavailable":"Today’s weather");
  $("#place").textContent=manual?"Manual · Today":weatherError?"Tap Edit to retry or enter °F":name||"Choose a city or enter °F";
  if(storageNotice)$("#place").textContent+=" · Session only";
  $(".credit").hidden=!cityChoice||!!manual;
  editWeather.textContent=cityChoice||manual?"Edit":"Set up";
  autoButton.hidden=!cityChoice;
  autoButton.disabled=pendingWeather;
  autoButton.textContent=manual?"Use live weather":pendingWeather?"Checking…":"Refresh weather";
  $("#weatherStatus").textContent=[
    name,manual?reading+" (manual)":weatherError||(pendingWeather?"Checking weather…":reading),storageNotice
  ].filter(Boolean).join(" · ");
}
async function weatherJSON(url){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch(url,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});
    if(!response.ok)throw Error("Weather service unavailable");
    const json=await response.json();
    if(!json||json.error)throw Error("Weather service error");
    return json;
  }finally{clearTimeout(timeout)}
}
async function getTemperature(){
  if(!cityChoice||manual)return;
  const token=++weatherRequest;
  pendingWeather=true;
  lastAttempt=Date.now();
  temperature=null;
  weatherError="";
  paintWeather();
  try{
    const url=new URL("https://api.open-meteo.com/v1/forecast");
    url.search=new URLSearchParams({latitude:cityChoice.latitude,longitude:cityChoice.longitude,
      current:"temperature_2m",temperature_unit:"fahrenheit"});
    const data=await weatherJSON(url);
    if(token!==weatherRequest)return;
    const f=data.current?.temperature_2m;
    if(!Number.isFinite(f)||data.current_units?.temperature_2m!=="°F")throw Error("Invalid temperature");
    temperature=Math.round(f);
  }catch{
    if(token===weatherRequest)weatherError="Couldn’t load weather. Retry or enter °F below.";
  }finally{
    if(token===weatherRequest){pendingWeather=false;paintWeather()}
  }
}
function chooseLive(place){
  cityChoice=place;
  manual=null;
  weatherBox.close();
  getTemperature();
  rememberWeather();
}
autoButton.onclick=()=>chooseLive(cityChoice);
editWeather.onclick=()=>{
  cityInput.value="";
  manualInput.value=manual?String(manual.value):"";
  manualInput.setCustomValidity("");
  cityResults.replaceChildren();
  searchStatus.textContent="";
  paintWeather();
  weatherBox.showModal();
  weatherBox.scrollTop=0;
};
function resetSearch(){
  searchRequest++;
  cityResults.replaceChildren();
  searchStatus.textContent="";
}
cityInput.oninput=resetSearch;
weatherBox.onclose=resetSearch;
$("#cityForm").onsubmit=async event=>{
  event.preventDefault();
  const query=cityInput.value.trim();
  resetSearch();
  if(query.length<2){searchStatus.textContent="Type at least two letters.";return}
  const token=searchRequest;
  cityInput.blur();
  searchStatus.textContent="Searching…";
  try{
    const url=new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search=new URLSearchParams({name:query,count:10,language:"en",format:"json"});
    const data=await weatherJSON(url);
    if(token!==searchRequest)return;
    for(const location of data.results||[]){
      const {latitude,longitude,name,admin1,admin2,country}=location;
      if(!name||!Number.isFinite(latitude)||!Number.isFinite(longitude))continue;
      const label=[...new Set([name,admin1,country].filter(Boolean))].join(", ");
      const choice=button("",()=>chooseLive({label,latitude,longitude}));
      choice.textContent=label+(admin2&&admin2!==name?" · "+admin2:"");
      cityResults.append(choice);
    }
    searchStatus.textContent=cityResults.childElementCount?"Choose a city to remember it.":"No matches. Try the city name alone or enter °F below.";
  }catch{
    if(token===searchRequest)searchStatus.textContent="City search unavailable. Try again or enter °F below.";
  }
};
manualInput.oninput=()=>manualInput.setCustomValidity("");
$("#manualForm").onsubmit=event=>{
  event.preventDefault();
  const text=manualInput.value.trim().replace("−","-").replace(",",".");
  const f=Number(text);
  if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text)||f< -150||f>150){
    manualInput.setCustomValidity("Enter a temperature from −150 to 150°F.");
    manualInput.reportValidity();
    return;
  }
  weatherRequest++;
  pendingWeather=false;
  weatherError="";
  temperature=Math.round(f);
  manual={value:temperature,day:dayKey()};
  weatherBox.close();
  paintWeather();
  rememberWeather();
};
function resumeWeather(){
  if(document.hidden||editWeather.disabled)return;
  if(manual&&manual.day!==dayKey()){
    manual=null;
    temperature=null;
    lastAttempt=0;
    rememberWeather();
    paintWeather();
  }
  if(!manual&&cityChoice&&!pendingWeather&&Date.now()-lastAttempt>=900000)getTemperature();
}
async function startWeather(){
  try{
    settingsDB=await new Promise((resolve,reject)=>{
      const req=indexedDB.open("PersonalWardrobeWeather",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("preferences");
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error("Weather storage blocked"));
    });
    const saved=await preference();
    cityChoice=saved?.cityChoice||null;
    if(saved?.manual?.day===dayKey()&&Number.isFinite(saved.manual.value)){
      manual=saved.manual;
      temperature=manual.value;
    }
  }catch{storageNotice="Weather settings unavailable. Changes will last for this session."}
  editWeather.disabled=false;
  paintWeather();
  resumeWeather();
}
document.addEventListener("visibilitychange",resumeWeather);
window.addEventListener("pageshow",resumeWeather);
setInterval(resumeWeather,60000);
startWeather();

// Outfit matching. Each family allows neutral pieces plus coordinated accents.
function outfitKey(look){return look.map(i=>i.id).join("/")}
function suggestLook(closet,options,locked,current,seen){
  const {degrees,season,occasion,palette,extras}=options;
  const band=temperatureLabel(degrees);
  const available=closet.filter(i=>!i.laundry&&occasionsFor(i).includes(occasion)&&
    i.seasons.includes(season)&&i.Temperature.startsWith(band));
  const slots={};
  for(const category of categories){
    const pool=available.filter(i=>i.Category===category);
    const fixed=pool.find(i=>locked.has(i.id));
    slots[category]=fixed?[fixed]:pool;
  }
  const missing=[];
  if(!slots.Dress.length&&(!slots.Top.length||!slots.Bottom.length)){
    missing.push((!slots.Top.length&&!slots.Bottom.length?"a top and bottom":!slots.Top.length?"a top":"a bottom")+" or a dress");
  }
  if(!slots.Shoes.length)missing.push("shoes");
  if(degrees<65&&!slots.Outerwear.length)missing.push("outerwear");
  if(missing.length)return {message:"Still needed for "+season+" · "+band+" · "+occasion+" — "+missing.join(", ")+". Check the item tags and laundry status."};
  const neutral="Black White Gray Charcoal Cream Beige Tan Brown Navy Silver Gold".split(" ");
  const preferred=palette==="earth"?"Brown Black Tan Beige Olive Cream Green Burgundy":
    palette==="classic"?"Black White Gray Charcoal Navy Blue":"";
  const families=["Olive Green","Blue Teal","Red Burgundy Pink","Orange Yellow","Purple Pink","Multicolor","Other"];
  const last=new Set(current.map(i=>i.id));
  const order=["Outerwear","Top","Dress","Bottom","Shoes","Accessory"];
  const jitter=new Map(available.map(i=>[i.id,Math.random()*2]));
  let best=null;
  let accessoryMatch=false;
  for(const family of families){
    const accents=family.split(" ");
    const pools={};
    for(const name of categories){
      pools[name]=slots[name].filter(i=>neutral.includes(i.Color)||accents.includes(i.Color))
        .map(item=>{
          const color=item.Color;
          let score=preferred.split(" ").includes(color)?2:0;
          if(palette==="earth"&&["Brown","Olive","Tan"].includes(color))score+=1;
          if(palette==="mix"&&accents.includes(color))score+=1;
          if(item.favorite)score+=0.45;
          if(last.has(item.id))score-=3;
          return {item,score:score+jitter.get(item.id)};
        }).sort((a,b)=>b.score-a.score);
    }
    for(const base of [["Top","Bottom"],["Dress"]]){
      const names=order.filter(n=>base.includes(n)||n==="Shoes"||
        (n==="Outerwear"&&degrees<65)||(n==="Accessory"&&extras&&pools.Accessory.length));
      if(names.some(n=>!pools[n].length))continue;
      if([...locked].some(id=>!names.some(n=>pools[n].some(x=>x.item.id===id))))continue;
      const includesExtra=names.includes("Accessory");
      if(includesExtra&&!accessoryMatch){best=null;accessoryMatch=true}
      if(accessoryMatch&&!includesExtra)continue;
      // Visit only as many combinations as needed to get past earlier suggestions.
      function visit(index,look,score){
        if(index===names.length){
          const key=outfitKey(look);
          if(key===outfitKey(current))return false;
          const colors=look.map(i=>i.Color);
          const rank=score/look.length
            +(palette==="earth"&&colors.includes("Black")&&colors.includes("Brown")?0.65:0)
            +(seen.has(key)?0:50);
          if(!best||rank>best.rank)best={look,rank};
          return !seen.has(key);
        }
        for(const choice of pools[names[index]]){
          if(visit(index+1,[...look,choice.item],score+choice.score))return true;
        }
        return false;
      }
      visit(0,[],0);
    }
  }
  if(!best)return {message:current.length?
    (locked.size?"No other match with those locks. Unlock a piece to try again.":"This is the only matching combination right now."):
    "The available colors don’t coordinate. Try adding a neutral piece or changing the occasion."};
  const look=best.look;
  return {look,message:extras&&!look.some(i=>i.Category==="Accessory")?
    "No matching accessory was available. Here’s the rest of your outfit.":""};
}

// Outfit controls
const planner=$("#planner"),savedLooks=$("#savedLooks"),seasonChoice=$("#seasonChoice");
const occasion=$("#occasion"),palette=$("#palette"),extras=$("#extras");
const generate=$("#generate"),keep=$("#keep"),lookMessage=$("#lookMessage");
const locked=new Set(),seen=new Set(),pieceURLs=[],savedURLs=[];
let currentLook=[],lookDegrees;
for(const s of seasons)seasonChoice.add(new Option(s,s));
for(const s of fields.Style)occasion.add(new Option(s,s));
function releasePhotos(list){
  for(const url of list.splice(0))URL.revokeObjectURL(url);
}
function pieceRow(item,list,allowLock){
  const row=document.createElement("div");
  row.className="piece";
  const photo=document.createElement(item.back?"button":"div");
  photo.className="photo";
  const img=document.createElement("img");
  img.loading="lazy";
  photo.append(img);
  showImage(img,item.front,list);
  img.alt=item.name+", front";
  if(item.back){
    const tag=document.createElement("span");
    tag.textContent="↻ Back";
    photo.append(tag);
    const front=img.src;
    let back,flipped=false;
    photo.onclick=()=>{
      flipped=!flipped;
      if(flipped&&!back){showImage(img,item.back,list);back=img.src}
      img.src=flipped?back:front;
      img.alt=item.name+(flipped?", back":", front");
      tag.textContent=flipped?"↻ Front":"↻ Back";
    };
  }
  const detail=document.createElement("div");
  const label=document.createElement("em"),name=document.createElement("strong");
  label.textContent=item.Category+" · "+item.Color;
  name.textContent=item.name+(item.laundry?" (in the laundry)":"");
  detail.append(label,name);
  row.append(photo,detail);
  if(allowLock){
    const pin=button("",()=>{
      if(locked.has(item.id))locked.delete(item.id);else locked.add(item.id);
      update();
      lookMessage.textContent="";
    },"pin");
    function update(){
      const active=locked.has(item.id);
      pin.setAttribute("aria-pressed",String(active));
      pin.setAttribute("aria-label","Lock "+item.name);
      pin.innerHTML=icon("lock")+(active?"Locked":"Lock");
    }
    update();
    row.append(pin);
  }
  return row;
}
function resetLook(){
  locked.clear();
  currentLook=[];
  releasePhotos(pieceURLs);
  $("#pieces").replaceChildren();
  generate.textContent="Generate outfit";
  keep.hidden=true;
  lookMessage.textContent="";
  $("#samples").className=palette.value;
  $("#paletteHint").textContent={
    earth:"Favor brown, black, olive and cream.",
    classic:"Favor black, gray, navy and white.",
    mix:"Try new pairings across your closet."
  }[palette.value];
  lookDegrees=temperature;
  $("#lookWeather").textContent=temperature===null?"Set today’s weather in My Closet first.":
    temperature+"°F · "+temperatureLabel(temperature)+(temperature<65?" · Includes outerwear":"");
  generate.disabled=temperature===null;
}
for(const field of [occasion,seasonChoice,palette,extras])field.onchange=resetLook;
$("#plan").onclick=()=>{
  const quarter=Math.floor(((new Date().getMonth()+10)%12)/3);
  seasonChoice.value=seasons[(quarter+(cityChoice?.latitude<0?2:0))%4];
  extras.checked=false;
  resetLook();
  planner.showModal();
  planner.scrollTop=0;
};
planner.onclose=resetLook;
generate.onclick=()=>{
  if(lookDegrees!==temperature)resetLook();
  if(temperature===null)return;
  const result=suggestLook(items,{degrees:temperature,season:seasonChoice.value,
    occasion:occasion.value,palette:palette.value,extras:extras.checked},locked,currentLook,seen);
  lookMessage.textContent=result.message;
  if(!result.look)return;
  currentLook=result.look;
  const key=outfitKey(currentLook);
  if(seen.has(key))seen.clear();
  seen.add(key);
  if(seen.size>100)seen.delete(seen.values().next().value);
  releasePhotos(pieceURLs);
  $("#pieces").replaceChildren(...currentLook.map(i=>pieceRow(i,pieceURLs,true)));
  generate.textContent="Shuffle";
  keep.hidden=false;
  keep.textContent="Save outfit";
  generate.scrollIntoView({block:"nearest"});
};

// Save references to the existing photos, never a second copy.
function readLooks(){return preference(undefined,"looks").then(data=>data||[])}
keep.onclick=async()=>{
  const look=currentLook,ids=look.map(i=>i.id);
  keep.disabled=true;
  try{
    const saved=await readLooks();
    if(!saved.some(row=>row.join("/")===ids.join("/")))await preference([ids,...saved],"looks");
    if(look===currentLook)keep.textContent="Saved";
  }catch{lookMessage.textContent="Couldn’t save this outfit. Check browser storage."}
  finally{keep.disabled=false}
};
async function displaySaved(){
  const status=$("#savedMessage"),list=$("#savedList");
  list.replaceChildren();
  releasePhotos(savedURLs);
  status.textContent="Loading…";
  try{
    const saved=await readLooks();
    if(!savedLooks.open)return;
    status.textContent=saved.length?"":"Tap Save outfit after generating a look to keep it here.";
    const lookup=new Map(items.map(i=>[i.id,i]));
    for(const ids of saved){
      const parts=ids.map(id=>lookup.get(id));
      const entry=document.createElement("details"),title=document.createElement("summary");
      title.textContent=parts.map(i=>i?.name||"Deleted item").join(" · ");
      entry.append(title);
      for(const part of parts)if(part)entry.append(pieceRow(part,savedURLs,false));
      const remove=button("Remove from saved",async()=>{
        remove.disabled=true;
        try{
          const all=await readLooks();
          await preference(all.filter(row=>row.join("/")!==ids.join("/")),"looks");
          await displaySaved();
        }catch{remove.disabled=false;status.textContent="Couldn’t remove this outfit."}
      });
      entry.append(remove);
      list.append(entry);
    }
  }catch{status.textContent="Can’t open saved outfits. Check browser storage."}
}
$("#collection").onclick=()=>{
  savedLooks.showModal();
  savedLooks.scrollTop=0;
  displaySaved();
};
savedLooks.onclose=()=>{releasePhotos(savedURLs);$("#savedList").replaceChildren()};
