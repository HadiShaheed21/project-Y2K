'use client';
export default function GlobalError({reset}:{error:Error & {digest?:string};reset:()=>void}){return <main className="interior-page"><section className="brand-empty"><p>PROJECT Y2K</p><h1>SOMETHING NEEDS ANOTHER TRY.</h1><p>We couldn’t load this page. Please try again.</p><button onClick={reset}>Try again ↗</button></section></main>}
