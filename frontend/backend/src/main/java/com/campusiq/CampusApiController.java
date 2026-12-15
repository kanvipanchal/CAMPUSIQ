package com.campusiq;

import com.campusiq.attendance.Attendance;
import com.campusiq.attendance.AttendanceRepository;
import com.campusiq.classes.ClassEntity;
import com.campusiq.classes.ClassRepository;
import com.campusiq.course.Course;
import com.campusiq.course.CourseRepository;
import com.campusiq.common.ApiMapper;
import com.campusiq.common.ApiResponse;
import com.campusiq.department.Department;
import com.campusiq.department.DepartmentRepository;
import com.campusiq.exam.Exam;
import com.campusiq.exam.ExamRepository;
import com.campusiq.exception.ResourceNotFoundException;
import com.campusiq.faculty.Faculty;
import com.campusiq.faculty.FacultyRepository;
import com.campusiq.marks.Marks;
import com.campusiq.marks.MarksRepository;
import com.campusiq.student.Student;
import com.campusiq.student.StudentRepository;
import com.campusiq.subject.Subject;
import com.campusiq.subject.SubjectRepository;
import com.campusiq.user.User;
import com.campusiq.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@Transactional
public class CampusApiController {
    private final UserRepository users;
    private final StudentRepository students;
    private final FacultyRepository faculty;
    private final ClassRepository classes;
    private final SubjectRepository subjects;
    private final AttendanceRepository attendance;
    private final MarksRepository marks;
    private final DepartmentRepository departments;
    private final CourseRepository courses;
    private final ExamRepository exams;
    private final PasswordEncoder passwords;

    public CampusApiController(UserRepository users, StudentRepository students, FacultyRepository faculty,
                               ClassRepository classes, SubjectRepository subjects, AttendanceRepository attendance,
                               MarksRepository marks, DepartmentRepository departments, CourseRepository courses,
                               ExamRepository exams,
                               PasswordEncoder passwords) {
        this.users = users; this.students = students; this.faculty = faculty; this.classes = classes;
        this.subjects = subjects; this.attendance = attendance; this.marks = marks; this.departments = departments;
        this.courses = courses;
        this.exams = exams; this.passwords = passwords;
    }
    private static String gender(String value) {
        if (blank(value)) return null;
        if (!Set.of("MALE", "FEMALE", "OTHER").contains(value.toUpperCase(Locale.ROOT)))
            throw new IllegalArgumentException("gender must be MALE, FEMALE or OTHER");
        return value.toUpperCase(Locale.ROOT);
    }

    @GetMapping("/admin/stats")
    public ApiResponse<Map<String, Object>> adminStats() {
        return ok("Statistics loaded", map("totalStudents", students.count(), "totalFaculty", faculty.count(),
                "totalClasses", classes.count(), "totalSubjects", subjects.count()));
    }

    @GetMapping("/admin/departments")
    public ApiResponse<List<Map<String, Object>>> adminDepartments() {
        return ok("Departments loaded", departments.findAll().stream()
                .sorted(Comparator.comparing(Department::getName, String.CASE_INSENSITIVE_ORDER))
                .map(d -> map("id", String.valueOf(d.getId()), "name", d.getName())).toList());
    }

    @PostMapping("/admin/departments")
    public ApiResponse<Map<String, Object>> createDepartment(@RequestBody Map<String, Object> input) {
        String name = required(text(input, "name"), "name");
        if (name.length() > 100) throw new IllegalArgumentException("Department name must be at most 100 characters");
        if (departments.existsByNameIgnoreCase(name)) throw new IllegalArgumentException("Department already exists");
        Department department = new Department();
        department.setName(name);
        department = departments.save(department);
        return ok("Department created", map("id", String.valueOf(department.getId()), "name", department.getName()));
    }

    @GetMapping("/admin/courses")
    public ApiResponse<List<Map<String, Object>>> adminCourses() {
        return ok("Courses loaded", courses.findAll().stream()
                .sorted(Comparator.comparing(Course::getName, String.CASE_INSENSITIVE_ORDER))
                .map(ApiMapper::course).toList());
    }

    @PostMapping("/admin/courses")
    public ApiResponse<Map<String, Object>> createCourse(@RequestBody Map<String, Object> input) {
        String name = required(text(input, "name"), "name");
        if (name.length() > 120) throw new IllegalArgumentException("Course name must be at most 120 characters");
        String code = required(text(input, "code"), "code").toUpperCase(Locale.ROOT);
        if (!code.matches("[A-Z0-9-]+") || code.length() > 12)
            throw new IllegalArgumentException("Course code must be at most 12 letters, numbers or hyphens");
        if (courses.existsByCodeIgnoreCase(code)) throw new IllegalArgumentException("Course code already exists");
        Department department = entity(departments, text(input, "departmentId"), "Department");
        int durationYears = positiveInt(text(input, "durationYears"), 0);
        int semesterCount = positiveInt(text(input, "semesterCount"), 0);
        if (durationYears < 1 || durationYears > 10) throw new IllegalArgumentException("durationYears must be between 1 and 10");
        if (semesterCount < 1 || semesterCount > 20) throw new IllegalArgumentException("semesterCount must be between 1 and 20");

        Course course = new Course();
        course.setName(name);
        course.setCode(code);
        course.setDepartment(department);
        course.setDurationYears(durationYears);
        course.setSemesterCount(semesterCount);
        course = courses.save(course);

        int startYear = LocalDate.now().getYear();
        for (int semester = 1; semester <= semesterCount; semester++) {
            ClassEntity classEntity = new ClassEntity();
            classEntity.setName(code + " - Semester " + semester);
            classEntity.setCode(code + "-S" + semester);
            classEntity.setDepartment(department);
            classEntity.setCourse(course);
            classEntity.setSemester(semester);
            classEntity.setAcademicYear(startYear + "-" + (startYear + 1));
            classEntity.setBatch(startYear + "-" + (startYear + durationYears));
            classes.save(classEntity);
        }
        return ok("Course created", ApiMapper.course(course));
    }

    @PostMapping("/admin/courses/{courseId}/semesters/{semester}/subjects")
    public ApiResponse<List<Map<String, Object>>> createCourseSubjects(
            @PathVariable String courseId, @PathVariable int semester, @RequestBody Map<String, Object> input) {
        Course course = entity(courses, courseId, "Course");
        if (semester < 1 || semester > course.getSemesterCount())
            throw new IllegalArgumentException("Semester is outside this course's duration");
        Object value = input.get("subjects");
        if (!(value instanceof List<?> rows) || rows.size() != 6)
            throw new IllegalArgumentException("Each semester must have exactly six subjects");
        ClassEntity classEntity = classes.findAll().stream()
                .filter(c -> c.getCourse() != null && Objects.equals(c.getCourse().getId(), course.getId())
                        && Objects.equals(c.getSemester(), semester))
                .findFirst().orElseThrow(() -> new ResourceNotFoundException("Course semester class not found"));
        if (!subjects.findByClassEntity_Id(classEntity.getId()).isEmpty())
            throw new IllegalArgumentException("Subjects have already been added for this semester");

        List<Map<String, Object>> created = new ArrayList<>();
        Set<String> codes = new HashSet<>();
        for (Object row : rows) {
            if (!(row instanceof Map<?, ?> values)) throw new IllegalArgumentException("Each subject must be an object");
            Map<String, Object> subjectInput = new HashMap<>();
            values.forEach((key, item) -> subjectInput.put(String.valueOf(key), item));
            String subjectName = required(text(subjectInput, "name"), "subject name");
            String subjectCode = required(text(subjectInput, "code"), "subject code").toUpperCase(Locale.ROOT);
            if (!codes.add(subjectCode) || subjects.findAll().stream().anyMatch(s -> s.getCode().equalsIgnoreCase(subjectCode)))
                throw new IllegalArgumentException("Subject codes must be unique");
            Subject subject = new Subject();
            subject.setName(subjectName);
            subject.setCode(subjectCode);
            subject.setClassEntity(classEntity);
            int credits = positiveInt(text(subjectInput, "credits"), 0);
            if (credits < 1 || credits > 20) throw new IllegalArgumentException("Subject credits must be between 1 and 20");
            subject.setCredits(credits);
            subject.setSemester(semester);
            subject.setAcademicYear(classEntity.getAcademicYear());
            created.add(ApiMapper.subject(subjects.save(subject)));
        }
        return ok("Semester subjects created", created);
    }

    @GetMapping("/admin/students")
    public ApiResponse<Map<String, Object>> adminStudents(@RequestParam Map<String, String> query) {
        return ok("Students loaded", page(filter(students.findAll().stream().map(ApiMapper::student).toList(), query), query));
    }

    @PostMapping("/admin/students")
    public ApiResponse<Map<String, Object>> createStudent(@Valid @RequestBody StudentInput input) {
        ensureEmailAvailable(input.email());
        User user = createUser(input.email(), input.password(), User.Role.STUDENT);
        Student s = new Student();
        s.setUser(user); s.setEmail(user.getUsername()); s.setFirstName(input.firstName()); s.setLastName(input.lastName());
        s.setRollNumber(required(input.rollNumber(), "rollNumber"));
        s.setStudentCode(blank(input.studentId()) ? null : input.studentId());
        s.setPhone(input.phone());
        Department studentDepartment = department(input.department());
        ClassEntity studentClass = entity(classes, input.classId(), "Class");
        validateStudentEnrollment(studentDepartment, studentClass, input.semester());
        s.setDepartment(studentDepartment);
        s.setClassEntity(studentClass);
        s.setSemester(input.semester()); s.setAcademicYear(input.academicYear()); s.setBatch(input.batch());
        s.setParentName(input.parentName()); s.setParentPhone(input.parentPhone()); s.setParentEmail(input.parentEmail());
        if (!blank(input.dateOfBirth())) s.setDateOfBirth(parseDate(input.dateOfBirth(), "dateOfBirth"));
        s.setGender(gender(input.gender())); s.setAddress(input.address()); s.setBloodGroup(input.bloodGroup());
        s.setEmergencyContact(input.emergencyContact());
        return ok("Student created", ApiMapper.student(students.save(s)));
    }

    @GetMapping("/admin/students/{id}")
    public ApiResponse<Map<String, Object>> adminStudent(@PathVariable String id) {
        return ok("Student loaded", ApiMapper.student(entity(students, id, "Student")));
    }

    @PutMapping("/admin/students/{id}")
    public ApiResponse<Map<String, Object>> updateStudent(@PathVariable String id, @RequestBody Map<String, Object> input) {
        Student s = entity(students, id, "Student");
        applyPerson(input, s);
        if (input.containsKey("classId")) s.setClassEntity(entity(classes, text(input, "classId"), "Class"));
        if (input.containsKey("studentId")) s.setStudentCode(text(input, "studentId"));
        if (input.containsKey("rollNumber")) s.setRollNumber(required(text(input, "rollNumber"), "rollNumber"));
        if (input.containsKey("department")) s.setDepartment(department(text(input, "department")));
        if (input.containsKey("dateOfBirth")) s.setDateOfBirth(blank(text(input, "dateOfBirth")) ? null : parseDate(text(input, "dateOfBirth"), "dateOfBirth"));
        if (input.containsKey("gender")) s.setGender(gender(text(input, "gender")));
        if (input.containsKey("address")) s.setAddress(text(input, "address"));
        if (input.containsKey("bloodGroup")) s.setBloodGroup(text(input, "bloodGroup"));
        if (input.containsKey("emergencyContact")) s.setEmergencyContact(text(input, "emergencyContact"));
        setIfPresent(input, "semester", s::setSemester, Integer::valueOf);
        setIfPresent(input, "academicYear", s::setAcademicYear, String::valueOf);
        setIfPresent(input, "batch", s::setBatch, String::valueOf);
        setIfPresent(input, "parentName", s::setParentName, String::valueOf);
        setIfPresent(input, "parentPhone", s::setParentPhone, String::valueOf);
        setIfPresent(input, "parentEmail", s::setParentEmail, String::valueOf);
        if (input.containsKey("isActive")) s.getUser().setActive(Boolean.valueOf(text(input, "isActive")));
        if (s.getClassEntity() != null && s.getDepartment() != null)
            validateStudentEnrollment(s.getDepartment(), s.getClassEntity(), s.getSemester());
        return ok("Student updated", ApiMapper.student(students.save(s)));
    }

    @DeleteMapping("/admin/students/{id}")
    public ApiResponse<Void> deleteStudent(@PathVariable String id) {
        Student s = entity(students, id, "Student");
        s.getUser().setActive(false);
        users.save(s.getUser());
        return ok("Student deactivated", null);
    }

    @GetMapping("/admin/faculty")
    public ApiResponse<Map<String, Object>> adminFaculty(@RequestParam Map<String, String> query) {
        return ok("Faculty loaded", page(filter(faculty.findAll().stream().map(ApiMapper::faculty).toList(), query), query));
    }

    @PostMapping("/admin/faculty")
    public ApiResponse<Map<String, Object>> createFaculty(@Valid @RequestBody FacultyInput input) {
        ensureEmailAvailable(input.email());
        User user = createUser(input.email(), input.password(), User.Role.FACULTY);
        Faculty f = new Faculty();         f.setUser(user); f.setEmail(user.getUsername());
        f.setFirstName(input.firstName()); f.setLastName(input.lastName()); f.setPhone(input.phone());
        f.setEmployeeId(required(input.employeeId(), "employeeId")); f.setDepartment(department(input.department()));
        f.setDesignation(input.designation()); f.setQualification(input.qualification()); f.setExperience(input.experience());
        if (!blank(input.dateOfBirth())) f.setDateOfBirth(parseDate(input.dateOfBirth(), "dateOfBirth"));
        f.setGender(gender(input.gender())); f.setAddress(input.address());
        Faculty saved = faculty.save(f);
        for (String id : input.classIds() == null ? List.<String>of() : input.classIds()) entity(classes, id, "Class").setFaculty(saved);
        for (String id : input.subjectIds() == null ? List.<String>of() : input.subjectIds()) entity(subjects, id, "Subject").setFaculty(saved);
        return ok("Faculty created", ApiMapper.faculty(saved));
    }

    @GetMapping("/admin/faculty/{id}")
    public ApiResponse<Map<String, Object>> adminFacultyById(@PathVariable String id) {
        return ok("Faculty loaded", ApiMapper.faculty(entity(faculty, id, "Faculty")));
    }

    @PutMapping("/admin/faculty/{id}")
    public ApiResponse<Map<String, Object>> updateFaculty(@PathVariable String id, @RequestBody Map<String, Object> input) {
        Faculty f = entity(faculty, id, "Faculty"); applyPerson(input, f);
        if (input.containsKey("employeeId")) f.setEmployeeId(required(text(input, "employeeId"), "employeeId"));
        if (input.containsKey("department")) f.setDepartment(department(text(input, "department")));
        if (input.containsKey("designation")) f.setDesignation(text(input, "designation"));
        if (input.containsKey("qualification")) f.setQualification(text(input, "qualification"));
        if (input.containsKey("dateOfBirth")) f.setDateOfBirth(blank(text(input, "dateOfBirth")) ? null : parseDate(text(input, "dateOfBirth"), "dateOfBirth"));
        if (input.containsKey("gender")) f.setGender(gender(text(input, "gender")));
        if (input.containsKey("address")) f.setAddress(text(input, "address"));
        setIfPresent(input, "experience", f::setExperience, Integer::valueOf);
        if (input.containsKey("isActive")) f.getUser().setActive(Boolean.valueOf(text(input, "isActive")));
        return ok("Faculty updated", ApiMapper.faculty(faculty.save(f)));
    }

    @DeleteMapping("/admin/faculty/{id}")
    public ApiResponse<Void> deleteFaculty(@PathVariable String id) {
        Faculty f = entity(faculty, id, "Faculty");
        f.getUser().setActive(false);
        users.save(f.getUser());
        return ok("Faculty deactivated", null);
    }

    @GetMapping("/admin/classes")
    public ApiResponse<Map<String, Object>> adminClasses(@RequestParam Map<String, String> query) {
        return ok("Classes loaded", page(filter(classes.findAll().stream().map(ApiMapper::classEntity).toList(), query), query));
    }

    @PostMapping("/admin/classes")
    public ApiResponse<Map<String, Object>> createClass(@RequestBody Map<String, Object> input) {
        ClassEntity c = new ClassEntity(); updateClassFields(c, input, true);
        return ok("Class created", ApiMapper.classEntity(classes.save(c)));
    }

    @GetMapping("/admin/classes/{id}")
    public ApiResponse<Map<String, Object>> adminClass(@PathVariable String id) {
        return ok("Class loaded", ApiMapper.classEntity(entity(classes, id, "Class")));
    }

    @PutMapping("/admin/classes/{id}")
    public ApiResponse<Map<String, Object>> updateClass(@PathVariable String id, @RequestBody Map<String, Object> input) {
        ClassEntity c = entity(classes, id, "Class"); updateClassFields(c, input, false);
        return ok("Class updated", ApiMapper.classEntity(c));
    }

    @DeleteMapping("/admin/classes/{id}")
    public ApiResponse<Void> deleteClass(@PathVariable String id) {
        classes.delete(entity(classes, id, "Class")); return ok("Class deleted", null);
    }

    @GetMapping("/admin/subjects")
    public ApiResponse<Map<String, Object>> adminSubjects(@RequestParam Map<String, String> query) {
        return ok("Subjects loaded", page(filter(subjects.findAll().stream().map(ApiMapper::subject).toList(), query), query));
    }

    @PostMapping("/admin/subjects")
    public ApiResponse<Map<String, Object>> createSubject(@RequestBody Map<String, Object> input) {
        Subject s = new Subject(); updateSubjectFields(s, input, true);
        return ok("Subject created", ApiMapper.subject(subjects.save(s)));
    }

    @GetMapping("/admin/subjects/{id}")
    public ApiResponse<Map<String, Object>> adminSubject(@PathVariable String id) {
        return ok("Subject loaded", ApiMapper.subject(entity(subjects, id, "Subject")));
    }

    @PutMapping("/admin/subjects/{id}")
    public ApiResponse<Map<String, Object>> updateSubject(@PathVariable String id, @RequestBody Map<String, Object> input) {
        Subject s = entity(subjects, id, "Subject"); updateSubjectFields(s, input, false);
        return ok("Subject updated", ApiMapper.subject(s));
    }

    @DeleteMapping("/admin/subjects/{id}")
    public ApiResponse<Void> deleteSubject(@PathVariable String id) {
        subjects.delete(entity(subjects, id, "Subject")); return ok("Subject deleted", null);
    }

    @GetMapping("/admin/exams")
    public ApiResponse<Map<String, Object>> adminExams(@RequestParam Map<String, String> query) {
        return ok("Exams loaded", page(filter(exams.findAll().stream().map(ApiMapper::exam).toList(), query), query));
    }

    @PostMapping("/admin/exams")
    public ApiResponse<Map<String, Object>> createExam(@Valid @RequestBody ExamInput input) {
        Exam exam = new Exam();
        exam.setName(required(input.name(), "name"));
        exam.setType(required(input.type(), "type").toUpperCase(Locale.ROOT));
        exam.setSubject(entity(subjects, input.subjectId(), "Subject"));
        exam.setDate(parseDate(input.date(), "date"));
        exam.setMaxMarks(input.maxMarks());
        exam.setPassingMarks(input.passingMarks());
        exam.setDuration(input.duration());
        exam.setPublished(Boolean.TRUE.equals(input.isPublished()));
        return ok("Exam created", ApiMapper.exam(exams.save(exam)));
    }

    @PutMapping("/admin/exams/{id}")
    public ApiResponse<Map<String, Object>> updateExam(@PathVariable String id, @RequestBody Map<String, Object> input) {
        Exam exam = entity(exams, id, "Exam");
        if (input.containsKey("name")) exam.setName(required(text(input, "name"), "name"));
        if (input.containsKey("type")) exam.setType(required(text(input, "type"), "type").toUpperCase(Locale.ROOT));
        if (input.containsKey("subjectId")) exam.setSubject(entity(subjects, text(input, "subjectId"), "Subject"));
        if (input.containsKey("date")) exam.setDate(parseDate(text(input, "date"), "date"));
        if (input.containsKey("maxMarks")) exam.setMaxMarks(number(input, "maxMarks"));
        if (input.containsKey("passingMarks")) exam.setPassingMarks(number(input, "passingMarks"));
        if (input.containsKey("duration")) exam.setDuration(input.get("duration") == null ? null : Integer.valueOf(text(input, "duration")));
        if (input.containsKey("isPublished")) exam.setPublished(Boolean.valueOf(text(input, "isPublished")));
        if (exam.getMaxMarks() <= 0 || exam.getPassingMarks() < 0 || exam.getPassingMarks() > exam.getMaxMarks())
            throw new IllegalArgumentException("Exam marks must be valid and passingMarks cannot exceed maxMarks");
        return ok("Exam updated", ApiMapper.exam(exams.save(exam)));
    }

    @DeleteMapping("/admin/exams/{id}")
    public ApiResponse<Void> deleteExam(@PathVariable String id) {
        exams.delete(entity(exams, id, "Exam"));
        return ok("Exam deleted", null);
    }

    @PostMapping("/admin/faculty/{facultyId}/assign-class")
    public ApiResponse<Void> assignFaculty(@PathVariable String facultyId, @RequestBody Map<String, Object> input) {
        Faculty f = entity(faculty, facultyId, "Faculty");
        ClassEntity c = entity(classes, text(input, "classId"), "Class");
        if (f.getDepartment() == null || c.getDepartment() == null ||
                !Objects.equals(f.getDepartment().getId(), c.getDepartment().getId()))
            throw new IllegalArgumentException("Faculty department must match the selected class");
        if (Boolean.parseBoolean(text(input, "isClassTeacher"))) c.setFaculty(f);
        Object ids = input.get("subjectIds");
        if (ids instanceof Collection<?> values) for (Object value : values) {
            Subject s = entity(subjects, String.valueOf(value), "Subject");
            if (s.getClassEntity() == null || !Objects.equals(s.getClassEntity().getId(), c.getId()))
                throw new IllegalArgumentException("Assigned subject must belong to the selected class");
            s.setFaculty(f);
        }
        return ok("Faculty assigned", null);
    }

    @DeleteMapping("/admin/faculty/{facultyId}/assign-class/{classId}")
    public ApiResponse<Void> unassignFaculty(@PathVariable String facultyId, @PathVariable String classId) {
        Faculty f = entity(faculty, facultyId, "Faculty"); ClassEntity c = entity(classes, classId, "Class");
        if (c.getFaculty() != null && Objects.equals(c.getFaculty().getId(), f.getId())) c.setFaculty(null);
        subjects.findByClassEntity_Id(c.getId()).stream().filter(s -> s.getFaculty() != null && Objects.equals(s.getFaculty().getId(), f.getId()))
                .forEach(s -> s.setFaculty(null));
        return ok("Faculty assignment removed", null);
    }

    @DeleteMapping("/admin/faculty/{facultyId}/assign-class/{classId}/{subjectId}")
    public ApiResponse<Void> unassignFacultySubject(@PathVariable String facultyId, @PathVariable String classId,
                                                     @PathVariable String subjectId) {
        Faculty f = entity(faculty, facultyId, "Faculty");
        ClassEntity c = entity(classes, classId, "Class");
        Subject subject = entity(subjects, subjectId, "Subject");
        if (subject.getClassEntity() == null || !Objects.equals(subject.getClassEntity().getId(), c.getId()))
            throw new IllegalArgumentException("Subject does not belong to the selected class");
        if (subject.getFaculty() != null && Objects.equals(subject.getFaculty().getId(), f.getId())) subject.setFaculty(null);
        return ok("Faculty subject assignment removed", null);
    }

    @GetMapping({"/admin/marks", "/faculty/marks", "/faculty/marks/history"})
    public ApiResponse<Map<String, Object>> getMarks(@RequestParam Map<String, String> query,
                                                      @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        List<Marks> all = marks.findAll();
        if (principal != null && principal.getRole() == User.Role.FACULTY)
            all = all.stream().filter(m -> m.getSubject().getFaculty() != null &&
                    Objects.equals(m.getSubject().getFaculty().getId(), principal.getId())).toList();
        return ok("Marks loaded", page(filter(all.stream().map(ApiMapper::marks).toList(), query), query));
    }

    @PostMapping({"/admin/marks", "/faculty/marks"})
    public ApiResponse<List<Map<String, Object>>> addMarks(@RequestBody Map<String, Object> input,
                                                            @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Subject subject = entity(subjects, text(input, "subjectId"), "Subject");
        if (principal.getRole() == User.Role.FACULTY) requireAssigned(subject, principal);
        validateSubjectClass(subject, text(input, "classId"));
        double maximum = number(input, "maxMarks");
        if (maximum <= 0) throw new IllegalArgumentException("maxMarks must be greater than zero");
        List<Map<String, Object>> results = new ArrayList<>();
        for (Map<String, Object> record : records(input)) {
            Student student = entity(students, text(record, "studentId"), "Student");
            if (student.getClassEntity() == null || !Objects.equals(student.getClassEntity().getId(), subject.getClassEntity().getId()))
                throw new IllegalArgumentException("Student is not enrolled in this class");
            double obtained = number(record, "obtainedMarks");
            if (obtained < 0 || obtained > maximum) throw new IllegalArgumentException("obtainedMarks must be between 0 and maxMarks");
            String examType = required(text(input, "examType"), "examType").toUpperCase(Locale.ROOT);
            Marks mark = marks.findByStudent_IdAndSubject_IdAndExaminationType(student.getId(), subject.getId(), examType)
                    .orElseGet(Marks::new);
            mark.setStudent(student);
            mark.setSubject(subject); mark.setExaminationType(examType);
            mark.setMaximumMarks(maximum); mark.setObtainedMarks(obtained); mark.setRemarks(text(record, "remarks"));
            mark.setExamDate(blank(text(input, "examDate")) ? LocalDate.now() : parseDate(text(input, "examDate"), "examDate"));
            results.add(ApiMapper.marks(marks.save(mark)));
        }
        return ok("Marks saved", results);
    }

    @PutMapping({"/admin/marks/{id}", "/faculty/marks/{id}"})
    public ApiResponse<Map<String, Object>> updateMark(@PathVariable String id, @RequestBody Map<String, Object> input,
                                                        @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Marks m = entity(marks, id, "Marks");
        if (principal.getRole() == User.Role.FACULTY) requireAssigned(m.getSubject(), principal);
        if (input.containsKey("obtainedMarks")) {
            double value = number(input, "obtainedMarks");
            if (value < 0 || value > m.getMaximumMarks()) throw new IllegalArgumentException("obtainedMarks must be between 0 and maxMarks");
            m.setObtainedMarks(value);
        }
        if (input.containsKey("maxMarks")) {
            double max = number(input, "maxMarks");
            if (max <= 0 || max < m.getObtainedMarks()) throw new IllegalArgumentException("maxMarks cannot be less than obtainedMarks");
            m.setMaximumMarks(max);
        }
        if (input.containsKey("examType")) m.setExaminationType(text(input, "examType").toUpperCase());
        if (input.containsKey("examDate")) m.setExamDate(parseDate(text(input, "examDate"), "examDate"));
        if (input.containsKey("remarks")) m.setRemarks(text(input, "remarks"));
        return ok("Marks updated", ApiMapper.marks(m));
    }

    @PostMapping("/admin/marks/publish")
    public ApiResponse<Void> publishMarks(@RequestBody Map<String, Object> input, @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        updatePublished(input, principal, true); return ok("Marks published", null);
    }

    @PostMapping("/admin/marks/unpublish")
    public ApiResponse<Void> unpublishMarks(@RequestBody Map<String, Object> input, @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        updatePublished(input, principal, false); return ok("Marks unpublished", null);
    }

    @DeleteMapping("/admin/marks/{id}")
    public ApiResponse<Void> deleteMark(@PathVariable String id) {
        marks.delete(entity(marks, id, "Marks")); return ok("Marks deleted", null);
    }

    @GetMapping({"/admin/reports/attendance", "/admin/reports/attendance/export"})
    public Object attendanceReport(@RequestParam Map<String, String> query,
                                   @RequestParam(required = false) String format) {
        List<Map<String, Object>> reports = attendanceReports(query, attendance.findAll());
        if (format != null || query.containsKey("format")) return exportResponse(reports, "attendance-report", format);
        return ok("Attendance report loaded", reports);
    }

    @GetMapping({"/admin/reports/marks", "/admin/reports/marks/export"})
    public Object marksReport(@RequestParam Map<String, String> query,
                              @RequestParam(required = false) String format) {
        List<Map<String, Object>> reports = marksReports(query, marks.findAll());
        if (format != null || query.containsKey("format")) return exportResponse(reports, "marks-report", format);
        return ok("Marks report loaded", reports);
    }

    @GetMapping("/faculty/marks/export")
    public ResponseEntity<byte[]> exportFacultyMarks(@RequestParam Map<String, String> query,
            @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        List<Map<String, Object>> assignedMarks = marks.findAll().stream()
                .filter(mark -> mark.getSubject().getFaculty() != null &&
                        Objects.equals(mark.getSubject().getFaculty().getId(), principal.getId()))
                .map(ApiMapper::marks).toList();
        List<Map<String, Object>> rows = filter(assignedMarks, query).stream()
                .map(this::marksExportRow).toList();
        return exportResponse(rows, "marks-history", query.get("format"));
    }

    @GetMapping("/faculty/stats")
    public ApiResponse<Map<String, Object>> facultyStats(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        List<Subject> mine = subjects.findByFaculty_Id(principal.getId());
        long classCount = mine.stream().map(Subject::getClassEntity).filter(Objects::nonNull).map(ClassEntity::getId).distinct().count();
        long studentsCount = mine.stream().map(Subject::getClassEntity).filter(Objects::nonNull)
                .flatMap(c -> students.findByClassEntity_Id(c.getId()).stream()).map(Student::getId).distinct().count();
        return ok("Statistics loaded", map("myClasses", classCount, "mySubjects", mine.size(), "totalStudents", studentsCount,
                "pendingAttendance", 0L, "pendingMarks", 0L));
    }

    @GetMapping("/faculty/classes")
    public ApiResponse<List<Map<String, Object>>> facultyClasses(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        List<Subject> assignedSubjects = subjects.findByFaculty_Id(principal.getId());
        Map<Long, ClassEntity> assignedClasses = new LinkedHashMap<>();
        classes.findAll().stream().filter(c -> c.getFaculty() != null &&
                Objects.equals(c.getFaculty().getId(), principal.getId()))
                .forEach(c -> assignedClasses.put(c.getId(), c));
        assignedSubjects.stream().map(Subject::getClassEntity).filter(Objects::nonNull)
                .forEach(c -> assignedClasses.put(c.getId(), c));
        List<Map<String, Object>> result = assignedClasses.values().stream().map(c -> {
            Map<String, Object> classData = new LinkedHashMap<>(ApiMapper.classEntity(c));
            classData.put("subjects", assignedSubjects.stream()
                    .filter(subject -> subject.getClassEntity() != null &&
                            Objects.equals(subject.getClassEntity().getId(), c.getId()))
                    .map(ApiMapper::subject).toList());
            return classData;
        }).toList();
        return ok("Classes loaded", result);
    }

    @GetMapping("/faculty/classes/{classId}/students")
    public ApiResponse<List<Map<String, Object>>> facultyClassStudents(@PathVariable String classId,
            @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        ClassEntity c = entity(classes, classId, "Class");
        boolean isClassTeacher = c.getFaculty() != null &&
                Objects.equals(c.getFaculty().getId(), principal.getId());
        boolean hasAssignedSubject = subjects.findByClassEntity_Id(c.getId()).stream()
                .anyMatch(subject -> subject.getFaculty() != null &&
                        Objects.equals(subject.getFaculty().getId(), principal.getId()));
        if (!isClassTeacher && !hasAssignedSubject)
            throw new IllegalArgumentException("Class is not assigned to this faculty member");
        return ok("Students loaded", students.findByClassEntity_Id(c.getId()).stream().map(ApiMapper::student).toList());
    }

    @GetMapping("/faculty/subjects")
    public ApiResponse<List<Map<String, Object>>> facultySubjects(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        return ok("Subjects loaded", subjects.findByFaculty_Id(principal.getId()).stream().map(ApiMapper::subject).toList());
    }

    @GetMapping({"/faculty/attendance", "/faculty/attendance/history"})
    public ApiResponse<Map<String, Object>> facultyAttendance(@RequestParam Map<String, String> query,
            @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        List<Attendance> all = attendance.findByFaculty_Id(principal.getId());
        return ok("Attendance loaded", page(filter(all.stream().map(ApiMapper::attendance).toList(), query), query));
    }

    @PostMapping("/faculty/attendance")
    public ApiResponse<List<Map<String, Object>>> markAttendance(@RequestBody Map<String, Object> input,
            @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Subject subject = entity(subjects, text(input, "subjectId"), "Subject"); requireAssigned(subject, principal);
        validateSubjectClass(subject, text(input, "classId"));
        LocalDate date = LocalDate.parse(required(text(input, "date"), "date"));
        List<Map<String, Object>> results = new ArrayList<>();
        for (Map<String, Object> row : records(input)) {
            Student student = entity(students, text(row, "studentId"), "Student");
            if (student.getClassEntity() == null || !Objects.equals(student.getClassEntity().getId(), subject.getClassEntity().getId()))
                throw new IllegalArgumentException("Student is not enrolled in this class");
            Attendance item = attendance.findByStudent_IdAndSubject_IdAndAttendanceDate(
                    student.getId(), subject.getId(), date).orElseGet(Attendance::new);
            item.setStudent(student); item.setSubject(subject);
            item.setFaculty(entity(faculty, String.valueOf(principal.getId()), "Faculty")); item.setAttendanceDate(date);
            try { item.setStatus(Attendance.AttendanceStatus.valueOf(required(text(row, "status"), "status").toUpperCase())); }
            catch (IllegalArgumentException ex) { throw new IllegalArgumentException("Invalid attendance status"); }
            item.setRemarks(text(row, "remarks")); results.add(ApiMapper.attendance(attendance.save(item)));
        }
        return ok("Attendance saved", results);
    }

    @PutMapping("/faculty/attendance/{id}")
    public ApiResponse<Map<String, Object>> updateAttendance(@PathVariable String id, @RequestBody Map<String, Object> input,
            @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Attendance item = entity(attendance, id, "Attendance"); requireAssigned(item.getSubject(), principal);
        if (input.containsKey("status")) item.setStatus(Attendance.AttendanceStatus.valueOf(text(input, "status").toUpperCase()));
        if (input.containsKey("remarks")) item.setRemarks(text(input, "remarks"));
        return ok("Attendance updated", ApiMapper.attendance(item));
    }

    @GetMapping("/student/stats")
    public ApiResponse<Map<String, Object>> studentStats(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Student s = studentFor(principal);
        List<Attendance> rows = attendance.findByStudent_Id(s.getId());
        double pct = rows.isEmpty() ? 0 : rows.stream().filter(a -> a.getStatus() == Attendance.AttendanceStatus.PRESENT ||
                a.getStatus() == Attendance.AttendanceStatus.LATE).count() * 100.0 / rows.size();
        long subjectCount = s.getClassEntity() == null ? 0 : subjects.findByClassEntity_Id(s.getClassEntity().getId()).size();
        long upcomingExams = s.getClassEntity() == null ? 0 : exams.findBySubject_ClassEntity_Id(s.getClassEntity().getId()).stream()
                .filter(exam -> Boolean.TRUE.equals(exam.getPublished()) && !exam.getDate().isBefore(LocalDate.now())).count();
        return ok("Statistics loaded", map("overallAttendance", pct, "totalSubjects", subjectCount,
                "pendingMarks", marks.findByStudent_Id(s.getId()).stream().filter(m -> !Boolean.TRUE.equals(m.getPublished())).count(),
                "upcomingExams", upcomingExams));
    }

    @GetMapping("/student/profile")
    public ApiResponse<Map<String, Object>> studentProfile(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        return ok("Profile loaded", ApiMapper.student(studentFor(principal)));
    }

    @GetMapping("/student/class")
    public ApiResponse<Map<String, Object>> studentClass(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        return ok("Class loaded", ApiMapper.classEntity(studentFor(principal).getClassEntity()));
    }

    @GetMapping("/student/classmates")
    public ApiResponse<List<Map<String, Object>>> studentClassmates(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Student student = studentFor(principal);
        if (student.getClassEntity() == null) return ok("Classmates loaded", List.of());
        return ok("Classmates loaded", students.findByClassEntity_Id(student.getClassEntity().getId()).stream()
                .filter(classmate -> !Objects.equals(classmate.getId(), student.getId()))
                .map(ApiMapper::student).toList());
    }

    @GetMapping("/student/exams")
    public ApiResponse<List<Map<String, Object>>> studentExams(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Student student = studentFor(principal);
        if (student.getClassEntity() == null) return ok("Exams loaded", List.of());
        return ok("Exams loaded", exams.findBySubject_ClassEntity_Id(student.getClassEntity().getId()).stream()
                .filter(exam -> Boolean.TRUE.equals(exam.getPublished()))
                .sorted(Comparator.comparing(Exam::getDate))
                .map(ApiMapper::exam).toList());
    }

    @GetMapping("/student/subjects")
    public ApiResponse<List<Map<String, Object>>> studentSubjects(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Student s = studentFor(principal);
        return ok("Subjects loaded", s.getClassEntity() == null ? List.of() :
                subjects.findByClassEntity_Id(s.getClassEntity().getId()).stream().map(ApiMapper::subject).toList());
    }

    @GetMapping("/student/faculty")
    public ApiResponse<List<Map<String, Object>>> studentFaculty(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Student s = studentFor(principal);
        if (s.getClassEntity() == null) return ok("Faculty loaded", List.of());
        List<Faculty> people = subjects.findByClassEntity_Id(s.getClassEntity().getId()).stream().map(Subject::getFaculty)
                .filter(Objects::nonNull).distinct().toList();
        return ok("Faculty loaded", people.stream().map(ApiMapper::faculty).toList());
    }

    @GetMapping("/student/attendance")
    public ApiResponse<List<Map<String, Object>>> studentAttendance(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal,
                                                                     @RequestParam Map<String, String> query) {
        return ok("Attendance loaded", attendanceReports(query, attendance.findByStudent_Id(studentFor(principal).getId())));
    }

    @GetMapping("/student/attendance/{subjectId}")
    public ApiResponse<Map<String, Object>> studentSubjectAttendance(@PathVariable String subjectId,
            @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        return ok("Attendance loaded", attendanceReports(Map.of("subjectId", subjectId), attendance.findByStudent_Id(studentFor(principal).getId()))
                .stream().findFirst().orElseGet(() -> emptyAttendanceReport(studentFor(principal), entity(subjects, subjectId, "Subject"))));
    }

    @GetMapping("/student/marks")
    public ApiResponse<List<Map<String, Object>>> studentMarks(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal,
                                                                @RequestParam Map<String, String> query) {
        return ok("Marks loaded", marksReports(query, marks.findByStudent_Id(studentFor(principal).getId()).stream()
                .filter(m -> Boolean.TRUE.equals(m.getPublished())).toList()));
    }

    @GetMapping("/student/marks/{subjectId}")
    public ApiResponse<List<Map<String, Object>>> studentSubjectMarks(@PathVariable String subjectId,
            @AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        return ok("Marks loaded", marksReports(Map.of("subjectId", subjectId), marks.findByStudent_Id(studentFor(principal).getId())
                .stream().filter(m -> Boolean.TRUE.equals(m.getPublished())).toList()));
    }

    @GetMapping("/student/academic-history")
    public ApiResponse<Map<String, Object>> academicHistory(@AuthenticationPrincipal com.campusiq.auth.AuthUser principal) {
        Student s = studentFor(principal);
        List<Map<String, Object>> attendanceReport = attendanceReports(Map.of(), attendance.findByStudent_Id(s.getId()));
        List<Map<String, Object>> marksReport = marksReports(Map.of(), marks.findByStudent_Id(s.getId()).stream()
                .filter(m -> Boolean.TRUE.equals(m.getPublished())).toList());
        return ok("Academic history loaded", map("attendance", attendanceReport, "marks", marksReport));
    }

    private List<Map<String, Object>> attendanceReports(Map<String, String> query, List<Attendance> source) {
        return source.stream().filter(a -> matches(a.getStudent().getId(), query.get("studentId")))
                .filter(a -> a.getSubject() != null && matches(a.getSubject().getId(), query.get("subjectId")))
                .filter(a -> a.getSubject().getClassEntity() != null && matches(a.getSubject().getClassEntity().getId(), query.get("classId")))
                .filter(a -> dateInRange(a.getAttendanceDate(), query.get("startDate"), query.get("endDate")))
                .collect(Collectors.groupingBy(a -> a.getStudent().getId() + ":" + a.getSubject().getId(), LinkedHashMap::new, Collectors.toList()))
                .values().stream().map(rows -> {
                    Student s = rows.get(0).getStudent(); Subject sub = rows.get(0).getSubject();
                    long present = rows.stream().filter(a -> a.getStatus() == Attendance.AttendanceStatus.PRESENT ||
                            a.getStatus() == Attendance.AttendanceStatus.LATE).count();
                    return map("studentId", String.valueOf(s.getId()), "student", ApiMapper.student(s),
                            "subjectId", String.valueOf(sub.getId()), "subject", ApiMapper.subject(sub),
                            "totalClasses", rows.size(), "attendedClasses", present,
                            "percentage", rows.isEmpty() ? 0 : present * 100.0 / rows.size(),
                            "records", rows.stream().map(ApiMapper::attendance).toList());
                }).toList();
    }

    private List<Map<String, Object>> marksReports(Map<String, String> query, List<Marks> source) {
        return source.stream().filter(m -> matches(m.getStudent().getId(), query.get("studentId")))
                .filter(m -> matches(m.getSubject().getId(), query.get("subjectId")))
                .filter(m -> matches(m.getSubject().getClassEntity().getId(), query.get("classId")))
                .filter(m -> blank(query.get("examType")) || m.getExaminationType().equalsIgnoreCase(query.get("examType")))
                .filter(m -> blank(query.get("academicYear")) ||
                        (m.getSubject().getAcademicYear() != null &&
                                m.getSubject().getAcademicYear().equalsIgnoreCase(query.get("academicYear"))))
                .filter(m -> blank(query.get("semester")) ||
                        String.valueOf(m.getSubject().getSemester()).equals(query.get("semester")))
                .filter(m -> blank(query.get("isPublished")) ||
                        Boolean.toString(Boolean.TRUE.equals(m.getPublished())).equalsIgnoreCase(query.get("isPublished")))
                .map(m -> map("id", String.valueOf(m.getId()), "studentId", String.valueOf(m.getStudent().getId()), "student", ApiMapper.student(m.getStudent()),
                        "subjectId", String.valueOf(m.getSubject().getId()), "subject", ApiMapper.subject(m.getSubject()),
                        "class", ApiMapper.classEntity(m.getSubject().getClassEntity()),
                        "examType", m.getExaminationType(), "maxMarks", m.getMaximumMarks(),
                        "obtainedMarks", m.getObtainedMarks(), "marksObtained", m.getObtainedMarks(), "examDate",
                        m.getExamDate() == null ? null : m.getExamDate().toString(),
                        "exam", map("id", m.getSubject().getId() + ":" + m.getExaminationType(),
                                "name", m.getExaminationType(), "type", m.getExaminationType(),
                                "date", m.getExamDate() == null ? null : m.getExamDate().toString(),
                                "maxMarks", m.getMaximumMarks()),
                        "academicYear", m.getSubject().getAcademicYear(), "semester", m.getSubject().getSemester(), "percentage",
                        m.getMaximumMarks() == 0 ? 0 : m.getObtainedMarks() * 100.0 / m.getMaximumMarks(),
                        "grade", ApiMapper.grade(m.getObtainedMarks(), m.getMaximumMarks()),
                        "isPublished", Boolean.TRUE.equals(m.getPublished()),
                        "createdAt", m.getCreatedAt())).toList();
    }

    private Map<String, Object> emptyAttendanceReport(Student s, Subject sub) {
        return map("studentId", String.valueOf(s.getId()), "student", ApiMapper.student(s), "subjectId", String.valueOf(sub.getId()),
                "subject", ApiMapper.subject(sub), "totalClasses", 0, "attendedClasses", 0, "percentage", 0, "records", List.of());
    }

    private void updatePublished(Map<String, Object> input, com.campusiq.auth.AuthUser principal, boolean published) {
        Object ids = input.get("ids");
        if (!(ids instanceof Collection<?> values)) throw new IllegalArgumentException("ids must be an array");
        for (Object id : values) {
            Marks m = entity(marks, String.valueOf(id), "Marks");
            m.setPublished(published); m.setPublishedAt(published ? LocalDateTime.now() : null);
            m.setPublishedBy(published ? String.valueOf(principal.getId()) : null);
        }
    }

    private void updateClassFields(ClassEntity c, Map<String, Object> input, boolean creating) {
        if (creating || input.containsKey("name")) c.setName(required(text(input, "name"), "name"));
        if (creating || input.containsKey("code")) c.setCode(required(text(input, "code"), "code"));
        if (input.containsKey("department")) c.setDepartment(department(text(input, "department")));
        setIfPresent(input, "semester", c::setSemester, Integer::valueOf);
        setIfPresent(input, "academicYear", c::setAcademicYear, String::valueOf);
        setIfPresent(input, "batch", c::setBatch, String::valueOf);
        if (input.containsKey("facultyId")) c.setFaculty(blank(text(input, "facultyId")) ? null : entity(faculty, text(input, "facultyId"), "Faculty"));
        if (creating && (c.getDepartment() == null || c.getSemester() == null || c.getSemester() < 1 ||
                blank(c.getAcademicYear()) || blank(c.getBatch())))
            throw new IllegalArgumentException("department, semester, academicYear and batch are required");
    }

    private void updateSubjectFields(Subject s, Map<String, Object> input, boolean creating) {
        if (creating || input.containsKey("name")) s.setName(required(text(input, "name"), "name"));
        if (creating || input.containsKey("code")) s.setCode(required(text(input, "code"), "code"));
        if (creating || input.containsKey("classId")) s.setClassEntity(entity(classes, text(input, "classId"), "Class"));
        setIfPresent(input, "credits", s::setCredits, Integer::valueOf);
        setIfPresent(input, "semester", s::setSemester, Integer::valueOf);
        setIfPresent(input, "academicYear", s::setAcademicYear, String::valueOf);
        if (input.containsKey("facultyId")) s.setFaculty(blank(text(input, "facultyId")) ? null : entity(faculty, text(input, "facultyId"), "Faculty"));
        if (creating && (s.getCredits() == null || s.getCredits() < 1 || s.getSemester() == null ||
                s.getSemester() < 1 || blank(s.getAcademicYear())))
            throw new IllegalArgumentException("credits, semester and academicYear are required");
    }

    private void applyPerson(Map<String, Object> input, Student s) {
        if (input.containsKey("firstName")) s.setFirstName(required(text(input, "firstName"), "firstName"));
        if (input.containsKey("lastName")) s.setLastName(required(text(input, "lastName"), "lastName"));
        if (input.containsKey("phone")) s.setPhone(text(input, "phone"));
    }
    private void applyPerson(Map<String, Object> input, Faculty f) {
        if (input.containsKey("firstName")) f.setFirstName(required(text(input, "firstName"), "firstName"));
        if (input.containsKey("lastName")) f.setLastName(required(text(input, "lastName"), "lastName"));
        if (input.containsKey("phone")) f.setPhone(text(input, "phone"));
    }

    private Department department(String name) {
        if (blank(name)) throw new IllegalArgumentException("department is required");
        Optional<Department> existing = departments.findAll().stream()
                .filter(d -> d.getName().equalsIgnoreCase(name.trim())).findFirst();
        if (existing.isPresent()) return existing.get();
        Department department = new Department();
        department.setName(name.trim());
        return departments.save(department);
    }

    private void validateStudentEnrollment(Department department, ClassEntity classEntity, Integer semester) {
        if (classEntity.getDepartment() == null || !Objects.equals(classEntity.getDepartment().getId(), department.getId()))
            throw new IllegalArgumentException("Student department must match the selected class");
        if (classEntity.getSemester() != null && !Objects.equals(classEntity.getSemester(), semester))
            throw new IllegalArgumentException("Student semester must match the selected class");
    }

    private User createUser(String email, String rawPassword, User.Role role) {
        if (rawPassword == null || rawPassword.length() < 8) throw new IllegalArgumentException("Password must be at least 8 characters");
        User user = new User(); user.setUsername(email.trim().toLowerCase(Locale.ROOT));
        user.setPasswordHash(passwords.encode(rawPassword)); user.setRole(role); user.setActive(true);
        return users.save(user);
    }

    private void ensureEmailAvailable(String email) {
        if (users.existsByUsername(email.trim().toLowerCase(Locale.ROOT))) throw new IllegalArgumentException("Email is already registered");
    }

    private Student studentFor(com.campusiq.auth.AuthUser principal) {
        return students.findByEmailIgnoreCase(principal.getUsername()).orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
    }

    private void requireAssigned(Subject subject, com.campusiq.auth.AuthUser principal) {
        if (subject.getFaculty() == null || !Objects.equals(subject.getFaculty().getId(), principal.getId()))
            throw new IllegalArgumentException("Subject is not assigned to this faculty member");
    }

    private void validateSubjectClass(Subject subject, String classId) {
        if (subject.getClassEntity() == null || !matches(subject.getClassEntity().getId(), classId))
            throw new IllegalArgumentException("Subject does not belong to the selected class");
    }

    private List<Map<String, Object>> records(Map<String, Object> input) {
        Object value = input.get("records");
        if (!(value instanceof List<?> list) || list.isEmpty()) throw new IllegalArgumentException("records must be a non-empty array");
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Object item : list) {
            if (!(item instanceof Map<?, ?> row)) throw new IllegalArgumentException("Each record must be an object");
            Map<String, Object> normalized = new HashMap<>();
            row.forEach((key, val) -> normalized.put(String.valueOf(key), val));
            rows.add(normalized);
        }
        return rows;
    }

    private <T, ID> T entity(org.springframework.data.jpa.repository.JpaRepository<T, ID> repository, String id, String label) {
        try {
            @SuppressWarnings("unchecked") ID key = (ID) Long.valueOf(id);
            return repository.findById(key).orElseThrow(() -> new ResourceNotFoundException(label + " not found"));
        } catch (NumberFormatException | NullPointerException ex) {
            throw new IllegalArgumentException("Invalid " + label.toLowerCase(Locale.ROOT) + " id");
        }
    }

    private List<Map<String, Object>> filter(List<Map<String, Object>> rows, Map<String, String> query) {
        String search = query.get("search");
        return rows.stream()
                .filter(row -> blank(search) || row.values().stream().filter(Objects::nonNull)
                        .anyMatch(value -> value.toString().toLowerCase(Locale.ROOT).contains(search.toLowerCase(Locale.ROOT))))
                .filter(row -> query.entrySet().stream()
                        .filter(entry -> !Set.of("page", "limit", "search", "sortBy", "sortOrder", "dateFrom", "dateTo").contains(entry.getKey()))
                        .filter(entry -> row.containsKey(entry.getKey()))
                        .allMatch(entry -> Objects.toString(row.get(entry.getKey()), "").equalsIgnoreCase(entry.getValue())))
                .filter(row -> blank(query.get("dateFrom")) || dateAtLeast(row.get("date"), query.get("dateFrom")) ||
                        dateAtLeast(row.get("examDate"), query.get("dateFrom")))
                .filter(row -> blank(query.get("dateTo")) || dateAtMost(row.get("date"), query.get("dateTo")) ||
                        dateAtMost(row.get("examDate"), query.get("dateTo")))
                .toList();
    }

    private Map<String, Object> page(List<Map<String, Object>> rows, Map<String, String> query) {
        int page = positiveInt(query.get("page"), 1), limit = Math.min(positiveInt(query.get("limit"), 10), 500);
        List<Map<String, Object>> sorted = new ArrayList<>(rows);
        String sortBy = query.get("sortBy");
        if (!blank(sortBy)) {
            Comparator<Map<String, Object>> comparator = Comparator.comparing(row -> Objects.toString(row.get(sortBy), ""),
                    String.CASE_INSENSITIVE_ORDER);
            if ("desc".equalsIgnoreCase(query.get("sortOrder"))) comparator = comparator.reversed();
            sorted.sort(comparator);
        }
        long startLong = Math.min((long) (page - 1) * limit, sorted.size());
        int start = (int) startLong, end = Math.min(start + limit, sorted.size());
        return map("data", sorted.subList(start, end), "total", sorted.size(), "page", page, "limit", limit,
                "totalPages", (int) Math.ceil(sorted.size() / (double) limit));
    }

    private ResponseEntity<byte[]> exportResponse(List<Map<String, Object>> rows, String filename, String format) {
        if (!blank(format) && !"csv".equalsIgnoreCase(format))
            if (!"pdf".equalsIgnoreCase(format)) throw new IllegalArgumentException("format must be csv or pdf");
        if ("pdf".equalsIgnoreCase(format)) return pdfResponse(rows, filename);
        if (rows.isEmpty()) return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"" + filename + ".csv\"").contentType(MediaType.parseMediaType("text/csv"))
                .body(new byte[0]);
        List<String> keys = new ArrayList<>(rows.get(0).keySet());
        StringBuilder csv = new StringBuilder(String.join(",", keys)).append("\r\n");
        for (Map<String, Object> row : rows) {
            csv.append(keys.stream().map(key -> csv(row.get(key))).collect(Collectors.joining(","))).append("\r\n");
        }
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + ".csv\"")
                .contentType(MediaType.parseMediaType("text/csv")).body(csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private Map<String, Object> marksExportRow(Map<String, Object> mark) {
        Map<?, ?> student = mark.get("student") instanceof Map<?, ?> value ? value : Map.of();
        Map<?, ?> classInfo = mark.get("class") instanceof Map<?, ?> value ? value : Map.of();
        Map<?, ?> subject = mark.get("subject") instanceof Map<?, ?> value ? value : Map.of();
        double obtained = mark.get("obtainedMarks") instanceof Number value ? value.doubleValue() : 0;
        double maximum = mark.get("maxMarks") instanceof Number value ? value.doubleValue() : 0;
        double percentage = maximum > 0 ? obtained * 100.0 / maximum : 0;
        return map("Exam Type", mark.get("examType"),
                "Student", (Objects.toString(student.get("firstName"), "") + " " +
                        Objects.toString(student.get("lastName"), "")).trim(),
                "Student ID", student.get("studentId"),
                "Class", classInfo.get("name"),
                "Subject", subject.get("name"),
                "Obtained", obtained,
                "Max Marks", maximum,
                "Percentage", String.format(Locale.ROOT, "%.1f%%", percentage),
                "Grade", mark.get("grade"),
                "Status", percentage >= 40 ? "Pass" : "Fail",
                "Entered At", mark.get("createdAt"));
    }

    private ResponseEntity<byte[]> pdfResponse(List<Map<String, Object>> rows, String filename) {
        List<String> lines = new ArrayList<>();
        lines.add("CampusIQ Report");
        if (!rows.isEmpty()) {
            lines.add(String.join(" | ", rows.get(0).keySet()));
            for (Map<String, Object> row : rows)
                lines.add(row.values().stream().map(value -> Objects.toString(value, ""))
                        .collect(Collectors.joining(" | ")));
        }
        List<List<String>> pages = new ArrayList<>();
        for (int i = 0; i < lines.size(); i += 55) pages.add(lines.subList(i, Math.min(i + 55, lines.size())));
        int fontObject = 3 + pages.size() * 2;
        List<String> objects = new ArrayList<>();
        objects.add("<< /Type /Catalog /Pages 2 0 R >>");
        String kids = java.util.stream.IntStream.range(0, pages.size()).mapToObj(i -> (3 + i * 2) + " 0 R")
                .collect(Collectors.joining(" "));
        objects.add("<< /Type /Pages /Kids [" + kids + "] /Count " + pages.size() + " >>");
        for (int i = 0; i < pages.size(); i++) {
            int pageObject = 3 + i * 2, streamObject = pageObject + 1;
            objects.add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 " +
                    fontObject + " 0 R >> >> /Contents " + streamObject + " 0 R >>");
            StringBuilder content = new StringBuilder("BT /F1 8 Tf 36 756 Td 12 TL\n");
            for (String line : pages.get(i))
                content.append("(").append(pdfEscape(ascii(line))).append(") Tj T*\n");
            content.append("ET");
            objects.add("<< /Length " + content.toString().getBytes(java.nio.charset.StandardCharsets.US_ASCII).length +
                    " >>\nstream\n" + content + "\nendstream");
        }
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
        java.io.ByteArrayOutputStream output = new java.io.ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();
        writeAscii(output, "%PDF-1.4\n");
        for (int i = 0; i < objects.size(); i++) {
            offsets.add(output.size());
            writeAscii(output, (i + 1) + " 0 obj\n" + objects.get(i) + "\nendobj\n");
        }
        int xref = output.size();
        writeAscii(output, "xref\n0 " + (objects.size() + 1) + "\n0000000000 65535 f \n");
        for (Integer offset : offsets) writeAscii(output, String.format(Locale.ROOT, "%010d 00000 n \n", offset));
        writeAscii(output, "trailer\n<< /Size " + (objects.size() + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + ".pdf\"")
                .contentType(MediaType.APPLICATION_PDF).body(output.toByteArray());
    }

    private static String ascii(String value) {
        return value.replaceAll("[^\\x20-\\x7E]", "?");
    }
    private static String pdfEscape(String value) {
        return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }
    private static void writeAscii(java.io.ByteArrayOutputStream output, String value) {
        output.writeBytes(value.getBytes(java.nio.charset.StandardCharsets.US_ASCII));
    }

    private static String csv(Object value) {
        String text = value == null ? "" : value.toString().replace("\"", "\"\"");
        return "\"" + text + "\"";
    }
    private boolean dateInRange(LocalDate date, String start, String end) {
        return (blank(start) || !date.isBefore(parseDate(start, "startDate"))) &&
                (blank(end) || !date.isAfter(parseDate(end, "endDate")));
    }
    private boolean dateAtLeast(Object value, String start) {
        return value != null && !LocalDate.parse(value.toString()).isBefore(parseDate(start, "dateFrom"));
    }
    private boolean dateAtMost(Object value, String end) {
        return value != null && !LocalDate.parse(value.toString()).isAfter(parseDate(end, "dateTo"));
    }
    private static LocalDate parseDate(String value, String field) {
        try { return LocalDate.parse(value); }
        catch (RuntimeException ex) { throw new IllegalArgumentException(field + " must be an ISO date"); }
    }
    private static boolean matches(Long id, String value) { return blank(value) || String.valueOf(id).equals(value); }
    private static int positiveInt(String value, int fallback) {
        try { int result = Integer.parseInt(value); return result > 0 ? result : fallback; }
        catch (Exception ex) { return fallback; }
    }
    private static String text(Map<String, Object> input, String key) {
        Object value = input.get(key); return value == null ? null : value.toString();
    }
    private static double number(Map<String, Object> input, String key) {
        try { return Double.parseDouble(Objects.toString(input.get(key), "")); }
        catch (NumberFormatException ex) { throw new IllegalArgumentException(key + " must be a number"); }
    }
    private static String required(String value, String field) {
        if (blank(value)) throw new IllegalArgumentException(field + " is required"); return value.trim();
    }
    private static boolean blank(String value) { return value == null || value.isBlank(); }
    private static <T> void setIfPresent(Map<String, Object> input, String key, java.util.function.Consumer<T> setter,
                                         java.util.function.Function<String, T> converter) {
        if (input.containsKey(key)) {
            String value = text(input, key);
            setter.accept(value == null ? null : converter.apply(value));
        }
    }
    private static Map<String, Object> map(Object... values) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (int i = 0; i < values.length; i += 2) result.put((String) values[i], values[i + 1]);
        return result;
    }
    private static <T> ApiResponse<T> ok(String message, T data) { return new ApiResponse<>(true, message, data); }

    public record StudentInput(@NotBlank @Email String email, @NotBlank @Size(min = 8) String password,
                               @NotBlank String firstName, @NotBlank String lastName, String phone, String dateOfBirth,
                               @NotBlank String studentId, @NotBlank String classId, @NotBlank String department,
                               @NotNull @Min(1) Integer semester, @NotBlank String academicYear, @NotBlank String batch, @NotBlank String rollNumber,
                               String parentName, String parentPhone, String parentEmail, String gender, String address,
                               String bloodGroup, String emergencyContact) {}

    public record FacultyInput(@NotBlank @Email String email, @NotBlank @Size(min = 8) String password,
                               @NotBlank String firstName, @NotBlank String lastName, String phone,
                               @NotBlank String employeeId, @NotBlank String department, @NotBlank String designation,
                               String qualification, @Min(0) Integer experience, List<String> classIds, List<String> subjectIds,
                               String dateOfBirth, String gender, String address) {}

    public record ExamInput(@NotBlank String name, @NotBlank String type, @NotBlank String subjectId,
                            @NotBlank String date, @NotNull @Min(1) Double maxMarks,
                            @NotNull @Min(0) Double passingMarks, @Min(1) Integer duration,
                            Boolean isPublished) {}
}
