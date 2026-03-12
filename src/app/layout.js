'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import './globals.css';

export default function RootLayout({ children }) {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smooth: true,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    return () => lenis.destroy();
  }, []);

  return (
    <html lang="en">
      <head>
        <title>Snooker Room 🎱</title>
        <meta name="description" content="A friendly, fast way to pick your secret snooker ball." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/logo.png" />
      </head>
      <body>
        <div className="app-container">
          <nav className="navbar">
            <a href="/" className="nav-brand">
              <img src="/logo.png" alt="Logo" />
              <span>Snooker Room</span>
            </a>
          </nav>

          <main className="main-content">
            {children}
          </main>

          <footer className="footer">
            Friendly Snooker App &copy; 2026
          </footer>
        </div>
      </body>
    </html>
  );
}
