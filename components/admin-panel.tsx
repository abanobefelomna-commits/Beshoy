"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseYouTubeUrl } from "@/lib/youtube";

type AdminVideo = {
  id: string;
  title: string;
  category: string;
  description: string;
  duration: string;
  videoUrl?: string;
  youtubeVideoId: string | null;
  thumbnailUrl: string | null;
  fileSizeBytes: number | null;
  clientName: string | null;
  featured: boolean;
  published: boolean;
  displayOrder: number;
  source: "youtube" | "upload";
  createdAt?: string;
  updatedAt?: string;
};

type ProjectFields = {
  title: string;
  category: string;
  description: string;
  duration: string;
  thumbnailUrl: string;
  clientName: string;
  displayOrder: string;
  featured: boolean;
  published: boolean;
  youtubeUrl: string;
};

const categoryOptions = ["Cinematic", "Commercial", "Fashion", "Music", "Travel", "Product", "Storytelling", "Creative"];

const emptyFields: ProjectFields = {
  title: "",
  category: "Cinematic",
  description: "",
  duration: "",
  thumbnailUrl: "",
  clientName: "",
  displayOrder: "0",
  featured: false,
  published: true,
  youtubeUrl: "",
};

function formatSize(bytes: number | null) {
  if (!bytes) return "0 MB";
  const size = bytes / (1024 * 1024);
  return `${size < 10 ? size.toFixed(1) : Math.round(size)} MB`;
}

export default function AdminPanel() {
  const [phase, setPhase] = useState<"loading" | "setup" | "login" | "dashboard" | "error">("loading");
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState("");
  const [videos, setVideos] = useState<AdminVideo[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [setupToken, setSetupToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [source, setSource] = useState<"youtube" | "upload">("youtube");
  const [fields, setFields] = useState<ProjectFields>(emptyFields);
  const fileInput = useRef<HTMLInputElement>(null);
  const formSection = useRef<HTMLElement>(null);

  const youtubePreview = useMemo(() => parseYouTubeUrl(fields.youtubeUrl)?.thumbnailUrl ?? null, [fields.youtubeUrl]);
  const thumbnailPreview = fields.thumbnailUrl.trim() || youtubePreview;
  const publishedCount = videos.filter((video) => video.published).length;

  const loadVideos = useCallback(async () => {
    setLoadingVideos(true);
    try {
      const response = await fetch("/api/admin/videos", { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401) {
        setPhase("login");
        throw new Error("Your session expired. Sign in again.");
      }
      if (!response.ok) throw new Error(data.error || "Could not load your projects.");
      setVideos(Array.isArray(data.videos) ? data.videos : []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load your projects.");
    } finally {
      setLoadingVideos(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/status", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "The admin service is not ready yet.");
        if (active) setStorageReady(Boolean(data.storageConfigured));
        if (active) setPhase(data.authenticated ? "dashboard" : data.setupRequired ? "setup" : "login");
      })
      .catch((error) => {
        if (active) {
          setNotice(error instanceof Error ? error.message : "The admin service is not ready yet.");
          setPhase("error");
        }
      });
    return () => { active = false; };
  }, []);

  useEffect(() => { if (phase === "dashboard") void loadVideos(); }, [phase, loadVideos]);

  const resetForm = useCallback(() => {
    setEditingId(null);
    setSource("youtube");
    setFields(emptyFields);
    setFile(null);
    setUploadProgress(0);
    if (fileInput.current) fileInput.current.value = "";
  }, []);

  const updateField = <K extends keyof ProjectFields>(key: K, value: ProjectFields[K]) => {
    setFields((current) => ({ ...current, [key]: value }));
  };

  const changePublished = (checked: boolean) => {
    setFields((current) => ({ ...current, published: checked, featured: checked ? current.featured : false }));
  };

  const changeSource = (next: "youtube" | "upload") => {
    setSource(next);
    setFile(null);
    setUploadProgress(0);
    if (fileInput.current) fileInput.current.value = "";
  };

  const submitAccess = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice("");
    setSuccess("");
    if (phase === "setup" && password !== confirmPassword) {
      setNotice("Those passwords do not match.");
      return;
    }
    if (password.length < 12) {
      setNotice("Use at least 12 characters for the admin password.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(phase === "setup" ? "/api/admin/setup" : "/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(phase === "setup" ? { setupToken, password } : { password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not sign in.");
      setPassword("");
      setConfirmPassword("");
      setSetupToken("");
      setPhase("dashboard");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (video: AdminVideo) => {
    setEditingId(video.id);
    setSource(video.source);
    setFields({
      title: video.title,
      category: video.category,
      description: video.description,
      duration: video.duration === "--:--" ? "" : video.duration,
      thumbnailUrl: video.thumbnailUrl || "",
      clientName: video.clientName || "",
      displayOrder: String(video.displayOrder ?? 0),
      featured: video.featured,
      published: video.published,
      youtubeUrl: video.youtubeVideoId ? `https://www.youtube.com/watch?v=${video.youtubeVideoId}` : "",
    });
    setFile(null);
    setUploadProgress(0);
    setNotice("");
    setSuccess("");
    formSection.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const validateForm = () => {
    if (!fields.title.trim()) return "Add a project title.";
    if (source === "youtube" && !parseYouTubeUrl(fields.youtubeUrl)) {
      return "Paste a valid YouTube watch, youtu.be, shorts, or embed link.";
    }
    if (!editingId && source === "upload" && !file) return "Choose a video file first.";
    if (fields.duration.trim() && !/^\d{1,4}:[0-5]\d$/.test(fields.duration.trim())) {
      return "Duration must use minutes:seconds, such as 03:24.";
    }
    const order = Number(fields.displayOrder || 0);
    if (!Number.isInteger(order) || order < 0 || order > 100000) {
      return "Display order must be a whole number from 0 to 100000.";
    }
    if (fields.thumbnailUrl.trim()) {
      try {
        const url = new URL(fields.thumbnailUrl.trim());
        if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("protocol");
      } catch {
        return "Thumbnail URL must start with https:// or http://.";
      }
    }
    return "";
  };

  const projectPayload = () => ({
    title: fields.title.trim(),
    category: fields.category.trim(),
    description: fields.description.trim(),
    duration: fields.duration.trim(),
    thumbnailUrl: fields.thumbnailUrl.trim(),
    clientName: fields.clientName.trim(),
    displayOrder: Number(fields.displayOrder || 0),
    featured: fields.featured,
    published: fields.published,
    ...(source === "youtube" ? { youtubeUrl: fields.youtubeUrl.trim() } : {}),
  });

  const uploadFile = (body: FormData) => new Promise<AdminVideo>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/admin/videos");
    request.upload.onprogress = (progress) => {
      if (progress.lengthComputable) setUploadProgress(Math.min(100, Math.round(progress.loaded * 100 / progress.total)));
    };
    request.onerror = () => reject(new Error("Upload interrupted. Check your connection and try again."));
    request.onload = () => {
      let data: { error?: string; video?: AdminVideo } = {};
      try { data = JSON.parse(request.responseText); } catch { /* handled below */ }
      if (request.status === 401) {
        setPhase("login");
        reject(new Error("Your session expired. Sign in again."));
      } else if (request.status < 200 || request.status >= 300 || !data.video) {
        reject(new Error(data.error || "The video could not be uploaded."));
      } else {
        resolve(data.video);
      }
    };
    request.send(body);
  });

  const sortVideos = (items: AdminVideo[]) => [...items].sort((left, right) =>
    left.displayOrder - right.displayOrder || (left.createdAt || "").localeCompare(right.createdAt || ""));

  const submitProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice("");
    setSuccess("");
    const validationError = validateForm();
    if (validationError) {
      setNotice(validationError);
      return;
    }

    setBusy(true);
    setUploadProgress(0);
    try {
      let video: AdminVideo;
      if (editingId) {
        const response = await fetch(`/api/admin/videos/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(projectPayload()),
        });
        const data = await response.json();
        if (response.status === 401) {
          setPhase("login");
          throw new Error("Your session expired. Sign in again.");
        }
        if (!response.ok || !data.video) throw new Error(data.error || "The project could not be updated.");
        video = data.video;
      } else if (source === "upload") {
        if (!file) throw new Error("Choose a video file first.");
        const body = new FormData();
        const payload = projectPayload();
        body.append("title", payload.title);
        body.append("category", payload.category);
        body.append("description", payload.description);
        body.append("duration", payload.duration);
        body.append("thumbnailUrl", payload.thumbnailUrl);
        body.append("clientName", payload.clientName);
        body.append("displayOrder", String(payload.displayOrder));
        body.append("featured", String(payload.featured));
        body.append("published", String(payload.published));
        body.append("video", file);
        video = await uploadFile(body);
      } else {
        const response = await fetch("/api/admin/videos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(projectPayload()),
        });
        const data = await response.json();
        if (response.status === 401) {
          setPhase("login");
          throw new Error("Your session expired. Sign in again.");
        }
        if (!response.ok || !data.video) throw new Error(data.error || "The project could not be saved.");
        video = data.video;
      }

      setVideos((current) => sortVideos(editingId
        ? current.map((item) => item.id === video.id ? video : item)
        : [video, ...current]));
      setSuccess(editingId ? "Project updated." : "Project added to your portfolio.");
      resetForm();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The project could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const togglePublished = async (video: AdminVideo) => {
    setActionId(video.id);
    setNotice("");
    setSuccess("");
    try {
      const response = await fetch(`/api/admin/videos/${video.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !video.published }),
      });
      const data = await response.json();
      if (response.status === 401) {
        setPhase("login");
        throw new Error("Your session expired. Sign in again.");
      }
      if (!response.ok || !data.video) throw new Error(data.error || "Could not change the publication status.");
      setVideos((current) => current.map((item) => item.id === video.id ? data.video : item));
      setSuccess(data.video.published ? "Project published." : "Project unpublished and hidden from the public portfolio.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not change the publication status.");
    } finally {
      setActionId("");
    }
  };

  const deleteVideo = async (video: AdminVideo) => {
    if (!window.confirm(`Delete “${video.title}” from the portfolio? This cannot be undone.`)) return;
    setActionId(video.id);
    setNotice("");
    setSuccess("");
    try {
      const response = await fetch(`/api/admin/videos/${video.id}`, { method: "DELETE" });
      const data = await response.json();
      if (response.status === 401) {
        setPhase("login");
        throw new Error("Your session expired. Sign in again.");
      }
      if (!response.ok) throw new Error(data.error || "Could not delete that project.");
      setVideos((current) => current.filter((item) => item.id !== video.id));
      if (editingId === video.id) resetForm();
      setSuccess("Project removed from the portfolio.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete that project.");
    } finally {
      setActionId("");
    }
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    setVideos([]);
    resetForm();
    setNotice("");
    setSuccess("");
    setPhase("login");
  };

  return (
    <main className="admin-page">
      <a className="admin-back" href="/">← Back to portfolio</a>
      <div className="admin-wrap">
        <header className="admin-header">
          <span className="admin-mark" aria-hidden="true">▶</span>
          <div><p>VIDEO EDITOR PORTFOLIO</p><h1>Admin <span>Studio</span></h1></div>
        </header>

        {phase === "loading" && <section className="admin-card admin-state"><p>Checking admin access…</p></section>}
        {phase === "error" && <section className="admin-card admin-state"><h2>Admin setup is not ready</h2><p>{notice}</p><a className="admin-button secondary" href="/">Return to portfolio</a></section>}

        {(phase === "setup" || phase === "login") && <section className="admin-card admin-access">
          <p className="admin-eyebrow">{phase === "setup" ? "FIRST TIME HERE?" : "OWNER ACCESS"}</p>
          <h2>{phase === "setup" ? "Create your admin password" : "Sign in to your studio"}</h2>
          <p className="admin-help">{phase === "setup" ? "Enter the private one-time setup key and choose a password. This setup can only be completed once." : "Only the portfolio owner can add or manage projects."}</p>
          <form onSubmit={submitAccess} className="admin-form">
            {phase === "setup" && <label>One-time setup key<input type="password" autoComplete="one-time-code" value={setupToken} onChange={(event) => setSetupToken(event.target.value)} required minLength={32}/></label>}
            <label>Admin password<input type="password" autoComplete={phase === "setup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} maxLength={128}/><small>Use at least 12 characters.</small></label>
            {phase === "setup" && <label>Confirm password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={12} maxLength={128}/></label>}
            {notice && <p className="admin-alert" role="alert">{notice}</p>}
            <button className="admin-button" disabled={busy}>{busy ? "Please wait…" : phase === "setup" ? "Create password" : "Sign in"}</button>
          </form>
        </section>}

        {phase === "dashboard" && <>
          <section className="admin-welcome">
            <div>
              <p className="admin-eyebrow">YOUR PORTFOLIO</p>
              <h2>Manage your projects</h2>
              <p>{videos.length} project{videos.length === 1 ? "" : "s"} · {publishedCount} published</p>
            </div>
            <div className="admin-welcome-actions">
              <a className="admin-button secondary" href="/" target="_blank" rel="noreferrer">View portfolio</a>
              <button className="admin-button secondary" onClick={logout}>Sign out</button>
            </div>
          </section>

          {!storageReady && <p className="admin-alert admin-storage-warning" role="status">YouTube projects work without extra storage. File uploads stay disabled until Neon Object Storage is connected.</p>}

          <div className="admin-columns">
            <section className="admin-card" ref={formSection}>
              <div className="admin-form-head">
                <div>
                  <p className="admin-eyebrow">{editingId ? "EDIT PROJECT" : "ADD A PROJECT"}</p>
                  <h2>{editingId ? "Update project" : "Add a video project"}</h2>
                </div>
                {editingId && <button type="button" className="admin-refresh" onClick={resetForm}>Cancel</button>}
              </div>

              {!editingId && storageReady && <div className="admin-source-toggle" role="group" aria-label="Video source">
                <button type="button" className={source === "youtube" ? "selected" : ""} onClick={() => changeSource("youtube")}>YouTube link</button>
                <button type="button" className={source === "upload" ? "selected" : ""} onClick={() => changeSource("upload")}>Upload a file</button>
              </div>}

              {editingId && source === "upload" && <p className="admin-form-note">This project uses an uploaded video file. You can edit its details and publication status, but not replace the file.</p>}

              <form onSubmit={submitProject} className="admin-form">
                <label>Project title<input value={fields.title} onChange={(event) => updateField("title", event.target.value)} maxLength={120} required placeholder="Epic Journey"/></label>

                {source === "youtube" ? <>
                  <label>YouTube video URL<input type="url" inputMode="url" value={fields.youtubeUrl} onChange={(event) => updateField("youtubeUrl", event.target.value)} required placeholder="https://www.youtube.com/watch?v=…"/><small>Watch, youtu.be, shorts, and embed links are supported.</small></label>
                  {thumbnailPreview && <div className="admin-preview">
                    <img src={thumbnailPreview} alt="Project thumbnail preview"/>
                    <span>{fields.thumbnailUrl.trim() ? "Custom thumbnail" : "YouTube thumbnail"}</span>
                  </div>}
                </> : <>
                  <label className="admin-file-label">Video file<input ref={fileInput} type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" onChange={(event) => setFile(event.target.files?.[0] || null)} required/><small>MP4, WebM, or MOV · up to 5 GB</small></label>
                  {file && <p className="admin-form-note">{file.name} · {formatSize(file.size)}</p>}
                </>}

                <div className="admin-row">
                  <label>Category<input list="admin-category-options" value={fields.category} onChange={(event) => updateField("category", event.target.value)} maxLength={60} required/><datalist id="admin-category-options">{categoryOptions.map((category) => <option key={category} value={category}/>)}</datalist></label>
                  <label>Client <span>(optional)</span><input value={fields.clientName} onChange={(event) => updateField("clientName", event.target.value)} maxLength={160} placeholder="Client or brand"/></label>
                </div>

                <div className="admin-row">
                  <label>Duration <span>(optional)</span><input value={fields.duration} onChange={(event) => updateField("duration", event.target.value)} placeholder="03:24" inputMode="numeric"/><small>Minutes:seconds</small></label>
                  <label>Display order<input type="number" min={0} max={100000} step={1} value={fields.displayOrder} onChange={(event) => updateField("displayOrder", event.target.value)}/><small>Lower numbers appear first.</small></label>
                </div>

                <label>Description<textarea value={fields.description} onChange={(event) => updateField("description", event.target.value)} rows={3} maxLength={1000} placeholder="A short description of this edit"/></label>
                <label>Thumbnail URL <span>(optional)</span><input type="url" value={fields.thumbnailUrl} onChange={(event) => updateField("thumbnailUrl", event.target.value)} placeholder="https://…"/>{source === "youtube" && <small>Leave blank to use the YouTube thumbnail.</small>}</label>

                <label className="admin-check"><input type="checkbox" checked={fields.published} onChange={(event) => changePublished(event.target.checked)}/> Published on the public portfolio</label>
                <label className="admin-check"><input type="checkbox" checked={fields.featured} onChange={(event) => updateField("featured", event.target.checked)} disabled={!fields.published}/> Feature on the homepage</label>

                {busy && source === "upload" && !editingId && <div className="admin-progress" aria-live="polite"><div><span>Uploading video…</span><b>{uploadProgress}%</b></div><progress max="100" value={uploadProgress}/></div>}
                {success && <p className="admin-success" role="status">{success}</p>}
                {notice && <p className="admin-alert" role="alert">{notice}</p>}
                <button className="admin-button" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : source === "upload" ? "Upload project" : "Add project"}</button>
              </form>
            </section>

            <section className="admin-card admin-library">
              <div className="admin-library-head">
                <div><p className="admin-eyebrow">PROJECT LIBRARY</p><h2>Your projects <span>{videos.length}</span></h2></div>
                <button className="admin-refresh" onClick={() => void loadVideos()} disabled={loadingVideos}>{loadingVideos ? "Loading…" : "Refresh"}</button>
              </div>
              {loadingVideos && !videos.length ? <p className="admin-help">Loading your projects…</p> : videos.length === 0 ? <div className="admin-empty"><span>▣</span><strong>No projects yet</strong><p>Paste a YouTube link to add your first project.</p></div> : <div className="admin-video-list">{videos.map((video) => <article className="admin-video" key={video.id}>
                <div className="admin-thumb" style={{ backgroundImage: video.thumbnailUrl ? `url("${video.thumbnailUrl}")` : undefined }}><span>{video.duration}</span></div>
                <div className="admin-video-copy">
                  <strong>{video.title}</strong>
                  <span>{video.category}{video.clientName ? ` · ${video.clientName}` : ""}{video.featured ? " · Featured" : ""}</span>
                  <small><b className={`admin-status ${video.published ? "published" : "draft"}`}>{video.published ? "Published" : "Draft"}</b> · Order {video.displayOrder} · {video.source === "youtube" ? "YouTube" : formatSize(video.fileSizeBytes)}</small>
                </div>
                <div className="admin-video-actions">
                  <button className="admin-action" onClick={() => startEdit(video)} disabled={actionId === video.id}>Edit</button>
                  <button className={`admin-action ${video.published ? "" : "publish"}`} onClick={() => void togglePublished(video)} disabled={actionId === video.id}>{video.published ? "Unpublish" : "Publish"}</button>
                  <button className="admin-action danger" onClick={() => void deleteVideo(video)} disabled={actionId === video.id} aria-label={`Delete ${video.title}`}>Delete</button>
                </div>
              </article>)}</div>}
            </section>
          </div>
        </>}
        <footer className="admin-footer">Private admin area · Beshooy Zayer</footer>
      </div>
    </main>
  );
}
