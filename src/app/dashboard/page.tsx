"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Archive, Bell, BookOpen, Clock3, Copy, ExternalLink, Grid2X2, LoaderCircle, Mail, LogOut, Share2, Settings, User } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase";

type Letter = {
  id: string;
  recipient_id: string;
  sender_id: string | null;
  sender_name: string | null;
  title: string | null;
  body: string;
  status: string;
  unlock_at: string | null;
  created_at: string;
};
type Counts={received:number;sent:number;scheduled:number};
type LetterView="all"|"received"|"sent";

const links=[
  ["My Letters","/dashboard",Grid2X2],["My Received Letters","/dashboard?view=received",Mail],["My Sent Letters","/dashboard?view=sent",Share2],["My Memories","/timeline",Clock3],["Memory Box","/archive",Archive],["My Memory Book","/memory-book",BookOpen],["Future Letters","/future-letters",Bell],["Account Settings","/settings",Settings]
] as const;

export default function DashboardPage(){
  const router=useRouter();
  const [letters,setLetters]=useState<Letter[]>([]);
  const [counts,setCounts]=useState<Counts>({received:0,sent:0,scheduled:0});
  const [nextCursor,setNextCursor]=useState<string|null>(null);
  const [profile,setProfile]=useState<{id:string;username:string;display_name:string|null}|null>(null);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  const [view,setView]=useState<LetterView>("all");
  const [origin,setOrigin]=useState("");
  const [shareNotice,setShareNotice]=useState("");
  const [sharing,setSharing]=useState(false);

  useEffect(()=>{
    let alive=true;
    async function load(){
      try{
        setOrigin(window.location.origin);
        const requestedView=new URLSearchParams(window.location.search).get("view");
        const initialView:LetterView=requestedView==="received"||requestedView==="sent"?requestedView:"all";
        setView(initialView);
        const supabase=createSupabaseBrowserClient();
        if(!supabase) throw new Error("Supabase is not configured. Add the project URL and publishable key to .env.local.");
        const {data:{user},error:authError}=await supabase.auth.getUser();
        if(authError) throw authError;
        if(!user) throw new Error("Your session has expired. Please sign in again.");
        const [lettersResponse,profileResponse]=await Promise.all([
          fetch(`/api/letters?limit=50&view=${initialView}`,{cache:"no-store"}),
          fetch("/api/profile",{cache:"no-store"})
        ]);
        const lettersJson=await lettersResponse.json();
        const profileJson=await profileResponse.json();
        if(!lettersResponse.ok) throw new Error(lettersJson.error||"Unable to load letters.");
        if(!profileResponse.ok) throw new Error(profileJson.error||"Unable to load profile.");
        if(alive) setProfile(profileJson.profile);
        if(alive){setLetters(lettersJson.letters);setCounts(lettersJson.counts);setNextCursor(lettersJson.nextCursor);}
      }catch(e){if(alive)setError(e instanceof Error?e.message:"Unable to load your collection.");}
      finally{if(alive)setLoading(false);}
    }
    void load();
    return()=>{alive=false};
  },[]);

  async function signOut(){
    const supabase=createSupabaseBrowserClient();
    if(!supabase){setError("Supabase is not configured.");return;}
    const {error}=await supabase.auth.signOut();
    if(error){setError(error.message);return;}
    router.replace("/login");
  }

  const displayName=profile?.display_name?.split(" ")[0]||"there";
  const letterBoxLink=profile?.username&&origin?`${origin}/${profile.username}`:"";
  const invitationMessage=letterBoxLink?`Hey! I've created a little letter box for myself. I'd love for you to leave me a letter, a memory, or something you've always wanted to say. Write to me here: ${letterBoxLink}`:"";

  async function copyText(value:string){
    try{
      await navigator.clipboard.writeText(value);
      setShareNotice("Copied to clipboard.");
    }catch{
      const field=document.createElement("textarea");
      field.value=value;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";
      document.body.appendChild(field);field.select();
      const copied=document.execCommand("copy");document.body.removeChild(field);
      setShareNotice(copied?"Copied to clipboard.":"Copying was blocked by this browser. Select the invitation text to copy it.");
    }
  }

  async function shareLetterBox(){
    if(!letterBoxLink||!invitationMessage)return;
    setSharing(true);setShareNotice("");
    try{
      if(navigator.share) await navigator.share({title:"My personal letter box",text:invitationMessage,url:letterBoxLink});
      else await copyText(letterBoxLink);
    }catch(e){
      if(e instanceof Error&&e.name==="AbortError")return;
      await copyText(letterBoxLink);
    }finally{setSharing(false);}
  }

  async function changeView(nextView:LetterView){
    setView(nextView);setLoading(true);setError("");
    const query=nextView==="all"?"":"&view="+nextView;
    window.history.replaceState(null,"",nextView==="all"?"/dashboard":`/dashboard?view=${nextView}`);
    try{
      const response=await fetch(`/api/letters?limit=50${query}`,{cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Letters could not load.");
      setLetters(data.letters);setCounts(data.counts);setNextCursor(data.nextCursor);
    }catch(e){setError(e instanceof Error?e.message:"Letters could not load.");}
    finally{setLoading(false);}
  }

  return (
    <main className="dashboard-shell">
      <aside className="sidebar">
        <div style={{marginBottom:30}}><Link className="serif" href="/" style={{fontSize:"1.05rem"}}>Letters <span style={{color:"var(--gold)"}}>from 2026</span></Link></div>
        <div style={{flex:1}}>
          {links.map(([label,href,Icon])=><Link className="sidebar-link" href={href} key={label} onClick={href==="/dashboard"||href.startsWith("/dashboard?")?(e)=>{e.preventDefault();void changeView(href.includes("received")?"received":href.includes("sent")?"sent":"all");}:undefined} aria-current={href==="/dashboard"&&view==="all"||href.includes("received")&&view==="received"||href.includes("sent")&&view==="sent"?"page":undefined}><Icon size={18}/><span>{label}</span></Link>)}
        </div>
        <Link className="sidebar-link sidebar-profile" href="/settings"><User size={18}/><span>Your profile</span></Link>
      </aside>
      <section className="dash-main">
        <div className="dash-top">
          <div><div className="eyebrow">Your collection</div><h1 className="serif" style={{fontSize:"clamp(2.2rem,4vw,3.5rem)",margin:"6px 0",fontWeight:500}}>Good evening, {displayName}.</h1>
            {profile?.username&&<Link href={`/${profile.username}`} style={{fontSize:".82rem",color:"#777269"}}>My Letter Box · /{profile.username}</Link>}
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}><Link href={`/write/${profile?.username||""}`} className="btn btn-primary"><Mail size={17}/>Write a letter</Link><button className="btn btn-outline" onClick={signOut} aria-label="Sign out"><LogOut size={17}/><span className="signout-label">Sign out</span></button></div>
        </div>
        {error&&<div className="notice" role="alert">{error}</div>}
        {profile?.username&&<section id="letter-box" style={{display:"grid",gridTemplateColumns:"minmax(0,1.15fr) minmax(240px,.85fr)",gap:18,background:"white",border:"1px solid rgba(23,36,58,.08)",padding:"clamp(18px,3vw,28px)",marginBottom:28}}>
          <div style={{minWidth:0}}><div className="eyebrow">My Letter Box</div><h2 className="serif" style={{fontSize:"clamp(1.7rem,3vw,2.3rem)",fontWeight:500,margin:"8px 0"}}>A place for the people who matter.</h2><p style={{color:"#777269",lineHeight:1.65,margin:"0 0 12px"}}>Share your personal address and invite someone to leave you a letter.</p><Link href={`/${profile.username}`} style={{color:"#702D3A",fontWeight:800,overflowWrap:"anywhere"}}>{letterBoxLink||`/${profile.username}`} <ExternalLink size={14} style={{display:"inline",verticalAlign:"middle"}}/></Link>
            <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:16}}><button className="btn btn-outline" onClick={()=>void copyText(letterBoxLink)} disabled={!letterBoxLink}><Copy size={16}/>Copy Link</button><button className="btn btn-primary" onClick={()=>void shareLetterBox()} disabled={!letterBoxLink||sharing}><Share2 size={16}/>{sharing?"Sharing…":"Share My Letter Box"}</button></div>
            {shareNotice&&<p role="status" style={{fontSize:".8rem",color:"#42634a",margin:"10px 0 0"}}>{shareNotice}</p>}
          </div>
          <div style={{background:"#F3EFE6",padding:20,borderLeft:"3px solid #C5A46D",minWidth:0}}><div className="eyebrow" style={{color:"#9a7742"}}>A note to share</div><p style={{fontFamily:"Georgia,serif",fontStyle:"italic",lineHeight:1.8,overflowWrap:"anywhere",marginBottom:14}}>{invitationMessage||"Your shareable invitation will appear here."}</p><Link href={`/${profile.username}`} style={{fontSize:".82rem",fontWeight:800,color:"#702D3A"}}>Preview my public page <ExternalLink size={14} style={{display:"inline",verticalAlign:"middle"}}/></Link></div>
        </section>}
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:32}}>
          {[["Received",counts.received],["Sent",counts.sent],["Open later",counts.scheduled]].map(([label,count])=><div key={label} style={{background:"white",border:"1px solid rgba(23,36,58,.08)",padding:"18px 20px"}}><div style={{fontSize:".75rem",color:"#777269",marginBottom:8}}>{label}</div><div className="serif" style={{fontSize:"1.8rem"}}>{loading?<LoaderCircle className="animate-spin" size={22}/>:count}</div></div>)}
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"end",marginBottom:16}}><div><div className="eyebrow">{view==="received"?"My Received Letters":view==="sent"?"My Sent Letters":"Letters"}</div><h2 className="serif" style={{fontSize:"1.8rem",margin:"5px 0"}}>{view==="received"?"Letters for you":view==="sent"?"Letters you’ve sent":"Your collection"}</h2></div></div>
        {loading?<p role="status" style={{color:"#777269"}}>Gathering your letters…</p>:letters.length===0?<div className="envelope-card"><div className="eyebrow" style={{color:"#702D3A"}}>A fresh page</div><h3 className="serif" style={{fontSize:"1.5rem",margin:"12px 0 8px",fontWeight:500}}>Every collection begins with a word.</h3><p style={{fontSize:".84rem",color:"#777269",maxWidth:260}}>Write a letter to someone you want to remember.</p><Link href={`/write/${profile?.username||""}`} style={{position:"relative",zIndex:2,display:"inline-block",marginTop:18,fontWeight:800,fontSize:".82rem",borderBottom:"1px solid #702D3A"}}>Write the first letter →</Link></div>:<div className="letter-grid">
          {letters.map(letter=><article className="letter-card" key={letter.id}>
            <div className="eyebrow" style={{color:letter.status==="scheduled"?"#702D3A":"#C5A46D"}}>{letter.status==="scheduled"?"Sealed for later":letter.sender_id===profile?.id?"Sent":"Received"}</div>
            <h3 className="serif" style={{fontSize:"1.35rem",fontWeight:500,margin:"14px 0 8px"}}>{letter.title||"A letter for you"}</h3>
            <p style={{fontSize:".84rem",color:"#777269",lineHeight:1.6}}>{letter.body.slice(0,110)}{letter.body.length>110?"…":""}</p>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:18,fontSize:".75rem",color:"#777269"}}><span>{letter.sender_name||"A friend"}</span><time>{new Date(letter.created_at).toLocaleDateString()}</time></div>
            {letter.status!=="scheduled"&&<Link href={`/letter/${letter.id}`} style={{display:"inline-block",marginTop:14,borderBottom:"1px solid #702D3A",fontSize:".82rem",fontWeight:800}}>Open letter →</Link>}
          </article>)}
        </div>}
        {!loading&&nextCursor&&<div style={{marginTop:28,textAlign:"center"}}><button className="btn btn-outline" onClick={async()=>{try{const r=await fetch(`/api/letters?limit=50&before=${encodeURIComponent(nextCursor)}`,{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load more letters.");setLetters(current=>[...current,...d.letters]);setNextCursor(d.nextCursor);}catch(e){setError(e instanceof Error?e.message:"Could not load more letters.");}}}>Load older letters</button></div>}
      </section>
    </main>
  );
}
