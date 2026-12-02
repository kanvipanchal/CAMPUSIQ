-- Sample Departments
INSERT INTO DEPARTMENTS (name) VALUES ('Computer Science');
INSERT INTO DEPARTMENTS (name) VALUES ('Information Technology');

-- Sample Classes
INSERT INTO CLASSES (name, department_id) VALUES ('CSE-A', 1);
INSERT INTO CLASSES (name, department_id) VALUES ('IT-B', 2);

-- Sample Subjects
INSERT INTO SUBJECTS (name, code, class_id) VALUES ('Data Structures', 'CS101', 1);
INSERT INTO SUBJECTS (name, code, class_id) VALUES ('Database Systems', 'CS102', 1);
INSERT INTO SUBJECTS (name, code, class_id) VALUES ('Networking', 'IT101', 2);

-- Sample Admin User
INSERT INTO USERS (username, password_hash, role) VALUES ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ADMIN');

-- Sample Faculty
INSERT INTO USERS (username, password_hash, role) VALUES ('faculty1', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'FACULTY');
INSERT INTO FACULTY (faculty_id, first_name, last_name, email, designation) VALUES (1, 'John', 'Doe', 'john.doe@campusiq.edu', 'Professor');

-- Sample Students
INSERT INTO USERS (username, password_hash, role) VALUES ('student1', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'STUDENT');
INSERT INTO STUDENTS (student_id, roll_number, first_name, last_name, email, class_id, department_id, enrollment_year) VALUES (1, 'CSE2021001', 'Alice', 'Smith', 'alice.smith@campusiq.edu', 1, 1, 2021);

-- Faculty Class Subject Mapping
INSERT INTO FACULTY_CLASS_SUBJECT (faculty_id, class_id, subject_id) VALUES (1, 1, 1);
INSERT INTO FACULTY_CLASS_SUBJECT (faculty_id, class_id, subject_id) VALUES (1, 1, 2);

-- Sample Attendance
INSERT INTO ATTENDANCE (student_id, subject_id, faculty_id, attendance_date, status) VALUES (1, 1, 1, TO_DATE('2023-10-01', 'YYYY-MM-DD'), 'PRESENT');

-- Sample Marks
INSERT INTO MARKS (student_id, subject_id, examination_type, obtained_marks, maximum_marks, published) VALUES (1, 1, 'Midterm', 85, 100, TRUE);
