import type { Metadata } from "next";
import "./globals.css";
import "./extended.css";
export const metadata: Metadata = { title:"Space Game — Stratégie spatiale solo", description:"Bâtissez un empire galactique dans un univers solo persistant.", icons:{icon:"/favicon.svg"} };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fr"><body>{children}</body></html>}
