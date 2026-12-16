import Link from 'next/link';
import { notFound } from 'next/navigation';
import Image from 'next/image';
export const instant = false;
const pages:Record<string,{title:string;eyebrow:string;body:string;draft?:boolean}>={
 about:{title:'THE PAST HAS A FUTURE.',eyebrow:'ABOUT THE PROJECT',body:'Project Y2K brings together vintage watches, streetwear and accessories through a shared appreciation for individuality and nostalgic design.'},
 contact:{title:'FIND US IN CALICUT.',eyebrow:'CONTACT / LOCATION',body:'South Beach, Calicut, Kerala, India. Contact details and opening hours will be shared when confirmed.'},
 updates:{title:'WHAT COMES NEXT.',eyebrow:'UPDATES / THE PROJECT',body:'New finds and project updates will appear here when available.'},
 privacy:{title:'PRIVACY POLICY',eyebrow:'INFORMATION / DRAFT',body:'This policy is a draft and has not yet been approved. Contact details and data practices will be published when confirmed.',draft:true},
 terms:{title:'TERMS & CONDITIONS',eyebrow:'INFORMATION / DRAFT',body:'These terms are a draft and have not yet been approved. Final terms will be published when confirmed.',draft:true},
 shipping:{title:'SHIPPING',eyebrow:'INFORMATION / DRAFT',body:'Shipping information is a draft. Delivery areas, charges and timelines have not yet been confirmed.',draft:true},
 returns:{title:'RETURNS & REFUNDS',eyebrow:'INFORMATION / DRAFT',body:'Returns and refund information is a draft. The final policy has not yet been confirmed.',draft:true},
};
export default async function InfoPage({params}:{params:Promise<{info:string}>}){const {info}=await params;const page=pages[info];if(!page)notFound();return <main className="info-page"><div className="info-copy"><p>{page.eyebrow}</p><h1>{page.title}</h1><div className="info-rule"/><p className="info-body">{page.body}</p>{page.draft&&<p className="info-draft">DRAFT · NOT A FINAL POLICY</p>}<Link href="/en/products">Explore the collection ↗</Link></div>{(info==='about'||info==='updates')&&<div className="info-photo"><Image src={info==='about'?'/images/y2k/streetwear.jpg':'/images/y2k/watch-alt.jpg'} alt="Editorial photograph" fill sizes="(max-width:767px) 100vw, 50vw" className="object-cover"/></div>}</main>}
