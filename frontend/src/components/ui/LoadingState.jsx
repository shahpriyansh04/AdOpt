"use client";

import { useState, useEffect } from "react";

/** The steps of a long task, one bar each. It repeats until the task is done. */
export default function LoadingState({ messages }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % messages.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [messages.length]);

  return (
    <div role="status">
      <div aria-hidden="true" className="flex gap-1.5">
        {messages.map((message, i) => (
          <span key={message} className="h-12 md:h-16 flex-1 bg-band-ink/12 overflow-hidden">
            <span
              className="block h-full bg-band-ink origin-left transition-transform duration-700 ease-out"
              style={{ transform: `scaleX(${i <= currentIndex ? 1 : 0})` }}
            />
          </span>
        ))}
      </div>
      <p className="mt-5 text-lg font-medium">{messages[currentIndex]}...</p>
    </div>
  );
}
