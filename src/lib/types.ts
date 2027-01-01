export type Role = 'TEACHER' | 'SCHOOL' | 'ADMIN';
export interface User {
    id: string;
    name: string;
    email: string;
    role: Role;
    active: number;
    created_at: string;
}
export interface Subject {
    id: string;
    name: string;
    category: string;
}
export interface School {
    id: string;
    name: string;
    slug: string;
    province: string;
    district: string;
    school_type: string;
    about: string;
    benefits: string;
    website: string;
    verification: 'DRAFT' | 'PENDING' | 'VERIFIED' | 'NEEDS_INFO';
    active: number;
    initials: string;
    color: string;
    created_at: string;
    verification_note: string;
    /** Why an administrator suspended it, while it is. */
    suspended_for: string;
}
export interface FormField {
    id: string;
    label: string;
    type: 'text' | 'textarea' | 'yesno' | 'select';
    required: boolean;
    options?: string[];
}
export interface Job {
    id: string;
    school_id: string;
    title: string;
    subject_id: string;
    level: string;
    description: string;
    requirements: string;
    min_degree: string;
    min_years: number;
    requires_license: number;
    salary_min: number | null;
    salary_max: number | null;
    job_type: string;
    vacancies: number;
    skills: string;
    status: string;
    published_at: string | null;
    opens_at: string;
    closes_at: string;
    form_version_id: string | null;
    created_at: string;
    updated_at: string;
    /** Why an administrator took this post off the site; empty when none did. */
    admin_hold: string;
    /** What the school answered to that, until an administrator has decided. */
    hold_appeal: string;
}
export interface JobView extends Job {
    school_name: string;
    province: string;
    district: string;
    school_type: string;
    verification: string;
    school_active: number;
    initials: string;
    color: string;
    subject_name: string;
}
export interface Profile {
    user_id: string;
    phone: string;
    headline: string;
    summary: string;
    province: string;
    subject_id: string;
    level: string;
    years: number;
    license: string;
    license_expires: string | null;
    university: string;
    degree: string;
    major: string;
    experience: string;
    skills: string;
    preferred_provinces: string;
    expected_salary: number | null;
    portfolio_url: string;
    discoverable: number;
    open_to_work: number;
    resume_id: string | null;
    updated_at: string;
}
export type ApplicationStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'SHORTLISTED' | 'INTERVIEW_SCHEDULED' | 'INTERVIEW_COMPLETED' | 'OFFERED' | 'HIRED' | 'REJECTED' | 'WITHDRAWN' | 'OFFER_DECLINED';
export interface Application {
    id: string;
    job_id: string;
    teacher_id: string;
    school_id: string;
    status: ApplicationStatus;
    snapshot: string;
    answers: string;
    form_version_id: string | null;
    created_at: string;
    updated_at: string;
}
export interface ApplicationView extends Application {
    job_title: string;
    school_name: string;
    teacher_name: string;
    teacher_email: string;
    teacher_active: number;
    province: string;
    subject_id: string;
}
/** Someone recorded as hired, as far as an administrator may read it. */
export interface Hire {
    id: string;
    teacher_name: string;
    job_title: string;
    school_name: string;
    hired_at: string;
    /** 1 when the teacher said yes on the site, 0 when the school recorded it. */
    accepted: number;
}
export interface Timeline {
    id: string;
    application_id: string;
    status: string;
    message: string;
    created_at: string;
}
export interface Interview {
    id: string;
    application_id: string;
    starts_at: string;
    mode: string;
    location: string;
    details: string;
    status: string;
    created_at: string;
}
export interface Notification {
    id: string;
    user_id: string;
    title: string;
    body: string;
    href: string;
    is_read: number;
    created_at: string;
}
export interface Membership {
    school_id: string;
    user_id: string;
    role: 'OWNER' | 'ADMINISTRATOR' | 'RECRUITER';
}
export interface Document {
    id: string;
    owner_id: string;
    name: string;
    storage_key: string;
    mime: string;
    size: number;
    created_at: string;
}
export function json<T>(value: unknown, fallback: T): T {
    if (typeof value !== 'string')
        return (value ?? fallback) as T;
    try {
        return JSON.parse(value) as T;
    }
    catch {
        return fallback;
    }
}
