package com.campusiq.config;

import com.campusiq.user.User;
import com.campusiq.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AdminBootstrapTest {
    private final UserRepository users = mock(UserRepository.class);
    private final PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);

    @Test
    void requiresConfiguredAdminWhenDatabaseHasNoAdministrator() {
        when(users.existsByRole(User.Role.ADMIN)).thenReturn(false);

        AdminBootstrap bootstrap = new AdminBootstrap(users, passwordEncoder, "", "");

        IllegalStateException error = assertThrows(IllegalStateException.class, () -> bootstrap.run());
        assertTrue(error.getMessage().contains("BOOTSTRAP_ADMIN_EMAIL"));
    }

    @Test
    void createsConfiguredAdminWithoutSeedingDemoRecords() {
        when(users.findByUsernameIgnoreCase("admin@example.test")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("strong-password-123")).thenReturn("encoded-password");

        AdminBootstrap bootstrap = new AdminBootstrap(
                users, passwordEncoder, " Admin@Example.Test ", "strong-password-123");
        bootstrap.run();

        var captor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(users).save(captor.capture());
        verify(users).findByUsernameIgnoreCase("admin@example.test");
        assertEquals("admin@example.test", captor.getValue().getUsername());
        assertEquals("encoded-password", captor.getValue().getPasswordHash());
        assertEquals(User.Role.ADMIN, captor.getValue().getRole());
        assertTrue(captor.getValue().getActive());
        verifyNoMoreInteractions(users);
    }

    @Test
    void doesNotPromoteAnExistingNonAdminAccount() {
        User existing = new User();
        existing.setRole(User.Role.STUDENT);
        when(users.findByUsernameIgnoreCase("student@example.test")).thenReturn(Optional.of(existing));

        AdminBootstrap bootstrap = new AdminBootstrap(
                users, passwordEncoder, "student@example.test", "strong-password-123");

        assertThrows(IllegalStateException.class, bootstrap::run);
        verify(users, never()).save(any(User.class));
    }
}
