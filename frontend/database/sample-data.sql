INSERT INTO DEPARTMENTS (name) VALUES ('Computer Science');
INSERT INTO DEPARTMENTS (name) VALUES ('Information Technology');

INSERT INTO CLASSES (name, code, department_id, semester, academic_year, batch)
VALUES ('CSE-A', 'CSE-A', 1, 5, '2026-27', '2024-28');
INSERT INTO CLASSES (name, code, department_id, semester, academic_year, batch)
VALUES ('IT-B', 'IT-B', 2, 3, '2026-27', '2025-29');

INSERT INTO SUBJECTS (name, code, class_id, credits, semester, academic_year)
VALUES ('Data Structures', 'CS101', 1, 4, 5, '2026-27');
INSERT INTO SUBJECTS (name, code, class_id, credits, semester, academic_year)
VALUES ('Database Systems', 'CS102', 1, 4, 5, '2026-27');
INSERT INTO SUBJECTS (name, code, class_id, credits, semester, academic_year)
VALUES ('Networking', 'IT101', 2, 3, 3, '2026-27');
