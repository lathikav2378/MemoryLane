
package MemoryLane;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface FamilyMemberRepository extends JpaRepository<FamilyMember, Long> {

    Optional<FamilyMember> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByRole(String role);
}

