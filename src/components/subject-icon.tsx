import { Baby, BookOpen, Calculator, Compass, FlaskConical, Globe, Hammer, HandHeart, Heart, Languages, Monitor, Music, Palette } from 'lucide-react';

/** One icon per subject. Its colours come from `data-subject` in globals.css. */
const subjectIcons: Record<string, typeof BookOpen> = {
    math: Calculator, english: Languages, science: FlaskConical, thai: BookOpen, coding: Monitor, early: Baby, art: Palette,
    social: Globe, health: Heart, career: Hammer, special: HandHeart, music: Music, guidance: Compass,
};
export function SubjectIcon({ id }: { id: string }) {
    const Icon = subjectIcons[id] ?? BookOpen;
    return <Icon size={20} aria-hidden="true"/>;
}
