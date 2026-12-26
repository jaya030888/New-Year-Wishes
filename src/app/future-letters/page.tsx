"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

type FutureLetter={id:string;title:string|null;status:string;unlock_at:string|null;created_at:string};

export default function FutureLettersPage(){
  const [letters,setLetters]=useState<FutureLetter[]>([]);
  const [username,setUsername]=useState("");
  const [nextCursor,setNextCursor]=useState<string|null>(null);
  const [loadingMore,setLoadingMore]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [now,setNow]=useState(0);
  useEffect(()=>{let active=true;Promise.all([
    fetch("/api/letters?limit=50",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Future letters could not load.");return d}),
    fetch("/api/profile",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Profile could not load.");return d}),
  ]).then(([data,profile])=>{if(active){setLetters((data.letters||[]).filter((letter:FutureLetter)=>letter.status==="scheduled"));setNextCursor(data.nextCursor);setUsername(profile.profile.username);setNow(Date.now())}}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Future letters could not load.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
  async function loadMore(){
    if(!nextCursor)return;
    setLoadingMore(true);
    try{const response=await fetch(`/api/letters?limit=50&before=${encodeURIComponent(nextCursor)}`,{cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"More scheduled letters could not load.");setLetters(current=>[...current,...data.letters.filter((letter:FutureLetter)=>letter.status==="scheduled")]);setNextCursor(data.nextCursor)}
    catch(e){setError(e instanceof Error?e.message:"More scheduled letters could not load.")}
    finally{setLoadingMore(false);}
  }
  return (
    <main style={{minHeight:"100vh",background:"#F3EFE6"}}>
      <nav style={{height:72,background:"var(--navy)",color:"white",display:"flex",alignItems:"center",padding:"0 28px"}}><Link className="serif" href="/dashboard">← Back to collection</Link></nav>
      <div style={{maxWidth:1000,margin:"auto",padding:"48px 20px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"end",gap:16}}><div><div className="eyebrow">For later</div><h1 className="serif" style={{fontSize:"clamp(2.5rem,6vw,4rem)",margin:"8px 0",fontWeight:500}}>Future letters</h1></div>{username&&<Link href={`/write/${username}`} className="btn btn-primary"><Plus size={17}/>Schedule a letter</Link>}</div>
        {error&&<p role="alert" className="notice" style={{marginTop:24}}>{error}</p>}
        {loading?<p style={{marginTop:30}}>Checking sealed letters…</p>:letters.length===0?<div style={{marginTop:30,background:"white",padding:24,border:"1px dashed rgba(23,36,58,.2)"}}><h2 className="serif">A note for the future</h2><p style={{color:"#777269"}}>Write a letter to yourself and choose an unlock date. Until then, its contents stay sealed from recipients.</p></div>:<div className="future-grid" style={{marginTop:34,display:"grid",gap:14}}>
          {letters.map((letter,i)=>{const unlocked=!!letter.unlock_at&&new Date(letter.unlock_at).valueOf()<=now;return <article key={letter.id} style={{background:i%3===1?"#702D3A":"white",color:i%3===1?"white":"var(--ink)",minHeight:220,padding:24,border:"1px solid rgba(23,36,58,.09)"}}><div className="eyebrow" style={{color:i%3===1?"var(--gold)":"#702D3A"}}>{unlocked?"Ready to open":"Sealed"}</div><h2 className="serif" style={{fontSize:"1.45rem",marginTop:28}}>{letter.title||"A letter for later"}</h2><p style={{opacity:.65,fontSize:".78rem"}}>{letter.unlock_at?`Opens ${new Date(letter.unlock_at).toLocaleString()}`:"Scheduled"}</p>{unlocked&&<Link href={`/letter/${letter.id}`} className="btn btn-outline" style={{marginTop:8}}>Open letter</Link>}</article>})}
        </div>}
        {!loading&&nextCursor&&<div style={{textAlign:"center",marginTop:20}}><button className="btn btn-outline" disabled={loadingMore} onClick={loadMore}>{loadingMore?"Loading…":"Load older letters"}</button></div>}
      </div>
    </main>
  );
}
