
package MemoryLane;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface FamilyInviteRepository extends JpaRepository<FamilyInvite, Long> {

    Optional<FamilyInvite> findByInviteCode(String inviteCode);

    Optional<FamilyInvite> findByEmail(String email);
}
