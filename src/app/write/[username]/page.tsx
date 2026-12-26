"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ImagePlus, Mic, Music2, Send, Video } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { getAppUrl } from "@/lib/app-url";

const templates=["Thank You for This Year","My Favourite Memory","Things I Never Said","I'm Sorry","Our Little Moments","To More Memories","An Honest Letter","Just Because","Friendship's Greatest Hits","A Promise for 2027","Future Self","Blank Custom"];
type Attachment = { file: File; kind: "photo" | "audio" | "video" };

async function mediaDuration(file: File) {
  return new Promise<number>((resolve,reject)=>{
    const element=document.createElement(file.type.startsWith("video/")?"video":"audio");
    const url=URL.createObjectURL(file);
    element.preload="metadata";
    element.onloadedmetadata=()=>{URL.revokeObjectURL(url);resolve(element.duration)};
    element.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Could not read the media duration."))};
    element.src=url;
  });
}

function WriteContent(){
  const params=useParams<{username:string}>();
  const router=useRouter();
  const username=params.username;
  const [template,setTemplate]=useState(templates[0]);
  const [title,setTitle]=useState("");
  const [text,setText]=useState("");
  const [ps,setPs]=useState("");
  const [secretPage,setSecretPage]=useState("");
  const [color,setColor]=useState("#702D3A");
  const [attachments,setAttachments]=useState<Attachment[]>([]);
  const [songUrl,setSongUrl]=useState("");
  const [songNote,setSongNote]=useState("");
  const [unlockAt,setUnlockAt]=useState("");
  const [openWhen,setOpenWhen]=useState("");
  const [anonymous,setAnonymous]=useState(false);
  const [saveStatus,setSaveStatus]=useState("Draft on this device");
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const [sending,setSending]=useState(false);
  const [letterId,setLetterId]=useState("");
  const [uploaded,setUploaded]=useState<string[]>([]);
  const [guestMediaToken,setGuestMediaToken]=useState("");
  const [senderHasLetterBox,setSenderHasLetterBox]=useState(false);
  const [hydrated,setHydrated]=useState(false);
  const [recordingKind,setRecordingKind]=useState<"audio"|"video"|null>(null);
  const recorderRef=useRef<MediaRecorder|null>(null);
  const streamRef=useRef<MediaStream|null>(null);
  const recordingTimer=useRef<number|null>(null);

  useEffect(()=>()=>{if(recordingTimer.current)window.clearTimeout(recordingTimer.current);streamRef.current?.getTracks().forEach(track=>track.stop())},[]);

  useEffect(()=>{
    const key=`letters-2026-draft-${username}`;
    const frame=window.requestAnimationFrame(()=>{
      try{
        const saved=localStorage.getItem(key);
        if(saved){
          const draft=JSON.parse(saved) as {template?:string;title?:string;body?:string;ps?:string;secretPage?:string;color?:string;songUrl?:string;songNote?:string;openWhen?:string};
          if(draft.template)setTemplate(draft.template);
          if(draft.title)setTitle(draft.title);
          if(draft.body)setText(draft.body);
          if(draft.ps)setPs(draft.ps);
          if(draft.secretPage)setSecretPage(draft.secretPage);
          if(draft.color)setColor(draft.color);
          if(draft.songUrl)setSongUrl(draft.songUrl);
          if(draft.songNote)setSongNote(draft.songNote);
          if(draft.openWhen)setOpenWhen(draft.openWhen);
        }
      }catch{setError("Could not restore the local draft saved on this device.");}
      setHydrated(true);
    });
    return()=>window.cancelAnimationFrame(frame);
  },[username]);

  useEffect(()=>{
    if(!hydrated||letterId)return;
    const timer=window.setTimeout(()=>{
      try{
        localStorage.setItem(`letters-2026-draft-${username}`,JSON.stringify({template,title,body:text,ps,secretPage,color,songUrl,songNote,openWhen}));
        setSaveStatus("Draft saved on this device");
      }catch{setSaveStatus("Local draft could not be saved");}
    },400);
    return()=>window.clearTimeout(timer);
  },[hydrated,username,template,title,text,ps,secretPage,color,songUrl,songNote,openWhen,letterId]);

  async function selectFiles(fileList:FileList|null,kind:Attachment["kind"]){
    if(!fileList?.length)return;
    setError("");
    const additions:Attachment[]=[];
    const accepted=kind==="photo"?["image/jpeg","image/png","image/webp","image/avif"]:kind==="audio"?["audio/webm","audio/ogg","audio/mpeg","audio/mp4","audio/wav"]:["video/webm","video/mp4"];
    for(const file of Array.from(fileList)){
      if(!accepted.includes(file.type)){setError(`Unsupported ${kind} file type: ${file.type||"unknown"}.`);return;}
      if(file.size>50*1024*1024){setError("Attachments must be 50 MB or smaller.");return;}
      if(kind==="photo"&&attachments.filter(item=>item.kind==="photo").length+additions.length>=3){setError("A letter can include up to 3 photos.");return;}
      if(kind!=="photo"){
        try{if(await mediaDuration(file)>60){setError(`${kind==="video"?"Video":"Audio"} must be 60 seconds or shorter.`);return;}}
        catch(e){setError(e instanceof Error?e.message:"Unable to read the media file.");return;}
        if(attachments.some(item=>item.kind===kind)||additions.some(item=>item.kind===kind)){setError(`Only one ${kind} attachment is allowed per letter.`);return;}
      }
      additions.push({file,kind});
    }
    setAttachments(current=>[...current,...additions]);
  }

  async function startRecording(kind:"audio"|"video"){
    setError("");
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){setError("Recording is not available in this browser. Choose an existing audio or video file instead.");return;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:kind==="video"});
      streamRef.current=stream;
      const preferred=kind==="video"?"video/webm;codecs=vp8,opus":"audio/webm;codecs=opus";
      const options=MediaRecorder.isTypeSupported(preferred)?{mimeType:preferred}:undefined;
      const recorder=new MediaRecorder(stream,options);
      const chunks:BlobPart[]=[];
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
      recorder.onerror=()=>{setError("The recording was interrupted. You can try again or upload an existing file.");};
      recorder.onstop=()=>{
        if(recordingTimer.current)window.clearTimeout(recordingTimer.current);
        stream.getTracks().forEach(track=>track.stop());
        streamRef.current=null;recorderRef.current=null;setRecordingKind(null);
        const type=recorder.mimeType|| (kind==="video"?"video/webm":"audio/webm");
        const file=new File(chunks,`recording-${Date.now()}.${kind==="video"?"webm":"webm"}`,{type});
        const transfer=new DataTransfer();transfer.items.add(file);
        void selectFiles(transfer.files,kind);
      };
      recorderRef.current=recorder;setRecordingKind(kind);recorder.start();
      recordingTimer.current=window.setTimeout(()=>{if(recorder.state==="recording")recorder.stop()},60000);
    }catch{
      streamRef.current?.getTracks().forEach(track=>track.stop());streamRef.current=null;recorderRef.current=null;setRecordingKind(null);
      setError("Camera or microphone permission was denied or unavailable. Allow access in your browser settings, or choose an existing media file instead.");
    }
  }

  function stopRecording(){
    if(recorderRef.current?.state==="recording")recorderRef.current.stop();
  }

  async function uploadAttachments(targetId:string,mediaToken:string){
    if(!attachments.length)return;
    const supabase=createSupabaseBrowserClient();
    if(!supabase)throw new Error("Supabase is not configured.");
    for(const item of attachments){
      const key=`${item.file.name}:${item.file.size}:${item.kind}`;
      if(uploaded.includes(key))continue;
      const ticketResponse=await fetch(`/api/letters/${targetId}/media`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:item.kind,mimeType:item.file.type,size:item.file.size,filename:item.file.name,guestMediaToken:mediaToken||undefined})});
      const ticket=await ticketResponse.json();
      if(!ticketResponse.ok)throw new Error(ticket.error||"Secure upload could not be prepared.");
      const {error:uploadError}=await supabase.storage.from("letter-media").uploadToSignedUrl(ticket.path,ticket.token,item.file,{contentType:item.file.type});
      if(uploadError)throw new Error(`Upload failed for ${item.file.name}: ${uploadError.message}`);
      const verifyResponse=await fetch(`/api/letters/${targetId}/media`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:item.kind,mimeType:item.file.type,path:ticket.path,guestMediaToken:mediaToken||undefined})});
      const verification=await verifyResponse.json();
      if(!verifyResponse.ok)throw new Error(verification.error||"Uploaded media could not be verified.");
      setUploaded(current=>[...current,key]);
    }
  }

  async function submit(){
    if(sending)return;
    setError("");setSuccess("");setSending(true);
    try{
      let id=letterId;
      let mediaToken=guestMediaToken;
      if(!id){
        if(songUrl){
          let link:URL;
          try{link=new URL(songUrl)}catch{throw new Error("Enter a valid Spotify or YouTube link.");}
          if(link.protocol!=="https:"||!/(^|\.)spotify\.com$|(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(link.hostname))throw new Error("Only Spotify and YouTube links are accepted.");
        }
        const response=await fetch("/api/letters",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
          recipient:username,template,title,body:text,ps,secretPage,signature:"With all my heart",stationery:{waxSeal:color},anonymous,senderName:"",unlockAt:unlockAt?new Date(unlockAt).toISOString():null,openWhen,songUrl:songUrl||null,songNote,hasAttachments:attachments.length>0
        })});
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||"The letter could not be sent.");
        id=result.id as string;
        mediaToken=typeof result.guestMediaToken==="string"?result.guestMediaToken:"";
        setSenderHasLetterBox(result.senderHasLetterBox===true);
        setGuestMediaToken(mediaToken);
        setLetterId(id);
        try{localStorage.removeItem(`letters-2026-draft-${username}`)}catch{}
      }
      await uploadAttachments(id,mediaToken);
      setSuccess(unlockAt?"scheduled":"sent");
    }catch(e){setError(e instanceof Error?e.message:"Unable to send the letter.");}
    finally{setSending(false);}
  }

  function preview(){
    try{
      localStorage.setItem("letters-2026-preview",JSON.stringify({title,body:text,ps,signature:"With all my heart",stationery:{waxSeal:color}}));
      router.push("/letter/preview");
    }catch{setError("Could not save a preview on this device.");}
  }

  const colors=["#702D3A","#17243A","#C5A46D","#A9B4A0","#D7B7B4"];
  if(success){
    return <main style={{minHeight:"100vh",background:"var(--cream)",display:"grid",placeItems:"center",padding:"40px 20px"}}>
      <section style={{width:"min(720px,100%)",background:"white",border:"1px solid rgba(23,36,58,.08)",padding:"clamp(28px,7vw,64px)",textAlign:"center",boxShadow:"0 18px 60px rgba(23,36,58,.08)"}}>
        <div className="wax-seal" style={{position:"relative",left:"auto",top:"auto",margin:"0 auto 24px"}}>♥</div>
        <div className="eyebrow" style={{color:"var(--gold)"}}>{success==="scheduled"?"Sealed for later":"A little letter, on its way"}</div>
        <h1 className="serif" style={{fontSize:"clamp(2.6rem,7vw,4.6rem)",lineHeight:1.05,fontWeight:500,margin:"14px 0 18px"}}>{success==="scheduled"?"Your letter is sealed for later.":"Your letter has found its way to someone special."}</h1>
        <p style={{color:"#777269",lineHeight:1.7,margin:"0 auto 30px",maxWidth:500}}>{senderHasLetterBox?"Your own little letter box is ready when you are.":"Want a little letter box of your own?"}</p>
        <p style={{color:"#777269",lineHeight:1.7,margin:"0 auto 28px",maxWidth:500}}>{senderHasLetterBox?"Share your personal link and let the people who matter leave you something worth keeping.":"Create your own personal letter box and let the people who matter leave you something worth keeping."}</p>
        <Link href={senderHasLetterBox?getAppUrl("/dashboard"):getAppUrl("/signup?next=%2Fdashboard")} className="btn btn-primary" style={{display:"inline-flex",justifyContent:"center",minWidth:"min(100%,280px)"}}>{senderHasLetterBox?"Open My Letter Box":"Create My Letter Box"}</Link>
        <p style={{fontSize:".8rem",color:"#777269",margin:"18px 0 0"}}>Share your link. Collect your memories. Keep your letters forever.</p>
        {!senderHasLetterBox&&<p style={{fontSize:".84rem",margin:"22px 0 0"}}>Already have a letter box? <Link href="/login" style={{color:"#702D3A",fontWeight:800}}>Sign in</Link></p>}
      </section>
    </main>;
  }
  return (
    <main className="editor-shell">
      <header className="editor-top">
        <Link href={`/${username}`} style={{display:"flex",alignItems:"center",gap:8,minHeight:44}}><ArrowLeft size={18}/><span>To @{username}</span></Link>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{fontSize:".78rem",color:"rgba(255,255,255,.65)",display:"flex",alignItems:"center",gap:6}}><Check size={14}/>{letterId?"Saved to collection":saveStatus}</span>
          <button className="btn" onClick={submit} disabled={sending} style={{background:"#C5A46D",color:"#17243A",minHeight:40}}><Send size={16}/>{sending?"Sending…":letterId?"Retry attachments":"Send letter"}</button>
        </div>
      </header>
      {(error||success)&&<div role={error?"alert":"status"} className="notice" style={{position:"fixed",zIndex:40,top:82,left:12,right:12,maxWidth:650,margin:"auto"}}>{error||success}</div>}
      <div className="editor-layout">
        <aside className="editor-panel">
          <div className="eyebrow">Template</div><h2 className="serif" style={{fontSize:"1.35rem",margin:"7px 0 16px"}}>Choose a beginning</h2>
          <div className="template-grid">{templates.map(t=><button key={t} className={"template-chip "+(template===t?"active":"")} onClick={()=>setTemplate(t)}>{t}</button>)}</div>
        </aside>
        <section className="editor-preview">
          <article className="letter-paper">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"start",marginBottom:34}}><div><div className="eyebrow" style={{color:"#702D3A"}}>{template}</div><h1 className="serif" style={{fontWeight:500,fontSize:"2.1rem",margin:"8px 0"}}>Dear {username},</h1></div><div style={{width:46,height:46,borderRadius:"50%",background:color,color:"white",display:"grid",placeItems:"center",fontFamily:"Georgia",fontStyle:"italic"}}>26</div></div>
            <input aria-label="Optional letter title" value={title} onChange={e=>setTitle(e.target.value)} placeholder="A title, if you like…" style={{width:"100%",border:0,borderBottom:"1px solid #eee4d1",background:"transparent",padding:"8px 0",marginBottom:16,outline:"none",fontFamily:"Georgia",fontSize:"1rem"}}/>
            <textarea value={text} onChange={e=>setText(e.target.value)} aria-label="Letter text" placeholder="Write what you want them to remember…" />
            <textarea value={ps} onChange={e=>setPs(e.target.value)} aria-label="P.S." placeholder="P.S. one last little thing…" style={{width:"100%",minHeight:60,border:0,resize:"vertical",outline:"none",background:"transparent",font:"italic 1rem/1.7 Georgia,serif"}}/>
            <textarea value={secretPage} onChange={e=>setSecretPage(e.target.value)} aria-label="Hidden final message" placeholder="A hidden message, if you have one…" maxLength={5000} style={{width:"100%",minHeight:70,marginTop:20,border:0,borderTop:"1px dashed #DED2BA",paddingTop:14,resize:"vertical",outline:"none",background:"transparent",font:"italic 1rem/1.7 Georgia,serif"}}/>
            <div className="script" style={{color:"#702D3A",fontSize:"1.3rem",textAlign:"right"}}>With all my heart</div>
            <div style={{textAlign:"right",fontSize:".76rem",color:"#938c80",marginTop:8}}>{text.trim()?text.trim().split(/\s+/).length:0} words</div>
          </article>
        </section>
        <aside className="editor-panel">
          <div className="eyebrow">Stationery</div><h2 className="serif" style={{fontSize:"1.35rem",margin:"7px 0 16px"}}>Personalize</h2>
          <div className="field"><label>Wax seal</label><div className="color-row">{colors.map(c=><button key={c} aria-label={`Choose ${c}`} className="color-dot" style={{background:c,outline:color===c?"2px solid #282622":"none"}} onClick={()=>setColor(c)}/>)}</div></div>
          <div className="field"><label htmlFor="unlock">Open on a date (optional)</label><input id="unlock" type="datetime-local" value={unlockAt} onChange={e=>setUnlockAt(e.target.value)} /></div>
          <div className="field"><label htmlFor="open-when">Or an open-when letter</label><select id="open-when" value={openWhen} onChange={e=>setOpenWhen(e.target.value)}><option value="">No prompt</option>{["Open when you're sad","Open when you miss me","Open when you need motivation","Open when you want to laugh","Open when you need a reminder"].map(prompt=><option key={prompt} value={prompt}>{prompt}</option>)}</select></div>
          <label style={{display:"flex",alignItems:"center",gap:8,fontSize:".82rem",marginBottom:16}}><input type="checkbox" checked={anonymous} onChange={e=>setAnonymous(e.target.checked)}/> Hide my identity</label>
          <div className="eyebrow" style={{margin:"20px 0 10px"}}>Keepsakes · optional</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <label className="template-chip" style={{minHeight:62,display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}><ImagePlus size={17}/>Photos<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={e=>void selectFiles(e.target.files,"photo")}/></label>
            <label className="template-chip" style={{minHeight:62,display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}><Mic size={17}/>Audio<input type="file" accept="audio/*" hidden onChange={e=>void selectFiles(e.target.files,"audio")}/></label>
            <label className="template-chip" style={{minHeight:62,display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}><Video size={17}/>Video<input type="file" accept="video/mp4,video/webm" hidden onChange={e=>void selectFiles(e.target.files,"video")}/></label>
            <span style={{fontSize:".76rem",color:"#777269",alignSelf:"center"}}>{attachments.length?`${attachments.length} attachment(s) selected`:"up to 3 photos, 60-sec media"}</span>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:8}}>
            <button type="button" className="template-chip" disabled={recordingKind!==null&&recordingKind!=="audio"} onClick={()=>recordingKind==="audio"?stopRecording():void startRecording("audio")} style={{minHeight:52}}>{recordingKind==="audio"?"Stop voice recording":"Record voice"}</button>
            <button type="button" className="template-chip" disabled={recordingKind!==null&&recordingKind!=="video"} onClick={()=>recordingKind==="video"?stopRecording():void startRecording("video")} style={{minHeight:52}}>{recordingKind==="video"?"Stop video recording":"Record video"}</button>
          </div>
          {recordingKind&&<p role="status" style={{fontSize:".78rem",color:"#702D3A"}}>Recording {recordingKind} · maximum 60 seconds. Use Stop when finished.</p>}
          {attachments.map((item,index)=><div key={`${item.file.name}-${item.file.size}`} style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center",fontSize:".75rem",marginTop:8}}><span>{item.file.name} · {Math.ceil(item.file.size/1024)} KB</span><button type="button" aria-label={`Remove ${item.file.name}`} onClick={()=>setAttachments(current=>current.filter((_,i)=>i!==index))} style={{border:0,background:"none",minWidth:44,minHeight:44}}>×</button></div>)}
          <div className="field" style={{marginTop:18}}><label htmlFor="song">Spotify or YouTube link</label><div style={{display:"flex",gap:8,alignItems:"center"}}><Music2 size={17}/><input id="song" value={songUrl} onChange={e=>setSongUrl(e.target.value)} placeholder="https://open.spotify.com/…"/></div><input aria-label="Why this song matters" value={songNote} onChange={e=>setSongNote(e.target.value)} placeholder="Why this song matters" style={{marginTop:8}}/></div>
          {!letterId&&<button type="button" className="btn btn-outline" onClick={preview} style={{width:"100%",marginTop:8}}>Preview letter</button>}
          {letterId&&<Link href={`/letter/${letterId}`} className="btn btn-outline" style={{width:"100%",marginTop:8}}>Open sent letter</Link>}
        </aside>
      </div>
    </main>
  );
}

export default function WritePage(){
  return <Suspense fallback={<main className="editor-shell"/>}><WriteContent /></Suspense>;
}
