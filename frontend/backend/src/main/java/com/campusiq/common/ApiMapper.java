package com.campusiq.common;

import com.campusiq.attendance.Attendance;
import com.campusiq.classes.ClassEntity;
import com.campusiq.course.Course;
import com.campusiq.faculty.Faculty;
import com.campusiq.exam.Exam;
import com.campusiq.marks.Marks;
import com.campusiq.student.Student;
import com.campusiq.subject.Subject;
import com.campusiq.user.User;

import java.util.LinkedHashMap;
import java.util.Map;

public final class ApiMapper {
    private ApiMapper() {}

    private static Map<String, Object> map(Object... values) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (int i = 0; i < values.length; i += 2) result.put((String) values[i], values[i + 1]);
        return result;
    }

    public static Map<String, Object> user(User user) {
        Map<String, Object> result = map("id", String.valueOf(user.getId()), "email", user.getUsername(),
                "role", user.getRole().name(), "isActive", user.getActive(),
                "createdAt", user.getCreatedAt(), "updatedAt", user.getUpdatedAt());
        return result;
    }

    public static Map<String, Object> student(Student s) {
        if (s == null) return null;
        return map("id", String.valueOf(s.getId()), "email", s.getEmail(), "firstName", s.getFirstName(),
                "lastName", s.getLastName(), "phone", s.getPhone(), "role", "STUDENT", "isActive",
                s.getUser() == null ? true : s.getUser().getActive(), "studentId",
                s.getStudentCode() == null ? String.valueOf(s.getId()) : s.getStudentCode(),
                "rollNumber", s.getRollNumber(), "classId",
                s.getClassEntity() == null ? null : String.valueOf(s.getClassEntity().getId()),
                "class", classEntity(s.getClassEntity()), "department",
                s.getDepartment() == null ? null : s.getDepartment().getName(), "semester", s.getSemester(),
                "academicYear", s.getAcademicYear(), "batch", s.getBatch(), "parentName", s.getParentName(),
                "parentPhone", s.getParentPhone(), "parentEmail", s.getParentEmail(), "dateOfBirth", s.getDateOfBirth(),
                "gender", s.getGender(), "address", s.getAddress(), "bloodGroup", s.getBloodGroup(),
                "emergencyContact", s.getEmergencyContact(), "emergencyPhone", s.getEmergencyPhone(),
                "createdAt", s.getCreatedAt(), "updatedAt", s.getUpdatedAt());
    }

    public static Map<String, Object> faculty(Faculty f) {
        if (f == null) return null;
        return map("id", String.valueOf(f.getId()), "email", f.getEmail(), "firstName", f.getFirstName(),
                "lastName", f.getLastName(), "phone", f.getPhone(), "role", "FACULTY", "isActive",
                f.getUser() == null ? true : f.getUser().getActive(), "employeeId",
                f.getEmployeeId() == null ? String.valueOf(f.getId()) : f.getEmployeeId(),
                "department", f.getDepartment() == null ? null : f.getDepartment().getName(),
                "designation", f.getDesignation(), "qualification", f.getQualification(),
                "experience", f.getExperience(), "dateOfBirth", f.getDateOfBirth(), "gender", f.getGender(),
                "address", f.getAddress(), "createdAt", f.getCreatedAt(), "updatedAt", f.getUpdatedAt());
    }

    public static Map<String, Object> classEntity(ClassEntity c) {
        if (c == null) return null;
        return map("id", String.valueOf(c.getId()), "name", c.getName(), "code",
                c.getCode() == null ? c.getName() : c.getCode(), "department",
                c.getDepartment() == null ? null : c.getDepartment().getName(), "semester", c.getSemester(),
                "courseId", c.getCourse() == null ? null : String.valueOf(c.getCourse().getId()),
                "courseName", c.getCourse() == null ? null : c.getCourse().getName(),
                "academicYear", c.getAcademicYear(), "batch", c.getBatch(), "facultyId",
                c.getFaculty() == null ? null : String.valueOf(c.getFaculty().getId()),
                "faculty", faculty(c.getFaculty()),
                "createdAt", c.getCreatedAt(), "updatedAt", c.getUpdatedAt());
    }

    public static Map<String, Object> course(Course c) {
        return map("id", String.valueOf(c.getId()), "name", c.getName(), "code", c.getCode(),
                "departmentId", String.valueOf(c.getDepartment().getId()),
                "department", c.getDepartment().getName(), "durationYears", c.getDurationYears(),
                "semesterCount", c.getSemesterCount());
    }

    public static Map<String, Object> subject(Subject s) {
        if (s == null) return null;
        return map("id", String.valueOf(s.getId()), "name", s.getName(), "code", s.getCode(),
                "credits", s.getCredits(), "classId", s.getClassEntity() == null ? null : String.valueOf(s.getClassEntity().getId()),
                "class", classEntity(s.getClassEntity()), "facultyId", s.getFaculty() == null ? null : String.valueOf(s.getFaculty().getId()),
                "faculty", faculty(s.getFaculty()),
                "semester", s.getSemester(), "academicYear", s.getAcademicYear(), "isActive", true,
                "createdAt", s.getCreatedAt(), "updatedAt", s.getUpdatedAt());
    }

    public static Map<String, Object> attendance(Attendance a) {
        return map("id", String.valueOf(a.getId()), "studentId", String.valueOf(a.getStudent().getId()),
                "student", student(a.getStudent()), "subjectId", String.valueOf(a.getSubject().getId()),
                "subject", subject(a.getSubject()), "classId", a.getSubject().getClassEntity() == null ? null :
                        String.valueOf(a.getSubject().getClassEntity().getId()),
                "class", classEntity(a.getSubject().getClassEntity()), "markedByUser", faculty(a.getFaculty()),
                "date", a.getAttendanceDate().toString(), "status", a.getStatus().name(),
                "markedBy", String.valueOf(a.getFaculty().getId()), "remarks", a.getRemarks(),
                "createdAt", a.getCreatedAt(), "updatedAt", a.getUpdatedAt());
    }

    public static Map<String, Object> marks(Marks m) {
        return map("id", String.valueOf(m.getId()), "studentId", String.valueOf(m.getStudent().getId()),
                "student", student(m.getStudent()), "subjectId", String.valueOf(m.getSubject().getId()),
                "subject", subject(m.getSubject()), "classId", m.getSubject().getClassEntity() == null ? null :
                        String.valueOf(m.getSubject().getClassEntity().getId()),
                "class", classEntity(m.getSubject().getClassEntity()),
                "academicYear", m.getSubject().getAcademicYear(),
                "semester", m.getSubject().getSemester(),
                "examType", m.getExaminationType(), "maxMarks", m.getMaximumMarks(),
                "obtainedMarks", m.getObtainedMarks(), "examDate",
                m.getExamDate() == null ? null : m.getExamDate().toString(),
                "grade", grade(m.getObtainedMarks(), m.getMaximumMarks()),
                "isPublished", Boolean.TRUE.equals(m.getPublished()), "publishedAt", m.getPublishedAt(),
                "publishedBy", m.getPublishedBy(), "remarks", m.getRemarks(), "createdAt", m.getCreatedAt(), "updatedAt", m.getUpdatedAt());
    }

    public static String grade(Double obtainedMarks, Double maximumMarks) {
        double percentage = obtainedMarks == null || maximumMarks == null || maximumMarks <= 0
                ? 0 : Math.round(obtainedMarks * 100.0 / maximumMarks);
        if (percentage >= 90) return "A+";
        if (percentage >= 80) return "A";
        if (percentage >= 70) return "B+";
        if (percentage >= 60) return "B";
        if (percentage >= 50) return "C";
        if (percentage >= 40) return "D";
        return "F";
    }

    public static Map<String, Object> exam(Exam exam) {
        return map("id", String.valueOf(exam.getId()), "name", exam.getName(), "type", exam.getType(),
                "subjectId", String.valueOf(exam.getSubject().getId()), "subject", subject(exam.getSubject()),
                "date", exam.getDate().toString(), "maxMarks", exam.getMaxMarks(), "passingMarks", exam.getPassingMarks(),
                "duration", exam.getDuration(), "isPublished", Boolean.TRUE.equals(exam.getPublished()),
                "createdAt", exam.getCreatedAt(), "updatedAt", exam.getUpdatedAt());
    }
}
