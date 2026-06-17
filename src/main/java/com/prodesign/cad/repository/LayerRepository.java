package com.prodesign.cad.repository;

import com.prodesign.cad.domain.Layer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LayerRepository extends JpaRepository<Layer, Long> {

    List<Layer> findByProjectIdOrderByOrderingAsc(Long projectId);

    Optional<Layer> findByIdAndProjectId(Long id, Long projectId);

    boolean existsByIdAndProjectId(Long id, Long projectId);

    void deleteByIdAndProjectId(Long id, Long projectId);

    long countByProjectId(Long projectId);
}
