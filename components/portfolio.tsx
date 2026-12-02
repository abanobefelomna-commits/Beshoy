"use client";

import { useEffect, useRef, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { demoVideo, images, projects, socialLinks, whatsappNumber, type Project } from "@/data/portfolio";
import ChatShowcase from "@/components/chat-showcase";
import { CINEMATIC_EASE, Reveal, SCROLL_VIEWPORT } from "@/components/motion-primitives";

type IconName = Project["icon"] | "play" | "home" | "user" | "mail" | "sun" | "moon" | "arrow" | "scissors" | "clapper" | "palette" | "send" | "youtube" | "facebook" | "instagram" | "tiktok" | "x" | "close" | "chevron" | "whatsapp";

function Icon({ name, size = 18, fill = "none" }: { name: IconName; size?: number; fill?: string }) {
  const common = { stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const shapes: Record<IconName, React.ReactNode> = {
    play: <><circle cx="12" cy="12" r="10"/><path fill="currentColor" stroke="none" d="m10 7 7 5-7 5z"/></>,
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-7h6v7"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M5 21c.4-4 2.7-6 7-6s6.6 2 7 6"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></>,
    moon: <path d="M20.8 14.2A8.5 8.5 0 0 1 9.8 3.2 8.8 8.8 0 1 0 20.8 14.2Z"/>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    camera: <><path d="M14 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9"/><path d="m14 5 2 4h7l-4-7h-3l-2 3Z"/><circle cx="10" cy="12.5" r="3"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    music: <><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></>,
    plane: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
    cart: <><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M2 3h2l2.7 12.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L22 8H5"/></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>,
    bolt: <path d="m13 2-3 8H5l6 12 3-8h5L13 2Z"/>,
    scissors: <><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8.2 8.2 12.6 12.6M14.5 9.5 20 4M8.2 15.8 12 12"/></>,
    clapper: <><path d="M3 8h18v13H3z"/><path d="M3 8 5 3l5 2-2 3 5-3 4 3 2-5 4 2-2 3"/><path d="M7 12h2m4 0h2m-8 4h2m4 0h2"/></>,
    palette: <><path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.4-3.4 1.9 1.9 0 0 1 1.4-3.3H18a3 3 0 0 0 3-3C21 6.7 17 3 12 3Z"/><circle cx="7.5" cy="10" r=".7"/><circle cx="11" cy="7" r=".7"/><circle cx="16" cy="8" r=".7"/></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
    youtube: <><rect x="2" y="5" width="20" height="14" rx="4"/><path fill="currentColor" stroke="none" d="m10 9 5 3-5 3z"/></>,
    facebook: <path d="M14 8h3V4h-3a5 5 0 0 0-5 5v3H6v4h3v5h4v-5h3l1-4h-4V9a1 1 0 0 1 1-1Z"/>,
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></>,
    tiktok: <><path d="M14 4v11a4 4 0 1 1-4-4"/><path d="M14 4c1 3 3 4 6 4"/></>,
    x: <path d="m4 4 16 16M20 4 4 20"/>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    whatsapp: <><path d="M20.5 11.8a8.4 8.4 0 0 1-12.4 7.4L3 21l1.8-4.8a8.5 8.5 0 1 1 15.7-4.4Z"/><path d="M8 8.3c.5 2.4 2.8 4.8 5.2 5.4l1.3-1.3 2 1c-.2 1.7-1.4 2.4-2.8 2.2-3.1-.5-6.7-3.8-7.2-6.8-.2-1.4.6-2.6 2.2-2.8l1 2z"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill} {...common}>{shapes[name]}</svg>;
}

const testimonials = [
  { quote: "Amazing work! The editing style is incredible, and the storytelling is top-notch.", name: "Creative Viewer", initials: "CV" },
  { quote: "Every scene feels intentional. The pacing and color work brought the whole story to life.", name: "Film Enthusiast", initials: "FE" },
  { quote: "A polished, cinematic cut from the first frame to the last. Beautifully put together.", name: "Studio Guest", initials: "SG" },
  { quote: "Strong visuals, thoughtful transitions, and an edit that really holds your attention.", name: "Creative Guest", initials: "CG" },
];

function LogoMark() {
  return <svg aria-hidden="true" viewBox="0 0 40 40" className="logo-mark"><path d="M5 4h6l24 13.7v4.6L11 36H5z" fill="none" stroke="currentColor" strokeWidth="2.5"/><path d="M13 8v24L33 20z" fill="currentColor"/><path d="m5 4 8 4v24l-8 4z" fill="currentColor" opacity=".56"/></svg>;
}

export default function Portfolio() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [activeNav, setActiveNav] = useState("work");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [catalog, setCatalog] = useState<{ videos: Project[]; hasProjects: boolean }>({ videos: [], hasProjects: false });
  const [testimonial, setTestimonial] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const previousColorScheme = root.style.colorScheme;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    return () => {
      delete root.dataset.theme;
      root.style.colorScheme = previousColorScheme;
    };
  }, [theme]);

  useEffect(() => {
    let active = true;
    fetch("/api/videos", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data: { videos?: Project[]; hasProjects?: boolean } | null) => {
        if (active && Array.isArray(data?.videos)) {
          setCatalog({ videos: data.videos, hasProjects: Boolean(data.hasProjects) });
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const openProject = (project: Project, trigger: HTMLButtonElement) => {
    lastTriggerRef.current = trigger;
    setSelectedProject(project);
  };

  const closeProject = () => {
    setSelectedProject(null);
    window.setTimeout(() => lastTriggerRef.current?.focus(), 0);
  };

  useEffect(() => {
    if (!selectedProject) return;
    modalCloseRef.current?.focus();
    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeProject();
      if (event.key === "Tab") {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), iframe, a[href], textarea:not([disabled])");
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!dialogRef.current?.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleDialogKeys);
    document.body.classList.add("modal-open");
    return () => {
      window.removeEventListener("keydown", handleDialogKeys);
      document.body.classList.remove("modal-open");
    };
  }, [selectedProject]);

  useEffect(() => {
    const ids = ["work", "about", "contact"];
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveNav(visible.target.id);
    }, { rootMargin: "-15% 0px -65% 0px", threshold: [0, .25, .6] });
    ids.forEach((id) => { const section = document.getElementById(id); if (section) observer.observe(section); });
    return () => observer.disconnect();
  }, []);

  const sendWhatsApp = () => {
    const cleanMessage = message.trim();
    if (!cleanMessage) { setError("Please write a short message first."); return; }
    setError("");
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(cleanMessage)}`, "_blank", "noopener,noreferrer");
  };

  const moveTestimonial = (direction: number) => {
    setTestimonial((current) => (current + direction + testimonials.length) % testimonials.length);
  };

  const visibleProjects = catalog.hasProjects ? catalog.videos : projects;
  const featuredProject = catalog.hasProjects
    ? catalog.videos.find((project) => project.featured) || catalog.videos[0]
    : projects[0];

  return (
    <MotionConfig reducedMotion="user">
    <div className={`site-shell theme-${theme}`} data-theme={theme}>
      <div className="hero-scene" style={{ backgroundImage: `${theme === "dark" ? "linear-gradient(90deg,rgba(5,6,6,.98) 0%,rgba(5,6,6,.86) 31%,rgba(5,6,6,.18) 77%,rgba(5,6,6,.55) 100%),linear-gradient(0deg,#050606 0%,transparent 26%)" : "linear-gradient(90deg,rgba(246,243,237,.98) 0%,rgba(246,243,237,.88) 31%,rgba(246,243,237,.12) 77%,rgba(246,243,237,.38) 100%),linear-gradient(0deg,#f6f3ed 0%,transparent 29%)"},url("${images.hero}")` }}>
        <motion.header
          className="topbar"
          initial={{ opacity: 0, y: -14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={SCROLL_VIEWPORT}
          transition={{ duration: 0.5, ease: CINEMATIC_EASE }}
        >
          <a className="brand" href="#top" aria-label="Beshooy Zayer home" onClick={() => setActiveNav("work")}>
            <LogoMark/><span className="brand-copy"><strong>Beshooy <em>Zayer</em></strong><small>VIDEO EDITOR</small></span>
          </a>
          <nav className="main-nav" aria-label="Main navigation">
            <a className={activeNav === "work" ? "active" : ""} href="#work" onClick={() => setActiveNav("work")}><Icon name="home" size={16}/> Work</a>
            <a className={activeNav === "about" ? "active" : ""} href="#about" onClick={() => setActiveNav("about")}><Icon name="user" size={16}/> About</a>
            <a className={activeNav === "contact" ? "active" : ""} href="#contact" onClick={() => setActiveNav("contact")}><Icon name="mail" size={16}/> Contact</a>
          </nav>
          <button className="theme-toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            <Icon name="sun" size={15}/><span className="toggle-dot"/><Icon name="moon" size={15}/>
          </button>
        </motion.header>

        <section className="hero-copy" id="top">
          <Reveal className="eyebrow" direction="down" distance={12} delay={0.04}><span>VIDEO EDITOR</span><b>PORTFOLIO</b><i/></Reveal>
          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={SCROLL_VIEWPORT}
            transition={{ duration: 0.65, delay: 0.12, ease: CINEMATIC_EASE }}
          >Turn Ideas<br/>Into <span>Visual</span> Stories</motion.h1>
          <motion.p
            className="hero-subtitle"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={SCROLL_VIEWPORT}
            transition={{ duration: 0.55, delay: 0.2, ease: CINEMATIC_EASE }}
          >Creative <b>•</b> Professional <b>•</b> Cinematic</motion.p>
          <Reveal className="hero-actions" delay={0.28} distance={16}>
            <a className="explore-link" href="#work"><span className="hero-play"><Icon name="play" size={17}/></span>Explore My Work <Icon name="arrow" size={16}/></a>
            <span className="action-divider"/>
            <a href="#about" className="about-link">About Me <span aria-hidden="true">↓</span></a>
          </Reveal>
        </section>
        <div className="film-edge film-left" aria-hidden="true"/>
      </div>

      <main>
        <section id="work" className="work-section" aria-label="Selected video projects">
          {visibleProjects.length ? <div className="project-grid">
            {visibleProjects.map((project, index) => (
              <motion.button
                className="project-card"
                key={project.id || project.title}
                onClick={(event) => openProject(project, event.currentTarget)}
                aria-label={`Play ${project.title}, ${project.category}`}
                style={{ backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.78),transparent 54%),url("${project.image}")` }}
                initial={{ opacity: 0, y: 26, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: false, amount: 0.15 }}
                transition={{ duration: 0.55, delay: (index % 4) * 0.08, ease: CINEMATIC_EASE }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
              >
                <span className="project-meta"><span><Icon name={project.icon} size={14}/>{project.category}</span><time>{project.duration}</time></span>
                <strong>{project.title}</strong><span className="card-play"><Icon name="play" size={17}/></span>
              </motion.button>
            ))}
          </div> : <Reveal className="work-empty"><strong>New work coming soon</strong><p>Published video projects will appear here.</p></Reveal>}
          {visibleProjects.length > 0 && (
            <motion.a
              href="#featured"
              className="outline-button all-projects"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SCROLL_VIEWPORT}
              transition={{ duration: 0.5, delay: 0.12, ease: CINEMATIC_EASE }}
            >View All Projects <Icon name="arrow" size={16}/></motion.a>
          )}
        </section>

        <section className="about-section section-rule" id="about">
          <Reveal className="about-copy" direction="right" distance={20}>
            <SectionTitle>About Me</SectionTitle>
            <h2>Beshooy <span>Zayer</span></h2>
            <p>I&apos;m a passionate video editor who loves turning ideas into captivating visual stories. With a creative eye and a professional touch, I craft videos that inspire, entertain, and leave a lasting impression.</p>
            <a href="#featured" className="outline-button learn-more">Learn More <Icon name="arrow" size={15}/></a>
          </Reveal>
          <Reveal className="film-art" direction="none" scale={0.95} delay={0.12} style={{ backgroundImage: `${theme === "dark" ? "linear-gradient(100deg,rgba(5,6,6,.3),rgba(174,79,25,.24),rgba(5,6,6,.42)),linear-gradient(90deg,#050606 0%,transparent 18%,rgba(5,6,6,.08) 75%,#050606 100%)" : "linear-gradient(100deg,rgba(246,243,237,.16),rgba(174,79,25,.18),rgba(246,243,237,.16)),linear-gradient(90deg,#f6f3ed 0%,transparent 18%,rgba(246,243,237,.06) 75%,#f6f3ed 100%)"},url("${images.film}")` }} aria-hidden="true"><div className="reel-rings"/></Reveal>
          <Reveal className="skills-block" direction="up" distance={20} delay={0.08}>
            <SectionTitle>My Skills</SectionTitle>
            <div className="skills-grid">
              <Skill icon="scissors" first="Video" second="Editing" delay={0}/>
              <Skill icon="clapper" first="Motion" second="Graphics" delay={0.08}/>
              <Skill icon="palette" first="Color" second="Grading" delay={0.16}/>
              <Skill icon="play" first="Story" second="telling" delay={0.24}/>
            </div>
          </Reveal>
        </section>

        <section id="featured" className="featured-section section-rule">
          {featuredProject ? <>
            <motion.button
              className="featured-image"
              onClick={(event) => openProject(featuredProject, event.currentTarget)}
              aria-label={`Play featured project ${featuredProject.title}`}
              style={{ backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.75),transparent 60%),url("${featuredProject.image}")` }}
              initial={{ opacity: 0, x: -24, scale: 0.97 }}
              whileInView={{ opacity: 1, x: 0, scale: 1 }}
              viewport={SCROLL_VIEWPORT}
              transition={{ duration: 0.65, ease: CINEMATIC_EASE }}
            >
              <span className="featured-badge"><Icon name="star" size={14} fill="currentColor"/> Featured Project</span>
              <span className="featured-big-play"><Icon name="play" size={30}/></span>
              <span className="featured-image-caption"><strong>{featuredProject.title}</strong><small>{featuredProject.description || "A cinematic journey around the world"}</small></span>
              <time>{featuredProject.duration}</time>
            </motion.button>
            <Reveal className="featured-copy" direction="left" distance={24} delay={0.12}>
              <SectionTitle>Featured Project</SectionTitle>
              <h2>{featuredProject.title}</h2>
              <p>{featuredProject.description || "A breathtaking cinematic journey that captures the beauty of our world, with stunning visuals and dynamic editing."}</p>
              <div className="featured-actions"><button className="filled-button" onClick={(event) => openProject(featuredProject, event.currentTarget)}><Icon name={featuredProject.youtubeId || featuredProject.videoUrl ? "play" : "youtube"} size={17} fill="currentColor"/> {featuredProject.youtubeId || featuredProject.videoUrl ? "Watch Project" : "Watch Demo"}</button><a href="#work" className="outline-button">View More Projects <Icon name="arrow" size={15}/></a></div>
            </Reveal>
          </> : <Reveal className="featured-copy featured-empty">
            <SectionTitle>Featured Project</SectionTitle>
            <h2>New work coming soon</h2>
            <p>Published projects will appear here as soon as they are added in the admin studio.</p>
          </Reveal>}
          <div className="film-edge film-right" aria-hidden="true"/>
        </section>

        <section className="testimonial-section section-rule" style={{ backgroundImage: `${theme === "dark" ? "linear-gradient(90deg,#050606 0%,rgba(5,6,6,.94) 35%,rgba(5,6,6,.16) 83%)" : "linear-gradient(90deg,#f6f3ed 0%,rgba(246,243,237,.93) 37%,rgba(246,243,237,.12) 84%)"},url("${images.city}")` }} aria-label="Testimonials">
          <Reveal className="testimonial-copy" direction="up" distance={22}>
            <SectionTitle>What People Say</SectionTitle>
            <div className="quote-row"><span className="quote-mark">“</span><blockquote key={testimonial}>{testimonials[testimonial].quote}</blockquote></div>
            <div className="reviewer"><span className="review-avatar">{testimonials[testimonial].initials}</span><span><strong>{testimonials[testimonial].name}</strong><span className="stars" aria-label="5 stars">★★★★★</span></span></div>
            <small className="sample-note">Sample testimonial</small>
          </Reveal>
          <Reveal className="testimonial-controls" direction="up" distance={16} delay={0.14}>
            <div className="quote-arrows"><button onClick={() => moveTestimonial(-1)} aria-label="Previous testimonial"><Icon name="chevron" size={15}/></button><button onClick={() => moveTestimonial(1)} aria-label="Next testimonial"><Icon name="chevron" size={15}/></button></div>
            <div className="quote-dots">{testimonials.map((item, index) => <button key={item.initials} className={index === testimonial ? "selected" : ""} onClick={() => setTestimonial(index)} aria-label={`Show testimonial ${index + 1}`}/>)}</div>
          </Reveal>
        </section>

        <ChatShowcase/>

        <section id="contact" className="contact-section section-rule">
          <Reveal className="contact-form-block" direction="up" distance={22}>
            <SectionTitle>Get In Touch</SectionTitle>
            <h2>Let&apos;s Create Something <span>Amazing</span> Together!</h2>
            <label className="sr-only" htmlFor="contact-message">Your message</label>
            <textarea id="contact-message" value={message} onChange={(event) => { setMessage(event.target.value); if (event.target.value.trim()) setError(""); }} placeholder="Your message here..." aria-describedby={error ? "contact-error" : undefined}/>
            {error && <p className="form-error" id="contact-error" role="alert">{error}</p>}
            <button className="filled-button send-button" onClick={sendWhatsApp}><Icon name="send" size={18} fill="currentColor"/> Send Message via WhatsApp</button>
          </Reveal>
          <motion.a
            className="whatsapp-card"
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat with Beshooy on WhatsApp"
            initial={{ opacity: 0, y: 22, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={SCROLL_VIEWPORT}
            transition={{ duration: 0.6, delay: 0.12, ease: CINEMATIC_EASE }}
          >
            <Icon name="whatsapp" size={48}/><strong>Chat on WhatsApp</strong><b>+20 10 1639 6460</b><small>Quick &amp; Easy Contact</small>
          </motion.a>
          <Reveal className="camera-art" direction="left" distance={20} delay={0.2} style={{ backgroundImage: `${theme === "dark" ? "linear-gradient(90deg,rgba(5,6,6,.2),rgba(5,6,6,.05) 42%,rgba(5,6,6,.18))" : "linear-gradient(90deg,rgba(246,243,237,.2),rgba(246,243,237,.03) 42%,rgba(246,243,237,.22))"},url("${images.camera}")` }} aria-hidden="true"><span>Video<br/>Speaks!</span></Reveal>
        </section>
      </main>

      <motion.footer
        className="footer section-rule"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={SCROLL_VIEWPORT}
        transition={{ duration: 0.55, ease: CINEMATIC_EASE }}
      >
        <a className="footer-brand" href="#top"><LogoMark/><strong>Beshooy <em>Zayer</em></strong><i/> <span>Video Editor</span></a>
        <div className="footer-motto"><i/>Create <b>•</b> Edit <b>•</b> Inspire<i/></div>
        <div className="social-links" aria-label="Social media">
          <a href={socialLinks.youtube} aria-label="YouTube"><Icon name="youtube" size={17} fill="currentColor"/></a><a href={socialLinks.facebook} aria-label="Facebook"><Icon name="facebook" size={17} fill="currentColor"/></a><a href={socialLinks.instagram} aria-label="Instagram"><Icon name="instagram" size={17}/></a><a href={socialLinks.tiktok} aria-label="TikTok"><Icon name="tiktok" size={17}/></a><a href={socialLinks.x} aria-label="X"><Icon name="x" size={17}/></a>
        </div>
      </motion.footer>

      {selectedProject && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeProject(); }}>
        <section ref={dialogRef} className="video-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-heading"><span><small>{selectedProject.youtubeId || selectedProject.videoUrl ? "PROJECT VIDEO" : "VIDEO PREVIEW · DEMO"}</small><strong id="modal-title">{selectedProject.title}</strong></span><button ref={modalCloseRef} onClick={closeProject} aria-label="Close video preview"><Icon name="close" size={21}/></button></div>
          <div className="video-frame">{selectedProject.youtubeId ? <iframe src={`https://www.youtube-nocookie.com/embed/${selectedProject.youtubeId}?autoplay=1&rel=0`} title={`${selectedProject.title} — project video`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/> : selectedProject.videoUrl ? <video src={selectedProject.videoUrl} controls autoPlay playsInline preload="metadata" aria-label={selectedProject.title}/> : <iframe src={`https://www.youtube-nocookie.com/embed/${demoVideo.id}?autoplay=1&rel=0`} title={`${selectedProject.title} — ${demoVideo.title}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>}</div>
          {!selectedProject.youtubeId && !selectedProject.videoUrl && <p className="demo-note">Temporary public demo video by Blender Foundation. Replace with the finished project video when available.</p>}
        </section>
      </div>}
    </div>
    </MotionConfig>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div className="section-title"><h3>{children}</h3><i/></div>;
}

function Skill({ icon, first, second, delay = 0 }: { icon: IconName; first: string; second: string; delay?: number }) {
  return <Reveal className="skill" delay={delay} distance={18} scale={0.96}><span className="skill-icon"><Icon name={icon} size={25}/></span><strong>{first}<br/>{second}</strong></Reveal>;
}
