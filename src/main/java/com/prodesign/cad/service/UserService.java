package com.prodesign.cad.service;

import com.prodesign.cad.domain.User;
import com.prodesign.cad.dto.AuthDTO;
import com.prodesign.cad.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public User createUser(AuthDTO.SignupRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new ServiceException("Passwords do not match", "PASSWORD_MISMATCH");
        }

        AuthDTO.PasswordRules rules = AuthDTO.PasswordRules.validate(request.password());
        if (!rules.allPassed()) {
            throw new ServiceException("Password does not meet security requirements", "INVALID_PASSWORD");
        }

        if (userRepository.existsByEmail(request.email())) {
            throw new ServiceException("Email already registered", "EMAIL_EXISTS");
        }

        User user = User.builder()
            .email(request.email().toLowerCase().trim())
            .firstName(request.firstName().trim())
            .lastName(request.lastName().trim())
            .password(passwordEncoder.encode(request.password()))
            .active(true)
            .build();

        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email.toLowerCase().trim());
    }

    @Transactional(readOnly = true)
    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }
}
