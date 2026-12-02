package com.campusiq.auth;

import com.campusiq.common.ApiMapper;
import com.campusiq.config.JwtConfig;
import com.campusiq.faculty.FacultyRepository;
import com.campusiq.student.StudentRepository;
import com.campusiq.user.User;
import com.campusiq.user.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AuthService {
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final JwtConfig jwtConfig;
    private final UserRepository users;
    private final StudentRepository students;
    private final FacultyRepository faculty;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AuthenticationManager authenticationManager, UserDetailsService userDetailsService,
                       JwtConfig jwtConfig, UserRepository users, StudentRepository students,
                       FacultyRepository faculty, PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.jwtConfig = jwtConfig;
        this.users = users;
        this.students = students;
        this.faculty = faculty;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> login(String email, String password) {
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, password));
        UserDetails principal = userDetailsService.loadUserByUsername(email);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("user", profile(users.findByUsernameIgnoreCase(email).orElseThrow()));
        result.put("token", jwtConfig.generateToken(principal));
        result.put("refreshToken", jwtConfig.generateRefreshToken(principal));
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> profile(User user) {
        if (user.getRole() == User.Role.STUDENT) {
            return students.findByEmailIgnoreCase(user.getUsername()).map(ApiMapper::student).orElseGet(() -> ApiMapper.user(user));
        }
        if (user.getRole() == User.Role.FACULTY) {
            return faculty.findByEmailIgnoreCase(user.getUsername()).map(ApiMapper::faculty).orElseGet(() -> ApiMapper.user(user));
        }
        Map<String, Object> result = new LinkedHashMap<>(ApiMapper.user(user));
        result.put("firstName", ""); result.put("lastName", "");
        result.put("employeeId", String.valueOf(user.getId()));
        return result;
    }

    @Transactional
    public void changePassword(User user, String currentPassword, String newPassword) {
        if (currentPassword == null || currentPassword.isBlank()) throw new IllegalArgumentException("Current password is required");
        if (newPassword == null || newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters");
        }
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        users.save(user);
    }

    @Transactional(readOnly = true)
    public Map<String, String> refresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) throw new IllegalArgumentException("Refresh token is required");
        String email = jwtConfig.extractUsername(refreshToken);
        if (jwtConfig.isAccessToken(refreshToken) || jwtConfig.isTokenExpired(refreshToken)) {
            throw new IllegalArgumentException("Invalid refresh token");
        }
        UserDetails user = userDetailsService.loadUserByUsername(email);
        if (!user.isEnabled()) throw new IllegalArgumentException("Account is inactive");
        return Map.of("accessToken", jwtConfig.generateToken(user), "refreshToken", jwtConfig.generateRefreshToken(user));
    }
}
