"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Archive, Bell, BookOpen, Clock3, Grid2X2, LoaderCircle, Mail, LogOut, Settings, User } from "lucide-react";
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

const links=[
  ["My Letters","/dashboard",Grid2X2],["Received","/dashboard?view=received",Mail],["Memory Timeline","/timeline",Clock3],["Memory Box","/archive",Archive],["Memory Book","/memory-book",BookOpen],["Future Letters","/future-letters",Bell],["Settings","/settings",Settings]
] as const;

export default function DashboardPage(){
  const router=useRouter();
  const [letters,setLetters]=useState<Letter[]>([]);
  const [counts,setCounts]=useState<Counts>({received:0,sent:0,scheduled:0});
  const [nextCursor,setNextCursor]=useState<string|null>(null);
  const [profile,setProfile]=useState<{id:string;username:string;display_name:string|null}|null>(null);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    let alive=true;
    async function load(){
      try{
        const supabase=createSupabaseBrowserClient();
        if(!supabase) throw new Error("Supabase is not configured. Add the project URL and publishable key to .env.local.");
        const {data:{user},error:authError}=await supabase.auth.getUser();
        if(authError) throw authError;
        if(!user) throw new Error("Your session has expired. Please sign in again.");
        const [lettersResponse,profileResponse]=await Promise.all([
          fetch("/api/letters?limit=50",{cache:"no-store"}),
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

  return (
    <main className="dashboard-shell">
      <aside className="sidebar">
        <div style={{marginBottom:30}}><Link className="serif" href="/" style={{fontSize:"1.05rem"}}>Letters <span style={{color:"var(--gold)"}}>from 2026</span></Link></div>
        <div style={{flex:1}}>
          {links.map(([label,href,Icon])=><Link className="sidebar-link" href={href} key={label}><Icon size={18}/><span>{label}</span></Link>)}
        </div>
        <Link className="sidebar-link sidebar-profile" href="/settings"><User size={18}/><span>Your profile</span></Link>
      </aside>
      <section className="dash-main">
        <div className="dash-top">
          <div><div className="eyebrow">Your collection</div><h1 className="serif" style={{fontSize:"clamp(2.2rem,4vw,3.5rem)",margin:"6px 0",fontWeight:500}}>Good evening, {displayName}.</h1>
            {profile?.username&&<Link href={`/${profile.username}`} style={{fontSize:".82rem",color:"#777269"}}>Your invitation page · /{profile.username}</Link>}
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}><Link href={`/write/${profile?.username||""}`} className="btn btn-primary"><Mail size={17}/>Write a letter</Link><button className="btn btn-outline" onClick={signOut} aria-label="Sign out"><LogOut size={17}/><span className="signout-label">Sign out</span></button></div>
        </div>
        {error&&<div className="notice" role="alert">{error}</div>}
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:32}}>
          {[["Received",counts.received],["Sent",counts.sent],["Open later",counts.scheduled]].map(([label,count])=><div key={label} style={{background:"white",border:"1px solid rgba(23,36,58,.08)",padding:"18px 20px"}}><div style={{fontSize:".75rem",color:"#777269",marginBottom:8}}>{label}</div><div className="serif" style={{fontSize:"1.8rem"}}>{loading?<LoaderCircle className="animate-spin" size={22}/>:count}</div></div>)}
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"end",marginBottom:16}}><div><div className="eyebrow">Letters</div><h2 className="serif" style={{fontSize:"1.8rem",margin:"5px 0"}}>Your collection</h2></div></div>
        {loading?<p role="status" style={{color:"#777269"}}>Gathering your letters…</p>:letters.length===0?<div className="envelope-card"><div className="eyebrow" style={{color:"#702D3A"}}>A fresh page</div><h3 className="serif" style={{fontSize:"1.5rem",margin:"12px 0 8px",fontWeight:500}}>Every collection begins with a word.</h3><p style={{fontSize:".84rem",color:"#777269",maxWidth:260}}>Write a letter to someone you want to remember.</p><Link href={`/write/${profile?.username||""}`} style={{position:"relative",zIndex:2,display:"inline-block",marginTop:18,fontWeight:800,fontSize:".82rem",borderBottom:"1px solid #702D3A"}}>Write the first letter →</Link></div>:<div className="letter-grid">
          {letters.map(letter=><article className="letter-card" key={letter.id}>
            <div className="eyebrow" style={{color:letter.status==="scheduled"?"#702D3A":"#C5A46D"}}>{letter.status==="scheduled"?"Sealed for later":letter.sender_id?"Sent":"Received"}</div>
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
