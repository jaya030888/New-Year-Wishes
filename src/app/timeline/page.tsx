"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";

type Memory={id:string;entry_date:string;title:string;description:string|null;location:string|null};

export default function TimelinePage(){
  const [memories,setMemories]=useState<Memory[]>([]);
  const [nextCursor,setNextCursor]=useState<string|null>(null);
  const [loadingMore,setLoadingMore]=useState(false);
  const [showForm,setShowForm]=useState(false);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  useEffect(()=>{let active=true;fetch("/api/memories?limit=50",{cache:"no-store"}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Timeline could not load.");if(active){setMemories(data.memories||[]);setNextCursor(data.nextCursor)}}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Timeline could not load.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
  async function loadMore(){
    if(!nextCursor)return;
    setLoadingMore(true);
    try{const response=await fetch(`/api/memories?limit=50&before=${encodeURIComponent(nextCursor)}`,{cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"More memories could not load.");setMemories(current=>[...current,...data.memories]);setNextCursor(data.nextCursor)}
    catch(e){setError(e instanceof Error?e.message:"More memories could not load.")}
    finally{setLoadingMore(false);}
  }
  async function addMemory(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setError("");setNotice("");setSaving(true);
    try{
      const form=new FormData(e.currentTarget);
      const response=await fetch("/api/memories",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:form.get("title"),date:form.get("date"),description:form.get("description"),location:form.get("location")})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Memory could not be saved.");
      setMemories(current=>[result.memory,...current]);setNotice("Memory saved to your timeline.");setShowForm(false);
    }catch(e){setError(e instanceof Error?e.message:"Memory could not be saved.");}
    finally{setSaving(false);}
  }
  return (
    <main style={{minHeight:"100vh",background:"#F3EFE6"}}>
      <nav style={{height:72,background:"var(--navy)",color:"white",display:"flex",alignItems:"center",padding:"0 28px"}}><Link className="serif" href="/dashboard">← Letters from 2026</Link></nav>
      <div className="memory-layout"><div style={{display:"flex",justifyContent:"space-between",alignItems:"end",gap:16}}><div><div className="eyebrow">Your memories</div><h1 className="serif" style={{fontSize:"clamp(2.5rem,6vw,4.5rem)",margin:"8px 0",fontWeight:500}}>Memory timeline</h1></div><button className="btn btn-primary" onClick={()=>setShowForm(!showForm)}><Plus size={17}/>{showForm?"Close":"Add a memory"}</button></div>
      {error&&<p className="notice" role="alert" style={{marginTop:22}}>{error}</p>}{notice&&<p role="status" style={{color:"#42634a"}}>{notice}</p>}
      {showForm&&<form onSubmit={addMemory} style={{marginTop:26,background:"white",padding:22,border:"1px solid rgba(23,36,58,.1)"}}>
        <div style={{display:"flex",justifyContent:"space-between"}}><h2 className="serif" style={{marginTop:0}}>Add a moment</h2><button type="button" aria-label="Close" onClick={()=>setShowForm(false)} style={{border:0,background:"none",minWidth:44,minHeight:44}}><X/></button></div>
        <div className="field"><label htmlFor="memory-title">Title</label><input id="memory-title" name="title" required maxLength={200}/></div>
        <div className="field"><label htmlFor="memory-date">Date</label><input id="memory-date" name="date" type="date" required defaultValue={new Date().toISOString().slice(0,10)}/></div>
        <div className="field"><label htmlFor="memory-description">The story</label><textarea id="memory-description" name="description" maxLength={5000} style={{minHeight:100}}/></div>
        <div className="field"><label htmlFor="memory-location">Location (optional)</label><input id="memory-location" name="location" maxLength={200}/></div>
        <button disabled={saving} className="btn btn-primary">{saving?"Saving…":"Save memory"}</button>
      </form>}
      {loading?<p role="status" style={{marginTop:32,color:"#777269"}}>Loading your timeline…</p>:memories.length===0?<div style={{marginTop:32,background:"white",padding:28,border:"1px dashed rgba(23,36,58,.2)"}}><h2 className="serif">Your timeline starts with a moment.</h2><p style={{color:"#777269"}}>Add a date and a few words. Entries stay in your private collection.</p></div>:<div className="timeline" style={{marginTop:46}}>
        {memories.map(memory=><article className="timeline-item" key={memory.id}><div className="eyebrow">{new Date(`${memory.entry_date}T00:00:00`).toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"})}</div><h2 className="serif" style={{margin:"8px 0"}}>{memory.title}</h2>{memory.description&&<p style={{color:"#777269",lineHeight:1.7,whiteSpace:"pre-wrap"}}>{memory.description}</p>}{memory.location&&<div style={{fontSize:".78rem",color:"#777269"}}>{memory.location}</div>}</article>)}
      </div>}</div>
      {!loading&&nextCursor&&<div style={{textAlign:"center",marginTop:-50,paddingBottom:60}}><button className="btn btn-outline" disabled={loadingMore} onClick={loadMore}>{loadingMore?"Loading…":"Load older memories"}</button></div>}
    </main>
  );
}
