package com.prodesign.cad.repository;

import com.prodesign.cad.domain.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    Optional<Project> findByIdAndOwnerId(Long id, Long ownerId);

    boolean existsByIdAndOwnerId(Long id, Long ownerId);

    @Query("SELECT p FROM Project p JOIN FETCH p.layers WHERE p.id = :id AND p.owner.id = :ownerId")
    Optional<Project> findByIdAndOwnerIdWithLayers(@Param("id") Long id, @Param("ownerId") Long ownerId);

    @Query("SELECT p FROM Project p JOIN FETCH p.snapshots WHERE p.id = :id AND p.owner.id = :ownerId")
    Optional<Project> findByIdAndOwnerIdWithSnapshots(@Param("id") Long id, @Param("ownerId") Long ownerId);

    long countByOwnerId(Long ownerId);
}
