import styles from "./AiTag.module.css";

/**
 * The visible "AI-generated" label on every companion portrait and video (India IT Amendment Rules 2026,
 * Rule 3(3): prominent labels on synthetic visual content; EU AI Act Art. 50). Sits in the corner of a
 * positioned media box; `style` moves it where a control already occupies the default corner.
 */
export function AiTag({ style }: { style?: React.CSSProperties }) {
  return (
    <span className={styles.tag} style={style}>
      AI-generated
    </span>
  );
}
