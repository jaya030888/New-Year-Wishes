"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";

type Letter={id:string;title:string|null;body:string;created_at:string;status:string};

export default function MemoryBookPage(){
  const [title,setTitle]=useState("Letters from 2026");
  const [cover,setCover]=useState("Midnight & gold");
  const [letters,setLetters]=useState<Letter[]>([]);
  const [selected,setSelected]=useState<string[]>([]);
  const [includeSenders,setIncludeSenders]=useState(true);
  const [includeTimeline,setIncludeTimeline]=useState(true);
  const [loading,setLoading]=useState(true);
  const [generating,setGenerating]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{let active=true;fetch("/api/letters?limit=50",{cache:"no-store"}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Letters could not load.");if(active){const available=(data.letters||[]).filter((letter:Letter)=>letter.status!=="scheduled"||!letter.created_at);setLetters(available);setSelected(available.map((letter:Letter)=>letter.id))}}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Letters could not load.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
  async function generate(){
    setError("");setGenerating(true);
    try{
      const response=await fetch("/api/memory-book",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,cover,letterIds:selected,includeSenderNames:includeSenders,includeTimeline})});
      if(!response.ok){const data=await response.json();throw new Error(data.error||"Memory book could not be generated.");}
      const blob=await response.blob();
      const url=URL.createObjectURL(blob);
      const anchor=document.createElement("a");anchor.href=url;anchor.download="letters-from-2026-memory-book.pdf";anchor.click();
      URL.revokeObjectURL(url);
    }catch(e){setError(e instanceof Error?e.message:"Memory book could not be generated.");}
    finally{setGenerating(false);}
  }
  return (
    <main style={{minHeight:"100vh",background:"#EFE7D8"}}>
      <nav style={{height:72,background:"var(--navy)",color:"white",display:"flex",alignItems:"center",padding:"0 28px"}}><Link className="serif" href="/dashboard">← Back to collection</Link></nav>
      <div style={{maxWidth:960,margin:"auto",padding:"48px 20px"}}>
        <div className="eyebrow">Create a keepsake</div><h1 className="serif" style={{fontSize:"clamp(2.5rem,6vw,4.5rem)",margin:"8px 0 28px",fontWeight:500}}>Your memory book</h1>
        {error&&<div className="notice" role="alert">{error}</div>}
        <div className="book-layout" style={{display:"grid",gridTemplateColumns:"280px 1fr",gap:26}}>
          <aside style={{background:cover==="Blush garden"?"#702D3A":"#17243A",color:"white",minHeight:420,padding:30}}><div className="eyebrow" style={{color:"var(--gold)"}}>A year to keep</div><h2 className="serif" style={{fontSize:"2rem",fontWeight:500,marginTop:18}}>{title||"Your memory book"}</h2><p style={{opacity:.6,fontSize:".82rem",lineHeight:1.7}}>A private keepsake made from your saved letters and timeline moments.</p><p style={{marginTop:40,fontSize:".78rem",opacity:.55}}>{selected.length} selected letters · {includeTimeline?"timeline included":"timeline excluded"}</p></aside>
          <section style={{background:"white",border:"1px solid rgba(23,36,58,.09)",padding:28}}>
            <div className="field"><label htmlFor="book-title">Book title</label><input id="book-title" value={title} onChange={e=>setTitle(e.target.value)} maxLength={100}/></div>
            <div className="field"><label htmlFor="cover">Cover design</label><select id="cover" value={cover} onChange={e=>setCover(e.target.value)}><option>Midnight & gold</option><option>Vintage cream</option><option>Blush garden</option></select></div>
            <label style={{display:"flex",alignItems:"center",gap:10,margin:"14px 0"}}><input type="checkbox" checked={includeSenders} onChange={e=>setIncludeSenders(e.target.checked)}/>Include sender names</label>
            <label style={{display:"flex",alignItems:"center",gap:10,margin:"14px 0"}}><input type="checkbox" checked={includeTimeline} onChange={e=>setIncludeTimeline(e.target.checked)}/>Include saved timeline entries</label>
            <div style={{marginTop:22,borderTop:"1px solid #eee4d1",paddingTop:18}}><h2 className="serif" style={{fontSize:"1.3rem"}}>Choose letters</h2>
              {loading?<p>Loading authorized letters…</p>:letters.length===0?<p style={{color:"#777269"}}>No available letters yet.</p>:<div style={{maxHeight:260,overflow:"auto",display:"grid",gap:10}}>{letters.map(letter=><label key={letter.id} style={{display:"flex",gap:10,alignItems:"start",fontSize:".85rem"}}><input type="checkbox" checked={selected.includes(letter.id)} onChange={e=>setSelected(current=>e.target.checked?[...current,letter.id]:current.filter(id=>id!==letter.id))}/><span><strong>{letter.title||"A letter"}</strong><br/><small style={{color:"#777269"}}>{new Date(letter.created_at).toLocaleDateString()} · {letter.body.slice(0,90)}</small></span></label>)}</div>}
            </div>
            <button className="btn btn-primary" onClick={generate} disabled={generating||loading} style={{marginTop:24}}><Download size={17}/>{generating?"Generating…":"Generate PDF"}</button>
            <p style={{fontSize:".75rem",color:"#777269",marginTop:12}}>Only letters and memories your signed-in account can access are included. Photos are not embedded in this edition.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
