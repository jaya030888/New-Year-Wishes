"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Feather, Menu, X } from "lucide-react";
import { motion } from "framer-motion";

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav-shell">
      <nav className="container" style={{height:76, display:"flex", alignItems:"center", justifyContent:"space-between", position:"relative", zIndex:20}}>
        <Link href="/" className="serif" style={{fontSize:"1.1rem", letterSpacing:"-.02em"}}>
          Letters <span style={{color:"var(--gold)"}}>from 2026</span>
        </Link>
        <div className="desktop-nav" style={{display:"flex", alignItems:"center", gap:28}}>
          <Link className="nav-link" href="/memory-book">Memory Book</Link>
          <Link className="nav-link" href="/timeline">Timeline</Link>
          <Link className="nav-link" href="/archive">Archive</Link>
          <Link className="btn" href="/login" style={{minHeight:40, color:"white", border:"1px solid rgba(255,255,255,.22)"}}>Sign in</Link>
        </div>
        <button className="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)} style={{background:"none",border:0,color:"white",width:44,height:44}}>
          {open ? <X /> : <Menu />}
        </button>
        {open && (
          <div style={{position:"absolute", left:0,right:0,top:68,padding:16,background:"#17243A",border:"1px solid rgba(255,255,255,.12)",boxShadow:"0 20px 40px rgba(0,0,0,.2)"}}>
            {[["Create a collection","/signup"],["Memory Book","/memory-book"],["Timeline","/timeline"],["Archive","/archive"],["Sign in","/login"]].map(([label,href]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} style={{display:"block",padding:"13px 8px",borderBottom:"1px solid rgba(255,255,255,.08)",fontSize:.92+"rem"}}>{label}</Link>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}

export default function Home() {
  return (
    <main>
      <Header />
      <section className="hero grain">
        <div className="container hero-grid">
          <motion.div initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:.8}}>
            <div className="eyebrow">Letters from 2026</div>
            <h1 className="serif">Some words deserve to stay.</h1>
            <p className="hero-copy">Write letters, keep the moments, and send something that will still feel close years from now.</p>
            <div className="hero-actions">
              <Link href="/signup" className="btn btn-primary" style={{background:"#C5A46D",color:"#17243A"}}>Create Your Collection <ArrowRight size={17}/></Link>
              <Link href="/jaya" className="btn btn-outline">Send Someone a Letter</Link>
            </div>
          </motion.div>
          <motion.div className="seal-envelope" initial={{opacity:0,scale:.94,x:20}} animate={{opacity:1,scale:1,x:0}} transition={{duration:1,delay:.15}}>
            <div className="envelope-back" />
            <div className="envelope-letter"><span className="script" style={{color:"#702D3A",fontSize:"1.15rem"}}>for all the days<br/>we wanted to remember</span></div>
            <div className="envelope-front" />
            <div className="wax-seal"><Feather size={28}/></div>
          </motion.div>
        </div>
      </section>

      <section className="section grain">
        <div className="container">
          <div className="eyebrow">How it works</div>
          <h2 className="section-title serif">Make a memory feel<br/>almost tangible.</h2>
          <div className="steps-grid">
            {[
              ["01","Create your collection","Give your memories a place to live."],
              ["02","Write a letter","Choose a prompt or begin with a blank page."],
              ["03","Customize","Select the paper, envelope and every small detail."],
              ["04","Send instantly","Share a private letter with someone you love."],
              ["05","Preserve","Reopen it in your collection whenever you wish."]
            ].map(([num,title,copy]) => (
              <div className="step" key={num}><span className="step-number">{num}</span><h3>{title}</h3><p>{copy}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{paddingTop:20}}>
        <div className="container">
          <div className="eyebrow">Explore the experience</div>
          <h2 className="section-title serif">There is more than<br/>one way to remember.</h2>
          <div className="experience-grid">
            <article className="experience-card"><span className="eyebrow" style={{color:"#DCC49A",marginBottom:"auto"}}>01 · Letters</span><h3>Handwritten<br/>letters</h3><p>Words, made personal.</p></article>
            <article className="experience-card"><h3>Photo memories</h3><p>A small collection of moments.</p></article>
            <article className="experience-card" style={{background:"#E7DDCE"}}><h3>Voice & video</h3><p>Let them hear you.</p></article>
            <article className="experience-card"><h3>Open-when letters</h3><p>For the days they need you.</p></article>
            <article className="experience-card" style={{background:"#E9D2D1"}}><h3>Future letters</h3><p>Write now. Be opened later.</p></article>
          </div>
        </div>
      </section>

      <section className="section grain" style={{background:"#F0EADF"}}>
        <div className="container">
          <div className="eyebrow">The stationery desk</div>
          <h2 className="section-title serif">Choose how your words arrive.</h2>
          <div className="stationery-grid">
            {[
              ["Vintage correspondence","#E7DDCE","A familiar kind of beautiful."],
              ["Midnight & gold","#702D3A","For words that feel important."],
              ["Blush garden","#A9B4A0","Soft, intimate and quietly romantic."]
            ].map(([title,bg,copy]) => (
              <article className="stationery-card" key={title} style={{background:bg.includes("#702") ? undefined : bg}}>
                <div className="eyebrow" style={{color:"inherit",opacity:.75}}>LETTER 2026</div>
                <h3 className="serif" style={{fontSize:"1.6rem",margin:"12px 0 0"}}>{title}</h3>
                <p style={{opacity:.7,fontSize:.86+"rem"}}>{copy}</p>
                <div className="mini-letter"><div style={{width:"42%",height:4,background:"#C5A46D",marginBottom:18}}/><p className="script" style={{lineHeight:1.8,color:"#702D3A"}}>Dear you,<br/>I have been keeping<br/>this moment for you.</p></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section privacy-strip">
        <div className="container">
          <div className="eyebrow" style={{color:"#C5A46D"}}>Private by intention</div>
          <h2 className="section-title serif">Your memories are yours.</h2>
          <p>Private letters, protected media and authorized access. No public galleries. No artificial engagement. Just the people and moments that matter.</p>
        </div>
      </section>

      <section className="section grain" style={{textAlign:"center"}}>
        <div className="container">
          <div className="eyebrow">Begin a collection</div>
          <h2 className="section-title serif">A little place for everything<br/>you never wanted to forget.</h2>
          <Link href="/signup" className="btn btn-primary" style={{marginTop:18}}>Create Your Collection <ArrowRight size={17}/></Link>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div><div className="serif" style={{fontSize:"1.25rem"}}>Letters <span style={{color:"var(--gold)"}}>from 2026</span></div></div>
            <div className="footer-links"><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link></div>
          </div>
          <div className="footer-bottom">© 2026 Letters from 2026. Made for meaningful words.</div>
        </div>
      </footer>
    </main>
  );
}
