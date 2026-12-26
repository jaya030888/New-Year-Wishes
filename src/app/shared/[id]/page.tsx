"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";

function SharedContent(){
  const params=useParams<{id:string}>();
  const id=params.id;
  return (
    <main className="letter-open"><article className="opened-letter" style={{minHeight:480}}>
      <div className="eyebrow">Private shared scrapbook · {id}</div><h1 className="serif" style={{fontSize:"3.2rem",fontWeight:500}}>A page we made together.</h1><p className="serif" style={{lineHeight:1.9}}>This private space is reserved for authorized collaborators. It should never be public or visible outside its invited contributors.</p><Link href="/dashboard" className="btn btn-primary" style={{marginTop:20}}>Sign in to collaborate</Link>
    </article></main>
  );
}

export default function SharedPage(){
  return <Suspense fallback={<main className="letter-open"/>}><SharedContent /></Suspense>;
}
