import path from 'node:path';
import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises';
import { query, id, now, transaction } from '../lib/db.ts';
import { assert } from '../lib/errors.ts';
import type { User, Profile } from '../lib/types.ts';
import { json } from '../lib/types.ts';
import { MAX_PDF_BYTES, PDF_SIZE_ERROR } from '../lib/document-limits.ts';
import { getDocument, getSchoolMembership, getSchool } from '../repositories/index.ts';
import { audit } from './organizations.ts';
const directory = () => path.resolve(process.env.PRIVATE_DOCUMENT_DIR || '.data/private-documents');
export async function uploadDocument(user: User, file: File) {
    assert(file.size > 0 && file.size <= MAX_PDF_BYTES, PDF_SIZE_ERROR);
    assert(file.type === 'application/pdf' && file.name.toLowerCase().endsWith('.pdf'), 'รองรับ PDF เท่านั้น');
    const bytes = Buffer.from(await file.arrayBuffer());
    assert(bytes.subarray(0, 5).toString() === '%PDF-', 'เนื้อหาไฟล์ไม่ใช่ PDF');
    const documentId = id();
    const storageKey = id();
    const storeInDatabase = process.env.VERCEL === '1';
    const filename = file.name.replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 150) || 'document.pdf';
    if (!storeInDatabase) {
        await mkdir(directory(), { recursive: true, mode: 0o700 });
        await writeFile(path.join(directory(), storageKey), bytes, { mode: 0o600, flag: 'wx' });
    }
    try {
        await transaction(async () => {
            await query('INSERT INTO documents(id,owner_id,name,storage_key,mime,size,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)', [documentId, user.id, filename, storageKey, 'application/pdf', bytes.length, now()]);
            if (storeInDatabase)
                await query('INSERT INTO document_contents(document_id,bytes) VALUES($1,$2)', [documentId, bytes]);
            await audit(user.id, 'DOCUMENT_UPLOADED', documentId);
        });
    }
    catch (error) {
        if (!storeInDatabase)
            await unlink(path.join(directory(), storageKey));
        throw error;
    }
    return { id: documentId, name: filename };
}
export async function downloadDocument(user: User, documentId: string) {
    const document = await getDocument(documentId);
    assert(document, 'ไม่พบเอกสาร', 404);
    let allowed = document.owner_id === user.id;
    if (!allowed && user.role === 'ADMIN')
        allowed = (await query('SELECT id FROM school_verifications WHERE evidence_id=$1', [documentId])).length > 0;
    if (!allowed && user.role === 'SCHOOL') {
        const member = await getSchoolMembership(user.id);
        if (member) {
            const school = await getSchool(member.school_id);
            if (school?.active) {
                const apps = await query<{
                    snapshot: string;
                }>('SELECT snapshot FROM applications WHERE school_id=$1', [member.school_id]);
                allowed = apps.some(a => json<{
                    profile?: Profile;
                }>(a.snapshot, {}).profile?.resume_id === documentId);
            }
        }
    }
    assert(allowed, 'ไม่พบเอกสาร', 404);
    assert(/^[a-f0-9-]+$/.test(document.storage_key), 'ไม่พบเอกสาร', 404);
    const [stored] = await query<{ bytes: Uint8Array }>('SELECT bytes FROM document_contents WHERE document_id=$1', [documentId]);
    const bytes = stored ? Buffer.from(stored.bytes) : await readFile(path.join(directory(), document.storage_key));
    await audit(user.id, 'DOCUMENT_DOWNLOADED', documentId);
    return { document, bytes };
}
