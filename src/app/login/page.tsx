"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Suspense } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";

function LoginForm() {
  const router=useRouter();
  const searchParams=useSearchParams();
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState(searchParams.get("setup")==="supabase"
    ? "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local and restart the server."
    : searchParams.get("error")==="confirmation"
      ? "Email confirmation failed or the link has expired. Request a new confirmation email and try again."
      : "");
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    const form=new FormData(e.currentTarget);
    const supabase=createSupabaseBrowserClient();
    if(!supabase){setError("Sign-in requires Supabase. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local and restart the server.");return;}
    setLoading(true);
    try{
      const {error}=await supabase.auth.signInWithPassword({email:String(form.get("email")),password:String(form.get("password"))});
      if(error)setError(error.message);
      else {
        const next=searchParams.get("next");
        router.replace(next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
      }
    }catch(e){setError(e instanceof Error?e.message:"Sign-in could not be completed.");}
    finally{setLoading(false);}
  }
  return (
    <main className="auth-page">
      <section className="auth-art"><div style={{textAlign:"center",padding:24,zIndex:2}}><h1 className="serif" style={{fontSize:"clamp(2.8rem,5vw,5rem)",margin:0}}>Welcome back.</h1><p style={{opacity:.65}}>Some words are waiting for you.</p></div></section>
      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <Link className="serif" href="/" style={{display:"inline-block",marginBottom:42}}>← Letters from 2026</Link>
          <div className="eyebrow">Private collection</div><h1 className="serif" style={{fontSize:"2.7rem",margin:"8px 0 28px",fontWeight:500}}>Sign in</h1>
          {error&&<div className="notice">{error}</div>}
          <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required/></div>
          <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" required/></div>
          <button className="btn btn-primary" style={{width:"100%"}} disabled={loading}>{loading?"Opening collection…":"Sign in"}</button>
          <p style={{fontSize:.85+"rem",textAlign:"center",marginTop:22}}>New here? <Link href="/signup" style={{color:"#702D3A",fontWeight:800}}>Create a collection</Link></p>
        </form>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<main className="auth-page"/>}><LoginForm /></Suspense>;
}
