"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, Heart, LoaderCircle, Send } from "lucide-react";

type MediaItem={id:string;kind:string;caption:string|null;signedUrl:string|null};
type Letter={id:string;title:string|null;body:string;ps:string|null;signature:string|null;sender_id:string|null;sender_name:string|null;is_anonymous?:boolean;created_at:string;stationery:Record<string,string>;letter_media?:MediaItem[];letter_photos?:{id:string;storage_path:string;caption:string|null;story:string|null;position:number}[];letter_songs?:{id:string;platform:string;url:string;note:string|null}[];secret_pages?:{body:string}[]};
type Reply={id:string;body:string;created_at:string;author_id:string};
type LockState={locked:boolean;prompt:string|null;unlockAt:string|null};

function LetterContent(){
  const {id}=useParams<{id:string}>();
  const [letter,setLetter]=useState<Letter|null>(null);
  const [lock,setLock]=useState<LockState|null>(null);
  const [media,setMedia]=useState<MediaItem[]>([]);
  const [replies,setReplies]=useState<Reply[]>([]);
  const [reply,setReply]=useState("");
  const [reaction,setReaction]=useState(false);
  const [revealSecret,setRevealSecret]=useState(false);
  const [canEdit,setCanEdit]=useState(false);
  const [editing,setEditing]=useState(false);
  const [editTitle,setEditTitle]=useState("");
  const [editBody,setEditBody]=useState("");
  const [editPs,setEditPs]=useState("");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [actionMessage,setActionMessage]=useState("");
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    let active=true;
    async function load(){
      if(id==="preview"){
        try{
          const raw=localStorage.getItem("letters-2026-preview");
          if(raw&&active){
            const preview=JSON.parse(raw) as Partial<Letter>;
            setLetter({id:"preview",title:preview.title||null,body:preview.body||"",ps:preview.ps||null,signature:preview.signature||null,sender_id:null,sender_name:"Preview",created_at:new Date().toISOString(),stationery:preview.stationery||{}});
          }else if(active)setError("There is no local letter preview to open yet.");
        }catch{if(active)setError("The local preview could not be read.");}
        finally{if(active)setLoading(false);}
        return;
      }
      try{
        const [response,profileResponse]=await Promise.all([
          fetch(`/api/letters/${encodeURIComponent(id)}`,{cache:"no-store"}),
          fetch("/api/profile",{cache:"no-store"}),
        ]);
        const result=await response.json();
        if(response.status===423&&active){setLock({locked:true,prompt:result.prompt||null,unlockAt:result.unlockAt||null});return;}
        if(!response.ok)throw new Error(result.error||"Letter not found or not yet unlocked.");
        if(active){
          setLock(null);
          setLetter(result.letter);
          const profile=profileResponse.ok?await profileResponse.json():null;
          setCanEdit(Boolean(profile?.profile?.id&&profile.profile.id===result.letter.sender_id));
          setEditTitle(result.letter.title||"");setEditBody(result.letter.body);setEditPs(result.letter.ps||"");
          const mediaResponse=await fetch(`/api/letters/${encodeURIComponent(id)}/media`,{cache:"no-store"});
          const mediaResult=await mediaResponse.json();
          if(mediaResponse.ok)setMedia(mediaResult.media);
          const replyResponse=await fetch(`/api/letters/${encodeURIComponent(id)}/replies`,{cache:"no-store"});
          const replyResult=await replyResponse.json();
          if(replyResponse.ok)setReplies(replyResult.replies);
        }
      }catch(e){if(active)setError(e instanceof Error?e.message:"Unable to open this letter.");}
      finally{if(active)setLoading(false);}
    }
    void load();
    return()=>{active=false};
  },[id]);

  async function react(){
    setActionMessage("");setBusy(true);
    try{
      const response=await fetch(`/api/letters/${encodeURIComponent(id)}/reactions`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"heart"})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Reaction could not be saved.");
      setReaction(result.active);
      setActionMessage(result.active?"Saved to your favourites.":"Removed from your favourites.");
    }catch(e){setActionMessage(e instanceof Error?e.message:"Unable to save reaction.");}
    finally{setBusy(false);}
  }

  async function sendReply(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setActionMessage("");setBusy(true);
    try{
      const response=await fetch(`/api/letters/${encodeURIComponent(id)}/replies`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({body:reply})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Reply could not be saved.");
      setReplies(current=>[...current,result.reply]);setReply("");setActionMessage("Your private reply was saved.");
    }catch(e){setActionMessage(e instanceof Error?e.message:"Unable to send reply.");}
    finally{setBusy(false);}
  }

  async function saveEdit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setActionMessage("");
    try{
      const response=await fetch(`/api/letters/${encodeURIComponent(id)}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:editTitle,body:editBody,ps:editPs})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Letter edits could not be saved.");
      setLetter(current=>current?{...current,title:editTitle||null,body:editBody,ps:editPs||null}:current);
      setEditing(false);setActionMessage("Your edits were saved.");
    }catch(e){setActionMessage(e instanceof Error?e.message:"Letter edits could not be saved.");}
    finally{setBusy(false);}
  }

  async function openWhen(){
    setBusy(true);setActionMessage("");
    try{
      const response=await fetch(`/api/letters/${encodeURIComponent(id)}/open`,{method:"POST"});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"This letter could not be opened.");
      setLoading(true);
      const letterResponse=await fetch(`/api/letters/${encodeURIComponent(id)}`,{cache:"no-store"});
      const data=await letterResponse.json();
      if(!letterResponse.ok)throw new Error(data.error||"The letter could not be loaded.");
      setLetter(data.letter);setLock(null);
      const [mediaResponse,repliesResponse]=await Promise.all([
        fetch(`/api/letters/${encodeURIComponent(id)}/media`,{cache:"no-store"}),
        fetch(`/api/letters/${encodeURIComponent(id)}/replies`,{cache:"no-store"}),
      ]);
      const mediaData=await mediaResponse.json();
      const replyData=await repliesResponse.json();
      if(mediaResponse.ok)setMedia(mediaData.media);
      if(repliesResponse.ok)setReplies(replyData.replies);
    }catch(e){setActionMessage(e instanceof Error?e.message:"This letter could not be opened.");}
    finally{setBusy(false);setLoading(false);}
  }

  if(loading)return <main className="letter-open"><LoaderCircle className="animate-spin" aria-label="Loading letter"/></main>;
  if(lock?.locked)return <main className="letter-open"><article className="opened-letter"><Link href="/dashboard" className="btn btn-outline"><ArrowLeft size={16}/>Collection</Link><div className="eyebrow" style={{marginTop:40}}>A letter, sealed for the right moment</div><h1 className="serif" style={{fontSize:"clamp(2rem,6vw,3.4rem)",fontWeight:500}}>{lock.prompt||"This letter is not ready to open yet."}</h1>{lock.unlockAt&&<p>Opens on {new Date(lock.unlockAt).toLocaleString()}.</p>}{lock.prompt&&<><p style={{color:"#777269",lineHeight:1.7}}>When the moment feels right, open the envelope to read what was written for you.</p><button className="btn btn-primary" onClick={openWhen} disabled={busy}>{busy?"Opening…":"Open this letter"}</button></>}{actionMessage&&<p role="alert" className="notice" style={{marginTop:16}}>{actionMessage}</p>}</article></main>;
  if(error||!letter)return <main className="letter-open"><article className="opened-letter"><Link href="/dashboard" className="btn btn-outline"><ArrowLeft size={16}/>Collection</Link><p role="alert" className="notice" style={{marginTop:24}}>{error||"This letter is unavailable."}</p></article></main>;

  return (
    <main className="letter-open">
      <article className="opened-letter">
        <Link href="/dashboard" style={{display:"inline-flex",alignItems:"center",gap:8,fontSize:".82rem",color:"#777269",marginBottom:38}}><ArrowLeft size={16}/>Back to collection</Link>
        <div className="eyebrow" style={{color:"#702D3A"}}>{letter.title||"A letter from 2026"}</div>
        <h1 className="serif" style={{fontSize:"clamp(2.2rem,6vw,4rem)",fontWeight:500,margin:"12px 0 12px"}}>Dear you,</h1>
        <p style={{fontSize:".8rem",color:"#928b7e",marginBottom:28}}>From {letter.sender_name||"someone who cares"} · {new Date(letter.created_at).toLocaleDateString()}</p>
        {canEdit&&<button className="btn btn-outline" onClick={()=>setEditing(!editing)} style={{marginBottom:20}}>{editing?"Cancel edit":"Edit letter"}</button>}
        {editing&&<form onSubmit={saveEdit} style={{margin:"0 0 28px",padding:18,background:"#F3EFE6"}}>
          <div className="field"><label htmlFor="edit-title">Title</label><input id="edit-title" value={editTitle} onChange={e=>setEditTitle(e.target.value)} maxLength={200}/></div>
          <div className="field"><label htmlFor="edit-body">Letter</label><textarea id="edit-body" value={editBody} onChange={e=>setEditBody(e.target.value)} required maxLength={30000} style={{minHeight:180}}/></div>
          <div className="field"><label htmlFor="edit-ps">P.S.</label><textarea id="edit-ps" value={editPs} onChange={e=>setEditPs(e.target.value)} maxLength={3000}/></div>
          <button className="btn btn-primary" disabled={busy}>Save changes</button>
        </form>}
        <div className="serif" style={{fontSize:"clamp(1.05rem,2vw,1.25rem)",lineHeight:2,whiteSpace:"pre-wrap"}}>{letter.body}</div>
        {letter.ps&&<p className="serif" style={{fontSize:"1.1rem",lineHeight:1.8,marginTop:28,fontStyle:"italic"}}>P.S. {letter.ps}</p>}
        {letter.secret_pages?.[0]?.body&&<section style={{marginTop:28,padding:18,border:"1px dashed #C5A46D",background:"#FBF8F1"}}>
          <div className="eyebrow" style={{color:"#702D3A"}}>A hidden final message</div>
          {revealSecret?<p className="serif" style={{whiteSpace:"pre-wrap",lineHeight:1.8,marginBottom:0}}>{letter.secret_pages[0].body}</p>:<button className="btn btn-outline" style={{marginTop:12}} onClick={()=>setRevealSecret(true)}>Unfold the final message</button>}
        </section>}
        {media.length>0&&<section aria-label="Letter keepsakes" style={{display:"grid",gap:14,marginTop:36}}>
          {media.map(item=>item.signedUrl?item.kind==="photo"?<figure key={item.id}><Image src={item.signedUrl} alt={item.caption||"A letter keepsake"} width={1200} height={900} unoptimized style={{maxWidth:"100%",height:"auto"}}/>{item.caption&&<figcaption>{item.caption}</figcaption>}</figure>:item.kind==="video"?<video key={item.id} controls preload="metadata" src={item.signedUrl} style={{width:"100%"}}/>:<audio key={item.id} controls preload="metadata" src={item.signedUrl} style={{width:"100%"}}/>:null)}
        </section>}
        {letter.letter_songs?.map(song=><div key={song.id} style={{marginTop:24,padding:16,background:"#F3EFE6"}}><div className="eyebrow">A song to remember</div><p>{song.note||"This song means something to the sender."}</p><a href={song.url} target="_blank" rel="noreferrer" className="btn btn-outline">Open on {song.platform}</a></div>)}
        <div style={{marginTop:46,paddingTop:24,borderTop:"1px solid #DED2BA",display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}>
          <div className="script" style={{color:"#702D3A",fontSize:"1.5rem"}}>{letter.signature||"With all my heart"}</div>
          <button className="btn btn-outline" aria-label="Favourite this letter" onClick={react} disabled={busy}><Heart size={17} fill={reaction?"#702D3A":"none"}/><span>{reaction?"Kept":"Keep"}</span></button>
        </div>
        {actionMessage&&<p role="status" className="notice" style={{marginTop:14}}>{actionMessage}</p>}
        {replies.length>0&&<section style={{marginTop:36}}><h2 className="serif" style={{fontSize:"1.5rem"}}>Private replies</h2>{replies.map(item=><p key={item.id} className="serif" style={{whiteSpace:"pre-wrap",lineHeight:1.8,borderBottom:"1px solid #eee4d1",padding:"12px 0"}}>{item.body}</p>)}</section>}
        {id!=="preview"&&<form onSubmit={sendReply} style={{marginTop:34}}>
          <label className="eyebrow" htmlFor="reply">A private reply</label>
          <textarea id="reply" value={reply} onChange={e=>setReply(e.target.value)} maxLength={10000} placeholder="Write a thank-you note…" style={{width:"100%",minHeight:100,margin:"10px 0",padding:14,border:"1px solid #DED2BA",background:"#fff"}}/>
          <button className="btn btn-primary" disabled={busy||!reply.trim()}><Send size={16}/>Send privately</button>
        </form>}
        <div style={{fontSize:".72rem",color:"#A39D91",marginTop:24}}>Letter {letter.id}</div>
      </article>
    </main>
  );
}

export default function LetterPage(){
  return <Suspense fallback={<main className="letter-open"/>}><LetterContent /></Suspense>;
}
