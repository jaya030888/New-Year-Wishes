"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Archive as ArchiveIcon, Search } from "lucide-react";

type ArchiveLetter={id:string;title:string|null;body:string;sender_name:string|null;status:string;created_at:string};
type Counts={letters:number;photos:number;audio:number;video:number;songs:number;postcards:number};
const categories=[["Letters","letters"],["Photographs","photos"],["Voice notes","audio"],["Videos","video"],["Songs","songs"],["Postcards","postcards"]] as const;

export default function ArchivePage(){
  const [letters,setLetters]=useState<ArchiveLetter[]>([]);
  const [nextCursor,setNextCursor]=useState<string|null>(null);
  const [loadingMore,setLoadingMore]=useState(false);
  const [counts,setCounts]=useState<Counts>({letters:0,photos:0,audio:0,video:0,songs:0,postcards:0});
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("all");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{let active=true;fetch("/api/archive",{cache:"no-store"}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Archive could not load.");if(active){setLetters(data.letters);setCounts(data.counts);setNextCursor(data.nextCursor)}}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Archive could not load.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
  const filtered=useMemo(()=>letters.filter(item=>(!search||`${item.title||""} ${item.body} ${item.sender_name||""}`.toLowerCase().includes(search.toLowerCase()))&&(filter==="all"||filter==="letters")), [letters,search,filter]);
  async function loadMore(){
    if(!nextCursor)return;
    setLoadingMore(true);
    try{const response=await fetch(`/api/archive?before=${encodeURIComponent(nextCursor)}`,{cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Older letters could not load.");setLetters(current=>[...current,...data.letters]);setNextCursor(data.nextCursor)}
    catch(e){setError(e instanceof Error?e.message:"Older letters could not load.")}
    finally{setLoadingMore(false);}
  }
  return (
    <main style={{minHeight:"100vh",background:"#F3EFE6"}}>
      <nav style={{height:72,background:"var(--navy)",color:"white",display:"flex",alignItems:"center",padding:"0 28px"}}><Link className="serif" href="/dashboard">← Back to collection</Link></nav>
      <div style={{maxWidth:1000,margin:"auto",padding:"48px 20px"}}>
        <div className="eyebrow">Your memory box</div><h1 className="serif" style={{fontSize:"clamp(2.5rem,6vw,4rem)",margin:"8px 0 28px",fontWeight:500}}>The archive</h1>
        {error&&<p role="alert" className="notice">{error}</p>}
        <div style={{display:"flex",gap:10,marginBottom:24}}><label style={{flex:1,position:"relative"}}><Search size={17} style={{position:"absolute",left:14,top:15,color:"#777269"}}/><input aria-label="Search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search loaded letters" style={{width:"100%",height:48,padding:"0 14px 0 42px",border:"1px solid rgba(23,36,58,.14)",background:"white"}}/></label><select aria-label="Filter" value={filter} onChange={e=>setFilter(e.target.value)} style={{height:48,border:"1px solid rgba(23,36,58,.14)",background:"white",padding:"0 12px"}}><option value="all">All memories</option><option value="letters">Letters</option><option value="photos">Photos</option><option value="audio">Voice notes</option><option value="video">Videos</option><option value="songs">Songs</option><option value="postcards">Postcards</option></select></div>
        <div className="archive-category-grid" style={{display:"grid",gap:14}}>
          {categories.map(([label,key],i)=><article key={key} style={{background:i===0?"#702D3A":"white",color:i===0?"white":"var(--ink)",minHeight:160,padding:22,border:"1px solid rgba(23,36,58,.09)"}}><ArchiveIcon size={20} style={{opacity:.7}}/><h2 className="serif" style={{fontSize:"1.35rem",margin:"24px 0 4px"}}>{label}</h2><p style={{fontSize:".78rem",opacity:.55}}>{loading?"…":counts[key]} preserved</p></article>)}
        </div>
        <h2 className="serif" style={{fontSize:"1.7rem",marginTop:40}}>Recent letters</h2>
        {loading?<p>Loading your archive…</p>:filtered.length===0?<p style={{color:"#777269"}}>No saved items match this filter.</p>:<div style={{display:"grid",gap:10}}>{filtered.map(letter=><Link key={letter.id} href={letter.status==="scheduled"?"/future-letters":`/letter/${letter.id}`} style={{padding:18,background:"white",border:"1px solid rgba(23,36,58,.08)"}}><div className="eyebrow">{letter.status==="scheduled"?"Sealed for later":new Date(letter.created_at).toLocaleDateString()}</div><h3 className="serif" style={{fontSize:"1.2rem",margin:"8px 0"}}>{letter.title||"A letter"}</h3><p style={{color:"#777269",fontSize:".85rem"}}>{letter.body.slice(0,150)}{letter.body.length>150?"…":""}</p></Link>)}</div>}
        {nextCursor&&<div style={{textAlign:"center",marginTop:20}}><button className="btn btn-outline" disabled={loadingMore} onClick={loadMore}>{loadingMore?"Loading…":"Load older letters"}</button></div>}
      </div>
    </main>
  );
}
