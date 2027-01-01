export const applicationLabels: Record<string, string> = { SUBMITTED: 'ส่งใบสมัครแล้ว', UNDER_REVIEW: 'กำลังพิจารณา', SHORTLISTED: 'ผ่านการคัดกรอง', INTERVIEW_SCHEDULED: 'นัดสัมภาษณ์', INTERVIEW_COMPLETED: 'สัมภาษณ์แล้ว', OFFERED: 'ได้รับข้อเสนอ', HIRED: 'ได้รับการจ้างงาน', REJECTED: 'ไม่ผ่านการคัดเลือก', WITHDRAWN: 'ถอนใบสมัคร', OFFER_DECLINED: 'ปฏิเสธข้อเสนอ' };
/** What a school does to bring an application to each status, for the button that does it. */
export const applicationActions: Record<string, string> = { UNDER_REVIEW: 'เริ่มพิจารณา', SHORTLISTED: 'ให้ผ่านการคัดกรอง', OFFERED: 'เสนอการจ้าง', HIRED: 'ยืนยันการจ้าง', REJECTED: 'ไม่ผ่านการคัดเลือก' };
export const jobLabels: Record<string, string> = { DRAFT: 'ฉบับร่าง', PUBLISHED: 'เปิดรับสมัคร', PAUSED: 'พักประกาศ', CLOSED: 'ปิดรับสมัคร', EXPIRED: 'หมดเขต', ARCHIVED: 'เก็บถาวร' };
/** In place of its status, for a post that an administrator took off the site. */
export const heldLabel = 'ทีมงานพักไว้';
export const verificationLabels: Record<string, string> = { DRAFT: 'ยังไม่ส่งตรวจสอบ', PENDING: 'รอตรวจสอบ', VERIFIED: 'ยืนยันแล้ว', NEEDS_INFO: 'ขอข้อมูลเพิ่มเติม', OUTDATED: 'ยกเลิกเพราะข้อมูลโรงเรียนเปลี่ยน' };
export const interviewLabels: Record<string, string> = { SCHEDULED: 'รอตอบรับ', ACCEPTED: 'ตอบรับแล้ว', DECLINED: 'ปฏิเสธนัด', RESCHEDULE_REQUESTED: 'ขอเลื่อนนัด', COMPLETED: 'เสร็จสิ้น', CANCELLED: 'ยกเลิก' };
export const schoolTypes = ['โรงเรียนเอกชน', 'โรงเรียนรัฐบาล', 'โรงเรียนนานาชาติ', 'โรงเรียนสองภาษา', 'โรงเรียนสาธิต', 'โรงเรียนอาชีวศึกษา', 'อื่น ๆ'];
export const levels = ['ปฐมวัย', 'ประถมศึกษา', 'มัธยมศึกษาตอนต้น', 'มัธยมศึกษาตอนปลาย', 'อาชีวศึกษา'];
export const jobTypes = ['งานประจำ', 'สัญญาจ้าง', 'พาร์ทไทม์', 'ฝึกงาน'];
export const provinces = ['กรุงเทพมหานคร', 'กระบี่', 'กาญจนบุรี', 'กาฬสินธุ์', 'กำแพงเพชร', 'ขอนแก่น', 'จันทบุรี', 'ฉะเชิงเทรา', 'ชลบุรี', 'ชัยนาท', 'ชัยภูมิ', 'ชุมพร', 'เชียงราย', 'เชียงใหม่', 'ตรัง', 'ตราด', 'ตาก', 'นครนายก', 'นครปฐม', 'นครพนม', 'นครราชสีมา', 'นครศรีธรรมราช', 'นครสวรรค์', 'นนทบุรี', 'นราธิวาส', 'น่าน', 'บึงกาฬ', 'บุรีรัมย์', 'ปทุมธานี', 'ประจวบคีรีขันธ์', 'ปราจีนบุรี', 'ปัตตานี', 'พระนครศรีอยุธยา', 'พะเยา', 'พังงา', 'พัทลุง', 'พิจิตร', 'พิษณุโลก', 'เพชรบุรี', 'เพชรบูรณ์', 'แพร่', 'ภูเก็ต', 'มหาสารคาม', 'มุกดาหาร', 'แม่ฮ่องสอน', 'ยโสธร', 'ยะลา', 'ร้อยเอ็ด', 'ระนอง', 'ระยอง', 'ราชบุรี', 'ลพบุรี', 'ลำปาง', 'ลำพูน', 'เลย', 'ศรีสะเกษ', 'สกลนคร', 'สงขลา', 'สตูล', 'สมุทรปราการ', 'สมุทรสงคราม', 'สมุทรสาคร', 'สระแก้ว', 'สระบุรี', 'สิงห์บุรี', 'สุโขทัย', 'สุพรรณบุรี', 'สุราษฎร์ธานี', 'สุรินทร์', 'หนองคาย', 'หนองบัวลำภู', 'อ่างทอง', 'อำนาจเจริญ', 'อุดรธานี', 'อุตรดิตถ์', 'อุทัยธานี', 'อุบลราชธานี'];
/** Names people type for a province other than its official one. */
export const provinceAliases: Readonly<Record<string, readonly string[]>> = { 'กรุงเทพมหานคร': ['กทม', 'กรุงเทพ'], 'นครราชสีมา': ['โคราช'] };
/** Names for the same thing in a job search: typing any of them finds jobs written with another. In lower case. */
export const searchSynonyms: readonly (readonly string[])[] = [
    ['กทม', 'กรุงเทพ'], ['โคราช', 'นครราชสีมา'],
    ['อนุบาล', 'ปฐมวัย'], ['ม.ต้น', 'มัธยมศึกษาตอนต้น'], ['ม.ปลาย', 'มัธยมศึกษาตอนปลาย'],
    ['พละ', 'พลศึกษา'], ['วิทย์', 'วิทยาศาสตร์', 'science'], ['คณิต', 'คณิตศาสตร์', 'math'], ['อังกฤษ', 'english'],
];
/** Quick searches offered beside the job search box (homepage hero and /jobs). */
export const text = { brand: 'TeachMatch', tagline: 'เชื่อมครูที่ใช่ กับโรงเรียนที่เหมาะ', jobs: 'ค้นหางาน', schools: 'ค้นหาโรงเรียน', login: 'เข้าสู่ระบบ', register: 'สร้างบัญชี', forSchools: 'สำหรับโรงเรียน' };
