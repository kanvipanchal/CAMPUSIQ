package com.campusiq.config;

import com.campusiq.user.User;
import com.campusiq.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class AdminBootstrap implements CommandLineRunner {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public AdminBootstrap(UserRepository users, PasswordEncoder passwordEncoder,
                          @Value("${bootstrap.admin.email:}") String email,
                          @Value("${bootstrap.admin.password:}") String password) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.email = email.trim().toLowerCase(Locale.ROOT);
        this.password = password;
    }

    @Override
    public void run(String... args) {
        if (email.isBlank() && (password == null || password.isBlank())) return;
        if (email.isBlank() || password == null || password.length() < 12) {
            throw new IllegalStateException("Set both bootstrap admin values; password must be at least 12 characters");
        }
        if (users.findByUsernameIgnoreCase(email).isPresent()) return;

        User admin = new User();
        admin.setUsername(email);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(User.Role.ADMIN);
        admin.setActive(true);
        users.save(admin);
    }
}
