"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function SignupPage() {
  const router = useRouter();
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const displayName = String(form.get("name")).trim();
    const enteredUsername = String(form.get("username") ?? "").trim().toLowerCase();
    const username = enteredUsername || displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 24);
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      setError("Add a username with 3–24 letters, numbers or underscores, or use a display name that creates one.");
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Registration requires Supabase. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local, then restart the server.");
      return;
    }
    setLoading(true);
    try{
      const {data,error} = await supabase.auth.signUp({
        email,
        password,
        options:{
          data:{display_name:displayName,username},
          emailRedirectTo:new URL("/auth/callback?next=/dashboard",window.location.origin).toString(),
        },
      });
      if (error) setError(error.message);
      else if (data.session) router.replace("/dashboard");
      else setNotice("Check your email to confirm your account. Your collection will be ready after confirmation.");
    }catch(e){setError(e instanceof Error?e.message:"Registration could not be completed.");}
    finally{setLoading(false);}
  }

  return (
    <main className="auth-page">
      <section className="auth-art">
        <div style={{textAlign:"center",padding:24,zIndex:2}}>
          <div className="wax-seal" style={{position:"relative",left:"auto",top:"auto",margin:"0 auto 28px",width:72,height:72}}>26</div>
          <h1 className="serif" style={{fontSize:"clamp(2.5rem,5vw,4.5rem)",margin:0}}>Letters<br/><span style={{color:"var(--gold)"}}>from 2026</span></h1>
          <p style={{opacity:.65,maxWidth:360,margin:"18px auto"}}>A little place for everything you never wanted to forget.</p>
        </div>
      </section>
      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <Link className="serif" href="/" style={{display:"inline-block",marginBottom:42}}>← Letters from 2026</Link>
          <div className="eyebrow">Begin</div>
          <h1 className="serif" style={{fontSize:"2.7rem",margin:"8px 0 28px",fontWeight:500}}>Create your collection</h1>
          {error && <div className="notice">{error}</div>}
          {notice && <div className="notice">{notice}</div>}
          <div className="field"><label htmlFor="name">Display name</label><input id="name" name="name" required placeholder="Your name"/></div>
          <div className="field"><label htmlFor="username">Your unique username</label><input id="username" name="username" maxLength={24} pattern="[a-z0-9_]+" autoCapitalize="none" placeholder="Leave blank to use your display name"/><small style={{color:"#777269"}}>Leave blank and we’ll make your invitation address from your display name.</small></div>
          <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required placeholder="you@example.com"/></div>
          <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" required minLength={8} placeholder="At least 8 characters"/></div>
          <button className="btn btn-primary" style={{width:"100%"}} disabled={loading}>{loading?"Creating collection…":"Create My Collection"}</button>
          <p style={{fontSize:.85+"rem",textAlign:"center",marginTop:22}}>Already have a collection? <Link href="/login" style={{color:"#702D3A",fontWeight:800}}>Sign in</Link></p>
        </form>
      </section>
    </main>
  );
}
