
package MemoryLane;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

import java.util.Collections;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;

import java.util.Map;
import java.util.UUID;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/auth")

public class AuthController {

    private final FamilyMemberRepository memberRepository;
    private final FamilyInviteRepository inviteRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${memorylane.invite-admin-key}")
    private String adminKey;

    public AuthController(
            FamilyMemberRepository memberRepository,
            FamilyInviteRepository inviteRepository,
            PasswordEncoder passwordEncoder) {

        this.memberRepository = memberRepository;
        this.inviteRepository = inviteRepository;
        this.passwordEncoder = passwordEncoder;
    }

    
@PostMapping("/invite")
public ResponseEntity<?> createInvite(
        @RequestBody Map<String, String> data,
        HttpSession session) {

    // Check whether someone is logged in
    Long memberId = (Long) session.getAttribute("memberId");

    if (memberId == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body("Please log in first");
    }

    // Check whether the logged-in user is an admin
    FamilyMember member = memberRepository.findById(memberId)
            .orElse(null);

    if (member == null || !"ADMIN".equals(member.getRole())) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body("Only administrators can invite family members");
    }

    // Get and validate the email
    String email = data.get("email");

    if (email == null || email.trim().isEmpty()) {
        return ResponseEntity.badRequest()
                .body("Please enter an email address");
    }

    email = email.trim().toLowerCase();

    if (memberRepository.existsByEmail(email)) {
        return ResponseEntity.badRequest()
                .body("This family member already has an account");
    }

    // Create invitation
    FamilyInvite invite = new FamilyInvite();
    invite.setEmail(email);
    invite.setInviteCode(UUID.randomUUID().toString());
    invite.setCreatedAt(LocalDateTime.now());

    inviteRepository.save(invite);

    return ResponseEntity.ok(
            Map.of("inviteCode", invite.getInviteCode())
    );
}

    
@PostMapping("/register")
public ResponseEntity<?> register(
        @RequestBody Map<String, String> data) {

    String name = data.get("name");
    String email = data.get("email").trim().toLowerCase();
    String password = data.get("password");
    String inviteCode = data.get("inviteCode");

    FamilyInvite invite = inviteRepository
            .findByInviteCode(inviteCode)
            .orElse(null);

    if (invite == null || invite.isUsed()
            || !invite.getEmail().equals(email)) {
        return ResponseEntity.badRequest()
                .body("Invalid or already used invitation");
    }

    // Check invitation expiry
    if (invite.isExpired()) {
        return ResponseEntity.badRequest()
                .body("Invitation has expired. Please request a new invitation.");
    }

    // Check whether email is already registered
    if (memberRepository.existsByEmail(email)) {
        return ResponseEntity.badRequest()
                .body("Email already registered.");
    }

    if (password == null || password.length() < 8) {
        return ResponseEntity.badRequest()
                .body("Password must contain at least 8 characters");
    }

    FamilyMember member = new FamilyMember();
    member.setName(name);
    member.setEmail(email);
    member.setPassword(passwordEncoder.encode(password));
    member.setRole("FAMILY");

    memberRepository.save(member);

    invite.setUsed(true);
    inviteRepository.save(invite);

    return ResponseEntity.ok("Family account created successfully!");
}

    
@PostMapping("/login")
public ResponseEntity<?> login(
        @RequestBody Map<String, String> data,
        HttpServletRequest request,
        HttpServletResponse response) {

    String email = data.get("email").trim().toLowerCase();
    String password = data.get("password");

    FamilyMember member = memberRepository.findByEmail(email).orElse(null);

    if (member == null ||
        !passwordEncoder.matches(password, member.getPassword())) {

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body("Invalid email or password");
    }

    UsernamePasswordAuthenticationToken authentication =
            new UsernamePasswordAuthenticationToken(
                member.getEmail(),
                null,
                Collections.singletonList(
                    new SimpleGrantedAuthority("ROLE_" + member.getRole())
                )
            );

    SecurityContext context = SecurityContextHolder.createEmptyContext();
    context.setAuthentication(authentication);
    SecurityContextHolder.setContext(context);

    HttpSession session = request.getSession(true);
    session.setAttribute("memberId", member.getId());

    new HttpSessionSecurityContextRepository()
            .saveContext(context, request, response);

    return ResponseEntity.ok(
            Map.of("message", "Login successful!", "name", member.getName())
    );
}

@GetMapping("/me")
public ResponseEntity<?> getCurrentMember(HttpSession session) {

    Long memberId = (Long) session.getAttribute("memberId");

    if (memberId == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body("Not logged in");
    }

    FamilyMember member = memberRepository.findById(memberId).orElse(null);

    if (member == null) {
        session.invalidate();
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body("Not logged in");
    }

    return ResponseEntity.ok(
        Map.of(
            "id", member.getId(),
            "name", member.getName(),
            "email", member.getEmail(),
            "role", member.getRole()
        )
);
}


   @PostMapping("/logout")
public ResponseEntity<?> logout(HttpSession session) {

    SecurityContextHolder.clearContext();
    session.invalidate();

    return ResponseEntity.ok("Logged out successfully");
}
}

