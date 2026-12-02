package com.campusiq.auth;

import com.campusiq.common.ApiResponse;
import com.campusiq.faculty.Faculty;
import com.campusiq.faculty.FacultyRepository;
import com.campusiq.student.Student;
import com.campusiq.student.StudentRepository;
import com.campusiq.user.User;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final StudentRepository students;
    private final FacultyRepository faculty;

    public AuthController(AuthService authService, StudentRepository students, FacultyRepository faculty) {
        this.authService = authService;
        this.students = students;
        this.faculty = faculty;
    }

    @PostMapping("/login")
    public ApiResponse<Map<String, Object>> login(@Valid @RequestBody AuthRequest request) {
        return new ApiResponse<>(true, "Login successful", authService.login(request.getEmail(), request.getPassword()));
    }

    @PostMapping("/refresh")
    public Map<String, String> refresh(@RequestBody Map<String, String> request) {
        return authService.refresh(request.get("refreshToken"));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout() {
        return new ApiResponse<>(true, "Logged out", null);
    }

    @GetMapping("/profile")
    public ApiResponse<Map<String, Object>> profile(@AuthenticationPrincipal AuthUser principal) {
        return new ApiResponse<>(true, "Profile loaded", authService.profile(principal.getUser()));
    }

    @PutMapping("/profile")
    public ApiResponse<Map<String, Object>> updateProfile(@AuthenticationPrincipal AuthUser principal,
                                                           @RequestBody Map<String, Object> input) {
        User user = principal.getUser();
        if (user.getRole() == User.Role.STUDENT) {
            Student student = students.findByEmailIgnoreCase(user.getUsername()).orElseThrow();
            if (input.containsKey("firstName")) student.setFirstName(text(input, "firstName"));
            if (input.containsKey("lastName")) student.setLastName(text(input, "lastName"));
            if (input.containsKey("phone")) student.setPhone(text(input, "phone"));
            if (input.containsKey("address")) student.setAddress(text(input, "address"));
            if (input.containsKey("gender")) student.setGender(text(input, "gender"));
            if (input.containsKey("dateOfBirth")) student.setDateOfBirth(date(input, "dateOfBirth"));
            if (input.containsKey("emergencyContact")) student.setEmergencyContact(text(input, "emergencyContact"));
            if (input.containsKey("emergencyPhone")) student.setEmergencyPhone(text(input, "emergencyPhone"));
            students.save(student);
        } else if (user.getRole() == User.Role.FACULTY) {
            Faculty person = faculty.findByEmailIgnoreCase(user.getUsername()).orElseThrow();
            if (input.containsKey("firstName")) person.setFirstName(text(input, "firstName"));
            if (input.containsKey("lastName")) person.setLastName(text(input, "lastName"));
            if (input.containsKey("phone")) person.setPhone(text(input, "phone"));
            if (input.containsKey("address")) person.setAddress(text(input, "address"));
            if (input.containsKey("gender")) person.setGender(text(input, "gender"));
            if (input.containsKey("dateOfBirth")) person.setDateOfBirth(date(input, "dateOfBirth"));
            faculty.save(person);
        }
        return new ApiResponse<>(true, "Profile updated", authService.profile(user));
    }

    @PostMapping("/change-password")
    public ApiResponse<Void> changePassword(@AuthenticationPrincipal AuthUser principal,
                                             @RequestBody Map<String, String> input) {
        authService.changePassword(principal.getUser(), input.get("currentPassword"), input.get("newPassword"));
        return new ApiResponse<>(true, "Password updated", null);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@RequestBody Map<String, String> input) {
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).body(
                new ApiResponse<>(false, "Password recovery is not configured; contact an administrator", null));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@RequestBody Map<String, String> input) {
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).body(
                new ApiResponse<>(false, "Password reset tokens are not configured", null));
    }

    private static String text(Map<String, Object> input, String key) {
        Object value = input.get(key);
        return value == null ? null : value.toString();
    }

    private static java.time.LocalDate date(Map<String, Object> input, String key) {
        String value = text(input, key);
        if (value == null || value.isBlank()) return null;
        try {
            return java.time.LocalDate.parse(value);
        } catch (java.time.format.DateTimeParseException ex) {
            throw new IllegalArgumentException(key + " must be an ISO date");
        }
    }
}
