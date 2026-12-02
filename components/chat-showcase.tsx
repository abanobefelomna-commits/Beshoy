"use client";

import { useEffect, useState } from "react";
import { Reveal } from "@/components/motion-primitives";

const conversation = [
  { from: "client", label: "CLIENT", text: "I have some travel footage. Can it feel more cinematic?", time: "10:42 AM" },
  { from: "editor", label: "BESHOY", text: "Absolutely. I can shape the story, pace the scenes, and give the colors a polished film look.", time: "10:43 AM" },
  { from: "client", label: "CLIENT", text: "I’d love it to feel emotional, but still build to an energetic finish.", time: "10:44 AM" },
  { from: "editor", label: "BESHOY", text: "That sounds great. Send me a message below and we’ll plan the edit together.", time: "10:45 AM" },
] as const;

export default function ChatShowcase() {
  const [visibleCount, setVisibleCount] = useState(1);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    let timer: number;
    let nextMessage: number;

    const scheduleNext = () => {
      timer = window.setTimeout(() => {
        setTyping(true);
        nextMessage = window.setTimeout(() => {
          setTyping(false);
          setVisibleCount((current) => current >= conversation.length ? 1 : current + 1);
          scheduleNext();
        }, 950);
      }, visibleCount >= conversation.length ? 3600 : 2100);
    };

    scheduleNext();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(nextMessage);
    };
  }, [visibleCount]);

  return (
    <section className="chat-showcase section-rule" aria-labelledby="chat-showcase-title">
      <Reveal className="chat-intro" direction="right" distance={20}>
        <p className="chat-eyebrow"><span/> A CONVERSATION PREVIEW</p>
        <h2 id="chat-showcase-title">Every great edit starts with an idea.</h2>
        <p>Share the feeling you want your video to create. We’ll shape the story from there.</p>
        <a className="chat-cta" href="#contact">Start a project <span aria-hidden="true">↘</span></a>
      </Reveal>

      <Reveal className="chat-window" direction="left" distance={22} delay={0.12} aria-label="Sample conversation between a client and Beshooy">
        <header className="chat-window-head">
          <span className="chat-avatar" aria-hidden="true">BZ</span>
          <span className="chat-person"><strong>Beshooy Zayer</strong><small>Video Editor</small></span>
          <span className="chat-available"><i/> Available for projects</span>
        </header>
        <div className="chat-messages">
          {conversation.slice(0, visibleCount).map((message, index) => (
            <article className={`chat-message chat-${message.from}`} key={`${index}-${message.text}`}>
              <small>{message.label}</small>
              <p>{message.text}</p>
              <time>{message.time}</time>
            </article>
          ))}
          {typing && <div className="chat-typing" aria-label="Beshooy is typing"><i/><i/><i/></div>}
        </div>
        <footer className="chat-window-foot"><span>Preview · sample exchange</span><span className="chat-send-icon" aria-hidden="true">➤</span></footer>
      </Reveal>
    </section>
  );
}
