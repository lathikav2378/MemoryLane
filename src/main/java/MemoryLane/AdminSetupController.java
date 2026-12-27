
package MemoryLane;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminSetupController {

    private final FamilyMemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${memorylane.admin-setup-key}")
    private String setupKey;

    public AdminSetupController(
            FamilyMemberRepository memberRepository,
            PasswordEncoder passwordEncoder) {

        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/setup")
    public ResponseEntity<?> createAdmin(
            @RequestHeader("X-Admin-Setup-Key") String key,
            @RequestBody Map<String, String> data) {

        if (key == null || !key.equals(setupKey)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid admin setup key");
        }

        if (memberRepository.existsByRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Admin account has already been created");
        }

        String name = data.get("name");
        String email = data.get("email");
        String password = data.get("password");

        if (name == null || name.trim().isEmpty()
                || email == null || email.trim().isEmpty()
                || password == null || password.length() < 8) {

            return ResponseEntity.badRequest()
                    .body("Enter a name, valid email and password of at least 8 characters");
        }

        email = email.trim().toLowerCase();

        if (memberRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest()
                    .body("This email already has an account");
        }

        FamilyMember admin = new FamilyMember();
        admin.setName(name.trim());
        admin.setEmail(email);
        admin.setPassword(passwordEncoder.encode(password));
        admin.setRole("ADMIN");

        memberRepository.save(admin);

        return ResponseEntity.ok(
                "Admin account created successfully!"
        );
    }
}
