"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Heart } from "lucide-react";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function InvitationContent(){
  const params=useParams<{username:string}>();
  const username=params.username;
  const [profile,setProfile]=useState<{username:string;display_name:string|null;bio:string|null;profile_image:string|null;accepting_letters:boolean}|null>(null);
  const [error,setError]=useState("");
  useEffect(()=>{let active=true;fetch(`/api/profiles/${encodeURIComponent(username)}`).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"This collection is unavailable.");if(active)setProfile(data)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load this collection.")});return()=>{active=false}},[username]);
  const name=profile?.display_name||username.charAt(0).toUpperCase()+username.slice(1);
  if(!profile){
    return <main style={{minHeight:"100vh",background:"var(--cream)",display:"grid",placeItems:"center",padding:24,textAlign:"center"}}>
      <section style={{maxWidth:560}}>
        <Link className="serif" href="/" style={{color:"var(--navy)"}}>Letters <span style={{color:"var(--gold)"}}>from 2026</span></Link>
        {error?<><div className="eyebrow" style={{color:"var(--gold)",marginTop:56}}>Collection unavailable</div>
          <h1 className="serif" style={{fontSize:"clamp(2.7rem,7vw,4.5rem)",fontWeight:500,margin:"12px 0"}}>We couldn’t find this collection.</h1>
          <p role="alert" style={{color:"#777269",lineHeight:1.7}}>{error}</p>
          <Link href="/" className="btn btn-primary" style={{marginTop:16}}>Return home<ArrowRight size={17}/></Link></>
          :<p role="status" style={{color:"#777269",marginTop:56}}>Loading collection…</p>}
      </section>
    </main>;
  }
  return (
    <main>
      <nav style={{position:"absolute",zIndex:5,left:0,right:0,height:76,color:"white",display:"flex",alignItems:"center"}}>
        <div className="container" style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><Link className="serif" href="/">Letters <span style={{color:"var(--gold)"}}>from 2026</span></Link><Link href="/login" style={{fontSize:.82+"rem",fontWeight:800}}>Sign in</Link></div>
      </nav>
      <section className="profile-hero">
        <div style={{zIndex:2,padding:"60px 20px"}}>
          {profile?.profile_image?<Image src={profile.profile_image} alt="" width={96} height={96} unoptimized style={{width:96,height:96,objectFit:"cover",borderRadius:"50%",margin:"0 auto 24px"}}/>:<div style={{width:96,height:96,borderRadius:"50%",background:"#E7DDCE",margin:"0 auto 24px",border:"5px solid rgba(255,255,255,.12)",display:"grid",placeItems:"center",color:"#702D3A"}}><Heart size={34}/></div>}
          <div className="eyebrow" style={{color:"var(--gold)"}}>{profile?.accepting_letters?"A letter is waiting to be written":"Not accepting letters right now"}</div>
          <h1 className="serif" style={{fontSize:"clamp(3.2rem,8vw,6.5rem)",lineHeight:.95,fontWeight:500,margin:"14px 0"}}>Dear {name},</h1>
          <p style={{maxWidth:520,margin:"0 auto 28px",color:"rgba(248,244,236,.72)",lineHeight:1.7}}>{profile?.bio||"Write about the moments that mattered, the words you almost said, and everything you want to remember."}</p>
          {error&&<p role="alert" style={{color:"#F5D7D7"}}>{error}</p>}
          {profile?.accepting_letters&&<Link href={`/write/${username}`} className="btn" style={{background:"var(--gold)",color:"var(--navy)"}}>Write a letter for {name}<ArrowRight size={17}/></Link>}
        </div>
      </section>
      <section className="section" style={{textAlign:"center"}}><div className="container"><div className="eyebrow">For {name}</div><h2 className="serif section-title">No account needed.</h2><p style={{color:"#777269",maxWidth:560,margin:"-10px auto 0",lineHeight:1.7}}>Send a personal letter privately. Guests may send text letters. Sign in to attach private media and receive replies.</p></div></section>
    </main>
  );
}

export default function InvitationPage(){
  return <Suspense fallback={<main style={{minHeight:"100vh",background:"#17243A"}}/>}><InvitationContent /></Suspense>;
}
