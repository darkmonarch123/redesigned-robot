package com.prodesign.cad.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

@Entity
@Table(name = "snapshots", indexes = {
    @Index(name = "idx_snapshot_project", columnList = "project_id"),
    @Index(name = "idx_snapshot_created", columnList = "createdAt")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Snapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 200)
    @Column(nullable = false, length = 200)
    private String name;

    @Size(max = 1000)
    @Column(length = 1000)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Lob
    @Column(columnDefinition = "CLOB")
    private String entityData;

    @Lob
    @Column(columnDefinition = "CLOB")
    private String layerData;

    @Lob
    @Column(columnDefinition = "CLOB")
    private String viewportData;

    @Builder.Default
    private boolean autoSave = false;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public static Snapshot createDefault(Project project) {
        return Snapshot.builder()
            .name("Initial Snapshot")
            .project(project)
            .entityData("{\"entities\":[]}")
            .layerData("{\"layers\":[]}")
            .viewportData("{\"zoom\":1,\"panX\":0,\"panY\":0}")
            .build();
    }
}
