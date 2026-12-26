"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { getLetterBoxUrl } from "@/lib/app-url";

export default function SettingsPage(){
  const router=useRouter();
  const [profile,setProfile]=useState({username:"",display_name:"",bio:"",accepting_letters:true});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  useEffect(()=>{let active=true;fetch("/api/profile",{cache:"no-store"}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Profile could not load.");if(active)setProfile({username:data.profile.username,display_name:data.profile.display_name||"",bio:data.profile.bio||"",accepting_letters:data.profile.accepting_letters})}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Profile could not load.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
  async function save(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setSaving(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(profile)});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Profile could not be saved.");
      setProfile(current=>({...current,...data.profile}));setNotice("Your profile has been saved.");
    }catch(e){setError(e instanceof Error?e.message:"Profile could not be saved.");}
    finally{setSaving(false);}
  }
  async function signOut(){
    const supabase=createSupabaseBrowserClient();
    if(!supabase){setError("Supabase is not configured.");return;}
    const {error}=await supabase.auth.signOut();
    if(error){setError(error.message);return;}
    router.replace("/login");
  }
  return (
    <main style={{minHeight:"100vh",background:"#F3EFE6"}}>
      <nav style={{height:72,background:"var(--navy)",color:"white",display:"flex",alignItems:"center",padding:"0 28px"}}><Link className="serif" href="/dashboard">← Back to collection</Link></nav>
      <div style={{maxWidth:760,margin:"auto",padding:"48px 20px"}}>
        <div className="eyebrow">Account</div><h1 className="serif" style={{fontSize:"3rem",margin:"8px 0 36px",fontWeight:500}}>Settings</h1>
        {error&&<div role="alert" className="notice">{error}</div>}{notice&&<p role="status" style={{color:"#42634a"}}>{notice}</p>}
        <form onSubmit={save} style={{background:"white",border:"1px solid rgba(23,36,58,.08)",padding:28,marginBottom:16}}>
          <h2 className="serif" style={{fontSize:"1.5rem"}}>Profile</h2>
          <div className="field"><label htmlFor="display-name">Display name</label><input id="display-name" value={profile.display_name} onChange={e=>setProfile({...profile,display_name:e.target.value})} maxLength={100} disabled={loading}/></div>
          <div className="field"><label htmlFor="username">Personal letter-box address</label><input id="username" value={profile.username} readOnly disabled={loading}/><small style={{color:"#777269"}}>This shareable address is permanent.</small></div>
          <div className="field"><label htmlFor="bio">Short bio</label><textarea id="bio" value={profile.bio} onChange={e=>setProfile({...profile,bio:e.target.value})} maxLength={300} style={{minHeight:90}} disabled={loading}/></div>
          <label style={{display:"flex",alignItems:"center",gap:10,margin:"18px 0",fontSize:".87rem"}}><input type="checkbox" checked={profile.accepting_letters} onChange={e=>setProfile({...profile,accepting_letters:e.target.checked})}/>Accept letters on my invitation page</label>
          <button className="btn btn-primary" disabled={saving||loading}>{saving?"Saving…":"Save profile"}</button>
          {profile.username&&<p style={{fontSize:".82rem",color:"#777269",marginTop:14}}>Invitation page: <Link href={getLetterBoxUrl(profile.username)} style={{color:"#702D3A"}}>{getLetterBoxUrl(profile.username)}</Link></p>}
        </form>
        <section style={{background:"white",border:"1px solid rgba(23,36,58,.08)",padding:28}}>
          <h2 className="serif" style={{fontSize:"1.5rem"}}>Privacy</h2><p style={{color:"#777269",lineHeight:1.7}}>Letters and media remain private to their sender and recipient. Scheduled letters stay locked until the database clock reaches their unlock date. Sign out on shared devices.</p><button className="btn btn-outline" onClick={signOut}>Sign out</button>
        </section>
      </div>
    </main>
  );
}
