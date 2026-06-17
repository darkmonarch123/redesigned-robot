package com.prodesign.cad.repository;

import com.prodesign.cad.domain.Snapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SnapshotRepository extends JpaRepository<Snapshot, Long> {

    List<Snapshot> findByProjectIdOrderByCreatedAtDesc(Long projectId);

    Optional<Snapshot> findByIdAndProjectId(Long id, Long projectId);

    Optional<Snapshot> findFirstByProjectIdOrderByCreatedAtDesc(Long projectId);

    @Query("SELECT s FROM Snapshot s WHERE s.project.id = :projectId AND s.autoSave = true ORDER BY s.createdAt DESC LIMIT 1")
    Optional<Snapshot> findLatestAutoSaveByProjectId(@Param("projectId") Long projectId);

    boolean existsByIdAndProjectId(Long id, Long projectId);

    void deleteByIdAndProjectId(Long id, Long projectId);
}
