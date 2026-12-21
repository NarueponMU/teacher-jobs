CREATE TABLE document_contents (
    document_id TEXT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
    bytes BYTEA NOT NULL
);

INSERT INTO subjects (id, name, category) VALUES
    ('thai', 'ภาษาไทย', 'กลุ่มสาระหลัก'),
    ('math', 'คณิตศาสตร์', 'กลุ่มสาระหลัก'),
    ('science', 'วิทยาศาสตร์และเทคโนโลยี', 'กลุ่มสาระหลัก'),
    ('social', 'สังคมศึกษา ศาสนา และวัฒนธรรม', 'กลุ่มสาระหลัก'),
    ('health', 'สุขศึกษาและพลศึกษา', 'กลุ่มสาระหลัก'),
    ('art', 'ศิลปะ', 'กลุ่มสาระหลัก'),
    ('career', 'การงานอาชีพ', 'กลุ่มสาระหลัก'),
    ('english', 'ภาษาต่างประเทศ', 'กลุ่มสาระหลัก'),
    ('early', 'ปฐมวัย', 'เพิ่มเติม'),
    ('coding', 'Coding / Robotics', 'เพิ่มเติม'),
    ('special', 'การศึกษาพิเศษ', 'เพิ่มเติม'),
    ('music', 'ดนตรี', 'เพิ่มเติม'),
    ('guidance', 'แนะแนว', 'เพิ่มเติม')
ON CONFLICT DO NOTHING;
