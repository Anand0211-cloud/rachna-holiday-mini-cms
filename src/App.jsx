import React, { useEffect } from 'react';
import HolidayMiniPage from './pages/HolidayMiniPage';
import './App.css';

export default function App() {
  useEffect(() => {
    document.title = 'Holiday Mini Sessions 2026 | Photography by Rachna';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Book your Holiday Mini Session with Photography by Rachna in Tenafly, NJ. November 29 & December 5, 2026. A Vogue-inspired holiday portrait experience.'
      );
    }
  }, []);

  return <HolidayMiniPage />;
}
