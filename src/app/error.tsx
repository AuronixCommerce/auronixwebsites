"use client";
export default function ErrorPage({reset}:{error:Error;reset:()=>void}){return <section className="wrap page-hero"><h1>Something didn’t load.</h1><p>Try again, or contact business@auronixcommerce.com.</p><button className="button primary spaced" onClick={reset}>Try again</button></section>;}
