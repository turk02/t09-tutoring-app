/** Original everyday-life drawings. Decorative: the surrounding words carry all meaning. */
export function EverydayIllustration({ scene = "door" }: { scene?: "door" | "table" | "phone" }) {
  return <svg className={`everyday-illustration illustration-${scene}`} viewBox="0 0 420 280" fill="none" aria-hidden="true">
    <ellipse cx="210" cy="249" rx="174" ry="13" fill="var(--light-gray)" />
    {scene === "door" ? <>
      <path d="M78 245V29h180v216" fill="var(--blue-wash)" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="M96 242V48h145v194" stroke="var(--steel-blue)" strokeWidth="2" />
      <circle cx="220" cy="145" r="5" fill="var(--steel-blue)" />
      <path d="M265 230h92v13h-92z" fill="var(--steel-blue)" />
      <path d="M280 229V95h60v134M277 115h65M277 167h65" stroke="var(--slate-navy)" strokeWidth="3" />
      <path d="M278 95q34 13 62 0" stroke="var(--slate-navy)" strokeWidth="3" />
      <path d="M121 238q-10-17-9-65c0-29 14-46 42-46s42 17 42 46v65z" fill="var(--steel-blue)" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="M138 130v-10q16-15 32 0v10M123 167q31 14 62 0M133 198q21-9 42 0v30h-42z" stroke="var(--night-ink)" strokeWidth="2" />
      <path d="M195 160q20-6 17 43l-10 31M111 162q-15 2-12 57" stroke="var(--slate-navy)" strokeWidth="4" strokeLinecap="round" />
      <path d="m294 144 10 11 22-28" stroke="var(--steel-blue)" strokeWidth="2" />
    </> : scene === "table" ? <>
      <path d="M93 173v75M332 173v75" stroke="var(--slate-navy)" strokeWidth="10" />
      <path d="m65 159 36-33h215l43 33v16H65z" fill="var(--steel-blue)" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="M67 159h291M114 135l192 27" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="M103 209H51V93h52M52 115h50M53 209v39M99 211v36M317 210h53V93h-54M318 115h52M323 210v38M367 210v38" stroke="var(--slate-navy)" strokeWidth="4" />
      <path d="M163 136v-28h28v28q-14 10-28 0ZM192 113h8q12 12-7 16" fill="var(--white)" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="m233 129 37-2 12 18-37 2z" fill="var(--night-ink)" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="m239 132 27-1 7 10-27 2z" fill="var(--blue-wash)" />
      <path d="M220 128V83M221 107q-25-5-26-24 22 0 26 24M220 97q24-8 25-29-24 4-25 29" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="m208 115 4 25h19l4-25z" fill="var(--steel-blue)" stroke="var(--slate-navy)" strokeWidth="2" />
    </> : <>
      <path d="M66 183h293v15H66zM89 198v50M337 198v50" fill="var(--steel-blue)" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="m154 161 70-84q4-5 10-2l56 38q5 4 1 9l-70 84q-4 5-10 1l-56-37q-5-4-1-9z" fill="var(--night-ink)" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="m163 160 64-77 52 35-64 77z" fill="var(--blue-wash)" />
      <path d="m197 140 27-33 28 19-27 33z" fill="var(--steel-blue)" />
      <path d="M95 168v-42h30v42q-15 10-30 0ZM126 131h6q12 12-6 20" fill="var(--white)" stroke="var(--slate-navy)" strokeWidth="2" />
      <path d="M102 114q-9-12 0-23M116 112q-8-10 0-19" stroke="var(--steel-blue)" strokeWidth="2" strokeLinecap="round" />
      <path d="m286 176 30-38 24 16-25 25" stroke="var(--slate-navy)" strokeWidth="4" strokeLinecap="round" />
    </>}
  </svg>;
}
