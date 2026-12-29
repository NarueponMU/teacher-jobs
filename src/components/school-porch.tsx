/** The gable of a school as a building: its emblem, and its flag up while it is hiring. The roof around it gives `--roof` and `--eave`. */
export function Porch({ letters, hiring }: { letters: string; hiring: boolean }) {
    return <svg className="house-porch" viewBox="0 0 88 78" aria-hidden="true">
        {hiring && <g className="flag"><path d="M44 0v22" stroke="#7d6a45" strokeWidth="2.5" strokeLinecap="round"/><path d="M45 1C52-2 58 4 66 1V13C58 16 52 10 45 13Z" fill="#f4b942"/></g>}
        <path d="M14 44L44 24L74 44V79H14Z" fill="#fff"/>
        <path d="M14 52L44 31L74 52V57L44 36L14 57Z" fill="#103c30" opacity=".1"/>
        <path d="M44 16L88 47V54L44 24L0 54V47Z" fill="var(--eave)"/>
        <path d="M44 13L88 44V49L44 19.5L0 49V44Z" fill="var(--roof)"/>
        <circle cx="44" cy="53" r="18.5" fill="#fffaf0" stroke="var(--roof)" strokeWidth="3"/>
        {/* The browser may know other Thai words than the server, and make other letters of a name. */}
        <text x="44" y="58" suppressHydrationWarning>{letters}</text>
    </svg>;
}
