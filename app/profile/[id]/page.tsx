"use client";

import { AiTag } from "@/components/AiTag";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { Persona } from "@/personas/persona";
import { loadPersona } from "@/personas/lazy";
import { useToast } from "@/state/useToast";
import { MemoryList } from "@/components/profile/MemoryList";
import { useAlly } from "@/state/useAlly";
import { useSheet } from "@/state/useSheet";
import { useManifest } from "@/state/useManifest";
import { useCompanionPrefs } from "@/state/useCompanionPrefs";
import { ManifestGate } from "@/components/ManifestGate";
import { byId } from "@/lib/selectors";
import { COPY, fill } from "@/lib/copy";
import { formatTogetherSince, now } from "@/lib/clock";
import { firstNameFromFull } from "@/lib/engine";
import styles from "./page.module.css";

export default function ProfilePage() {
  return (
    <ManifestGate>
      <ProfileContent />
    </ManifestGate>
  );
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

function ProfileContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { state } = useAlly();
  const { setNotify, setSound } = useCompanionPrefs();
  const { openSheet } = useSheet();
  const { templates } = useManifest();
  const reduced = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const showToast = useToast();

  const companion = byId(state, id);
  const template = companion ? templates.find((t) => t.id === companion.templateId) : undefined;
  // The stage names live in the persona file; a live companion's is loaded on demand.
  const live = companion?.live === true;
  const templateIdForPersona = live && companion ? companion.templateId : null;
  const [persona, setPersona] = useState<Persona | null>(null);
  useEffect(() => {
    if (!templateIdForPersona) return;
    let alive = true;
    loadPersona(templateIdForPersona).then((p) => alive && setPersona(p)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [templateIdForPersona]);

  if (!companion || !template) {
    return <div style={{ padding: 24, color: "var(--mut)" }}>Not found.</div>;
  }

  const firstName = firstNameFromFull(template.name);
  // The stage is shown by name only, never a number. The level is already held to what the plan allows.
  const stageName = persona ? persona.levels[Math.min(persona.levels.length, Math.max(1, companion.trustLevel ?? 1)) - 1]?.name : undefined;

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().then(() => setPlaying(true), () => {});
    } else {
      v.pause();
      setPlaying(false);
    }
  }

  return (
    <div className={styles.page} style={{ ["--k" as string]: template.palette }}>
      <div className={styles.header}>
        <video
          ref={videoRef}
          className={styles.headerVideo}
          src={"/" + template.video}
          poster={"/" + template.reveal}
          muted
          loop
          autoPlay={!reduced}
          playsInline
          preload="metadata"
        />
        <AiTag style={{ top: "calc(64px + var(--safe-t))" }} />
        {reduced && (
          <button
            type="button"
            className={styles.playToggle}
            aria-label={playing ? `Pause ${firstName}` : `Play ${firstName}`}
            onClick={togglePlay}
          />
        )}
        <div className={styles.headerScrim} />
        <button
          type="button"
          className="icon-btn back"
          aria-label="Back"
          onClick={() => router.push(`/chat/${companion.id}`)}
        >
          <svg viewBox="0 0 24 24">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <div className={styles.headerContent}>
          <p className={styles.name}>{firstName}</p>
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.bio} data-testid="profile-bio">
          <p className={styles.bioMeta}>
            {template.city} · {template.occupation}
          </p>
          <p className={styles.bioRead}>{template.read}</p>
        </div>

        {live && stageName && (
          <div className={styles.row} data-testid="profile-stage">
            <span className={styles.rowLabel}>{COPY.profile.stage}</span>
            <span className={styles.rowValue}>{stageName}</span>
          </div>
        )}

        {live && <MemoryList companionId={companion.id} personaName={firstName} onError={showToast} />}

        <div className={styles.row}>
          <span className={styles.rowLabel}>{COPY.profile.togetherSince}</span>
          <span className={styles.rowValue}>{formatTogetherSince(companion.createdAt, now())}</span>
        </div>

        <div className={styles.row}>
          <span className={styles.rowLabel}>{COPY.profile.notifications}</span>
          <button
            type="button"
            className={`${styles.toggle} ${companion.notify ? styles.on : ""}`}
            role="switch"
            aria-checked={companion.notify}
            aria-label={COPY.profile.notifications}
            onClick={() => setNotify(companion.id, !companion.notify)}
          >
            <span className={styles.toggleKnob} />
          </button>
        </div>

        <div className={styles.row}>
          <span className={styles.rowLabel}>{COPY.profile.messageSound}</span>
          <button
            type="button"
            className={`${styles.toggle} ${companion.sound ? styles.on : ""}`}
            role="switch"
            aria-checked={companion.sound}
            aria-label={COPY.profile.messageSound}
            onClick={() => setSound(companion.id, !companion.sound)}
          >
            <span className={styles.toggleKnob} />
          </button>
        </div>

        <button
          type="button"
          className={styles.link}
          onClick={() => openSheet("part", { companionId: companion.id })}
        >
          {fill(COPY.profile.part, { persona: firstName })}
        </button>
      </div>
    </div>
  );
}
