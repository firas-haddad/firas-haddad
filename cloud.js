/* cloud.js - رفع الصور من الموقع مباشرة (Firebase) - يوضع بجانب index.html */
(function(){
var CFG={apiKey:"AIzaSyDqgiKWITQ8gL-JsEtC7GvNELvXOLJKDAk",authDomain:"abu-anas-40df7.firebaseapp.com",projectId:"abu-anas-40df7",storageBucket:"abu-anas-40df7.firebasestorage.app",messagingSenderId:"616896776975",appId:"1:616896776975:web:d7ea7b76d5923898a68c7a"};
var LIBS=["https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"];
var fdb=null,fauth=null,admin=false,CL={},CG={};
/* إلغاء الصور القديمة: لا يبحث الموقع عن صور داخل مجلدات img، وكل الصور تأتي من القاعدة */
window.exists=function(){return Promise.resolve(false)};

/* ---------- واجهة مساعدة ---------- */
var css=document.createElement("style");
css.textContent="#lg2{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.85);display:grid;place-items:center;padding:16px}#lg2[hidden]{display:none}#lg2 .bx{background:#fff;color:#1a1a1a;border-radius:14px;padding:18px;width:100%;max-width:330px;text-align:center}#lg2 input{width:100%;padding:11px;margin-top:8px;border:1px solid #ddd;border-radius:8px;font:inherit;direction:ltr}#lg2 button{width:100%;margin-top:10px;padding:11px;border:0;border-radius:8px;font:inherit;font-weight:800;cursor:pointer}#tt2{position:fixed;top:calc(14px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:70;background:#fff;color:#1a1a1a;padding:11px 16px;border-radius:12px;font-weight:800;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:calc(100vw - 24px)}#tt2[hidden]{display:none}";
document.head.appendChild(css);
var tt=document.createElement("div");tt.id="tt2";tt.hidden=true;document.body.appendChild(tt);
var ttm=null;
function toast(m){tt.textContent=m;tt.hidden=false;clearTimeout(ttm);ttm=setTimeout(function(){tt.hidden=true},3200)}
var lgb=document.createElement("div");lgb.id="lg2";lgb.hidden=true;
lgb.innerHTML='<div class="bx"><b>🔒 دخول الإدارة</b><input id="lgE" type="email" placeholder="Email" autocomplete="username"><input id="lgP" type="password" placeholder="كلمة السر" autocomplete="current-password"><button id="lgGo" style="background:#1a1a1a;color:#fff">دخول</button><button id="lgNo" style="background:#eee">إلغاء</button></div>';
document.body.appendChild(lgb);
document.getElementById("lgNo").onclick=function(){lgb.hidden=true};
document.getElementById("lgGo").onclick=function(){
  fauth.signInWithEmailAndPassword(document.getElementById("lgE").value.trim(),document.getElementById("lgP").value).then(function(){
    document.getElementById("lgP").value="";lgb.hidden=true;toast("أهلاً بك ✅");
  }).catch(function(){toast("البريد أو كلمة السر غير صحيحة")});
};

/* ---------- الضغط 5 مرات على الشعار ---------- */
var logo=document.querySelector(".logo"),taps=0,tm=null;
if(logo)logo.addEventListener("click",function(e){
  e.preventDefault();taps++;clearTimeout(tm);tm=setTimeout(function(){taps=0},2500);
  if(taps>=5){taps=0;if(!fauth)return;if(admin)toast("أنت مسجّل دخول ✅");else lgb.hidden=false}
});

/* ---------- معالجة الصور (تصغير قبل الرفع) ---------- */
function shrink(img,max,q){
  var sc=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");
  c.width=Math.max(1,Math.round(img.width*sc));c.height=Math.max(1,Math.round(img.height*sc));
  var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  return c.toDataURL("image/jpeg",q);
}
function proc(f){
  return new Promise(function(res){
    var r=new FileReader();
    r.onload=function(e){var i=new Image();i.onload=function(){res({data:shrink(i,1100,.78),thumb:shrink(i,360,.7)})};i.onerror=function(){res(null)};i.src=e.target.result};
    r.onerror=function(){res(null)};r.readAsDataURL(f);
  });
}

/* ---------- قاعدة البيانات ---------- */
function fetchCat(c){
  fdb.collection("gallery").where("cat","==",c.id).get().then(function(s){
    var a=[];s.forEach(function(d){var x=d.data();a.push({id:d.id,data:x.data,ts:x.ts||0})});
    a.sort(function(p,q){return p.ts-q.ts});CG[c.id]=a;
    if(cur&&cur.id==c.id&&!document.getElementById("ov").hidden)drawGallery(c);
  }).catch(function(){});
}
function syncCover(c){
  return fdb.collection("gallery").where("cat","==",c.id).get().then(function(s){
    var a=[];s.forEach(function(d){var x=d.data();a.push({ts:x.ts||0,thumb:x.thumb})});
    a.sort(function(p,q){return p.ts-q.ts});
    var o={};o[c.id]={n:a.length,thumb:a.length?a[0].thumb:""};
    return fdb.doc("meta/covers").set({cats:o},{merge:true});
  });
}
function uploadFiles(files,c,st){
  var list=Array.prototype.slice.call(files),done=0;
  st("جارٍ الرفع 0/"+list.length);
  list.reduce(function(p,f){
    return p.then(function(){return proc(f)}).then(function(r){
      if(!r)return;
      return fdb.collection("gallery").add({cat:c.id,data:r.data,thumb:r.thumb,ts:Date.now()});
    }).then(function(){done++;st("جارٍ الرفع "+done+"/"+list.length)});
  },Promise.resolve()).then(function(){return syncCover(c)}).then(function(){
    st("تم رفع "+done+" صورة ✅");fetchCat(c);
  }).catch(function(){st("فشل الرفع - تأكد من الدخول والإنترنت")});
}
function delImg(c,id){
  if(!confirm("حذف هذه الصورة؟"))return;
  fdb.collection("gallery").doc(id).delete().then(function(){
    CG[c.id]=(CG[c.id]||[]).filter(function(x){return x.id!=id});
    return syncCover(c);
  }).then(function(){drawGallery(c);toast("تم الحذف 🗑️")}).catch(function(){toast("فشل الحذف")});
}

/* ---------- شريط الإدارة داخل القسم ---------- */
function admBar(c){
  var b=document.getElementById("adm");
  if(!b){b=el("div","adm");b.id="adm";var ob=document.querySelector("#ov .ob");ob.insertBefore(b,document.getElementById("og"))}
  b.hidden=!admin;if(!admin)return;
  b.innerHTML="";
  var inp=el("input");inp.type="file";inp.accept="image/*";inp.multiple=true;inp.hidden=true;
  var up=el("button","b","＋ إضافة صور لهذا القسم");up.type="button";
  var st=el("span","","");st.style.cssText="display:block;margin-top:8px";
  var lo=el("button","","خروج");lo.type="button";lo.style.cssText="margin-top:8px;padding:6px 14px;background:none;border:1px solid var(--ln);color:var(--mut);border-radius:4px;font:inherit;cursor:pointer";
  up.onclick=function(){inp.value="";inp.click()};
  inp.onchange=function(){if(inp.files&&inp.files.length)uploadFiles(inp.files,c,function(m){st.textContent=m})};
  lo.onclick=function(){fauth.signOut()};
  b.appendChild(inp);b.appendChild(up);b.appendChild(st);b.appendChild(lo);
}

/* ---------- إدارة الأقسام (إضافة وحذف) ---------- */
function saveCats(){
  return fdb.doc("meta/cats").set({list:CATS.map(function(c){return {id:c.id,ar:c.ar,en:c.en,ckb:c.ckb}})});
}
function addCat(){
  var ar=document.getElementById("caA").value.trim(),en=document.getElementById("caE").value.trim(),ck=document.getElementById("caK").value.trim();
  if(!ar){toast("اكتب اسم القسم بالعربي أولاً ✍️");return}
  CATS.push({id:"c"+Date.now(),ar:ar,en:en||ar,ckb:ck||ar});
  saveCats().then(function(){
    ["caA","caE","caK"].forEach(function(i){document.getElementById(i).value=""});
    render();toast("تمت إضافة القسم ✅");
  }).catch(function(){CATS.pop();toast("فشل الحفظ - تأكد من الدخول والإنترنت")});
}
function delCat(c){
  if(!confirm("حذف قسم «"+cname(c)+"» مع كل صوره؟ لا يمكن التراجع."))return;
  fdb.collection("gallery").where("cat","==",c.id).get().then(function(s){
    var refs=[];s.forEach(function(d){refs.push(d.ref)});
    var chunks=[];for(var i=0;i<refs.length;i+=400)chunks.push(refs.slice(i,i+400));
    return chunks.reduce(function(p,ch){return p.then(function(){var b=fdb.batch();ch.forEach(function(r){b.delete(r)});return b.commit()})},Promise.resolve());
  }).then(function(){
    var i=CATS.indexOf(c);if(i>-1)CATS.splice(i,1);
    delete CG[c.id];
    var o={};o[c.id]=firebase.firestore.FieldValue.delete();
    return Promise.all([saveCats(),fdb.doc("meta/covers").set({cats:o},{merge:true})]);
  }).then(function(){render();toast("تم حذف القسم 🗑️")}).catch(function(){toast("فشل الحذف - تأكد من الدخول والإنترنت")});
}
function catBar(){
  var b=document.getElementById("cadm");
  if(!b){
    b=el("div","adm");b.id="cadm";
    b.innerHTML='<b>إدارة الأقسام</b><div class="ar" style="flex-wrap:wrap"><input type="text" id="caA" placeholder="اسم القسم بالعربي (مطلوب)" style="min-width:140px"><input type="text" id="caE" placeholder="English (اختياري)" style="min-width:140px"><input type="text" id="caK" placeholder="کوردی (اختياري)" style="min-width:140px"></div><button type="button" class="b" id="caGo" style="margin-top:10px">＋ إضافة قسم</button>';
    var cats=document.getElementById("cats");cats.parentNode.insertBefore(b,cats);
    document.getElementById("caGo").onclick=addCat;
  }
  b.hidden=!admin;
}

/* ---------- عرض الأقسام والصور (يستبدل الدوال الأصلية) ---------- */
window.drawGallery=function(c){
  var g=document.getElementById("og");g.innerHTML="";
  var items=(CG[c.id]||[]).map(function(d){return {u:d.data,id:d.id}});
  if(!items.length)g.appendChild(el("p","",EMP[L]));
  items.forEach(function(it){
    var d=el("div"),m=el("img");m.src=it.u;m.loading="lazy";m.alt=cname(c);
    m.onclick=function(){document.getElementById("li").src=it.u;document.getElementById("lb").hidden=false;history.pushState({lb:1},"","#img")};
    d.appendChild(m);
    if(admin&&it.id){var x=el("button","","حذف 🗑️");x.type="button";x.onclick=function(e){e.stopPropagation();delImg(c,it.id)};d.appendChild(x)}
    g.appendChild(d);
  });
  admBar(c);
};
window.openCat=function(c,np){
  cur=c;
  if(!np&&document.getElementById("ov").hidden)history.pushState({o:c.id},"","#"+c.id);
  document.getElementById("ot").textContent=cname(c);
  document.getElementById("ov").hidden=false;document.body.style.overflow="hidden";
  drawGallery(c);
  if(fdb&&!CG[c.id]&&((CL[c.id]&&CL[c.id].n)||admin))fetchCat(c);
};
window.render=function(){
  if(!ready)return;
  var box=document.getElementById("cats");box.innerHTML="";catBar();
  var tot=function(c){return (CL[c.id]&&CL[c.id].n)||0};
  var any=CATS.some(function(c){return tot(c)>0});
  CATS.forEach(function(c,i){
    var n=tot(c);if(any&&!n&&!admin)return;
    var cov=(CL[c.id]&&CL[c.id].thumb)||"";
    var d=el("div","ck"),v=el("div","cv");
    if(cov){var m=el("img");m.src=cov;m.alt=cname(c);m.loading="lazy";m.decoding="async";v.appendChild(m)}else v.appendChild(el("div","p p"+(i%6+1)));
    d.appendChild(v);d.appendChild(el("b","",cname(c)));d.appendChild(el("span","cn",n?CNT[L](n):SOON[L]));
    var wb=el("a","wbtn",WAL[L]);wb.href=wl(M[L].hi);wb.target="_blank";wb.rel="noopener";wb.onclick=function(e){e.stopPropagation()};d.appendChild(wb);
    if(admin){var dl=el("a","wbtn","حذف القسم 🗑️");dl.style.background="#c62828";dl.href="#";dl.onclick=function(e){e.preventDefault();e.stopPropagation();delCat(c)};d.appendChild(dl)}
    d.onclick=function(){openCat(c)};box.appendChild(d);
  });
};
if(ready)render();

/* ---------- تشغيل Firebase ---------- */
function load(i,cb){
  if(i>=LIBS.length)return cb();
  var s=document.createElement("script");s.src=LIBS[i];s.onload=function(){load(i+1,cb)};document.head.appendChild(s);
}
load(0,function(){
  if(!window.firebase)return;
  try{
    firebase.initializeApp(CFG);fdb=firebase.firestore();fauth=firebase.auth();
    fdb.doc("meta/covers").onSnapshot(function(d){
      CL=d.exists?(d.data().cats||{}):{};
      Object.keys(CG).forEach(function(id){if(CG[id].length!=((CL[id]&&CL[id].n)||0))delete CG[id]});
      render();
      if(cur&&!document.getElementById("ov").hidden){if(!CG[cur.id]&&CL[cur.id]&&CL[cur.id].n)fetchCat(cur);drawGallery(cur)}
    },function(){});
    fdb.doc("meta/cats").onSnapshot(function(d){
      if(d.exists&&Array.isArray(d.data().list)){var l=d.data().list;CATS.length=0;l.forEach(function(x){CATS.push(x)})}
      render();
    },function(){});
    fauth.onAuthStateChanged(function(u){
      admin=!!u;render();
      if(cur&&!document.getElementById("ov").hidden){if(admin&&!CG[cur.id])fetchCat(cur);drawGallery(cur)}
    });
  }catch(e){}
});
})();
